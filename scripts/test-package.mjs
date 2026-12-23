// Your other tests run on the source. This one runs on what your users get: it packs the package, installs it in an
// empty project, and builds a small app there from the examples in your README. The app has to work on a server and in
// a browser.
//
//   npm run test:package              the whole check
//   npm run test:package -- --keep    leaves the empty project there, so you can look around in it
import vue from '@vitejs/plugin-vue'
import { execFile } from 'node:child_process'
import { access, mkdtemp, readdir, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, sep } from 'node:path'
import { stripVTControlCharacters, styleText } from 'node:util'
import { chromium } from 'playwright'
import { build } from 'vite'

/** What an error means for a package. The first one that fits is printed under the error. */
const HINTS = [
  [
    /Cannot find package/,
    'Your code needs it, so it belongs in "dependencies".\nYour own tests find it anyway, because it is installed here.',
  ],
  [
    /Unknown file extension "\.css"/,
    'Your JavaScript imports a CSS file, and Node cannot load that. Put the styles into the component.',
  ],
  [
    /ERR_REQUIRE_ASYNC_MODULE/,
    'There is an "await" outside of a function. With it, nobody can load your package with require().',
  ],
  [
    /ERR_PACKAGE_PATH_NOT_EXPORTED|is not exported under the conditions/,
    '"exports" in package.json has to name every path that people import.',
  ],
  [/ERR_MODULE_NOT_FOUND/, 'That file is not in the package. Look at "files" and "exports" in package.json.'],
  [/TS7016/, 'The package has no types for this, so it is "any" for your users.'],
  [/^node_modules.*TS2307/m, 'Your types need something that your users do not have.'],
  [
    /(window|document|navigator|localStorage) is not defined/,
    'There is no browser on a server. Move that code into onMounted().',
  ],
  [
    /Hydration/,
    'The server and the browser render something different. Random values and dates do that. For ids there is useId().',
  ],
]

const pkg = JSON.parse(await readFile('package.json', 'utf8'))
/** The oldest Vue that you promise to support. Your own tests run with the newest one. */
const oldestVue = pkg.peerDependencies.vue.replace(/^[^\d]*/, '').split(' ')[0]
const project = await realpath(await mkdtemp(join(tmpdir(), 'stranger-')))
const paths = importPaths(pkg.exports)
let html = ''
let failed = false

try {
  if (await step('pack', packAndInstall)) {
    await step('files', listFiles)
    await step('vue', findVue)
    // If nobody can import it, the others would only say the same again.
    const loads = await step('import', () => namesOf('import'))
    if (loads) await step('require', () => namesOf('require'))
    if (await step('README', saveApp)) {
      await step('types', checkTypes)
      if (loads && (await step('server', renderOnServer))) await step('browser', openInBrowser)
    }
  }
  console.log(failed ? '\nDo not publish this yet.' : '\nThis works for somebody who only has your package and Vue.')
} finally {
  if (process.argv.includes('--keep')) console.log(`The empty project is still there: ${project}`)
  else await rm(project, { recursive: true, force: true })
}
process.exitCode = failed ? 1 : 0

/** Builds the package like "npm publish" does, and installs it in the empty project. */
async function packAndInstall() {
  await npm(process.cwd(), 'pack', '--pack-destination', project)
  const [tarball] = await readdir(project)
  await save('package.json', JSON.stringify({ private: true, type: 'module' }))
  await npm(project, 'install', `./${tarball}`, `vue@${oldestVue}`)
  return `${tarball}, installed in an empty project with Vue ${oldestVue}`
}

/** Only what belongs in a package, and nothing that is just for you. */
async function listFiles() {
  const root = join(project, 'node_modules', pkg.name)
  const files = (await readdir(root, { recursive: true, withFileTypes: true }))
    .filter((file) => file.isFile())
    .map((file) =>
      join(file.parentPath, file.name)
        .slice(root.length + 1)
        .replaceAll('\\', '/'),
    )
    .filter((file) => !file.startsWith('node_modules/'))
  const extra = files.filter(
    (file) =>
      !/^(dist\/|package\.json$|(readme|licen[cs]e|changelog)(\.\w+)?$)/i.test(file) || /\.(test|spec)\./.test(file),
  )
  if (extra.length)
    throw new Error(
      `These are not for your users: ${extra.join(', ')}\n"files" in package.json says what goes into the package.`,
    )
  if (pkg.sideEffects === false && files.some((file) => file.endsWith('.css')))
    throw new Error('"sideEffects": false tells webpack that it can leave out your CSS. Write ["**/*.css"] there.')
  return `${files.length} files, and all of them belong there`
}

/** With a second Vue in the app, your component does not find the app that it is in, and breaks. */
async function findVue() {
  const root = join(project, 'node_modules', pkg.name)
  if (
    await access(join(root, 'node_modules/vue')).then(
      () => true,
      () => false,
    )
  )
    throw new Error('Your package brings its own Vue. Move "vue" from "dependencies" to "peerDependencies".')
  for (const file of await readdir(join(root, 'dist'), { recursive: true })) {
    if (/\.m?js$/.test(file) && (await readFile(join(root, 'dist', file), 'utf8')).includes('__v_isRef'))
      throw new Error(`Vue itself is in dist/${file}. Add 'vue' to "external" in vite.config.ts.`)
  }
  return 'only one, and it is the one from the app'
}

/** Loads every path in Node, and lists what it exports. */
async function namesOf(how) {
  const load = (path) => (how === 'import' ? `await import('${path}')` : `require('${path}')`)
  const code = paths.map((path) => `console.log('${path}:', Object.keys(${load(path)}).join(', '))`).join('\n')
  return (await node(`--input-type=${how === 'import' ? 'module' : 'commonjs'}`, '-e', code))
    .trim()
    .split('\n')
    .join('; ')
}

/** Makes an app from the examples in the README. A block counts as an example if it imports this package. */
async function saveApp() {
  const readme = await readFile('README.md', 'utf8')
  const examples = [...readme.matchAll(/^```vue\r?\n(.*?)^```/gms)].filter(([, code]) =>
    new RegExp(`from ['"]${pkg.name}\\b`).test(code),
  )
  if (!examples.length)
    throw new Error(`No example imports ${pkg.name}. Show people how to use it, in a block that starts with \`\`\`vue.`)
  // As many empty lines as in the README, so an error names the right line.
  await Promise.all(
    examples.map(({ 1: code, index }, i) =>
      save(`Readme${i + 1}.vue`, '\n'.repeat(readme.slice(0, index).split('\n').length) + code),
    ),
  )
  const names = examples.map((_, i) => `Readme${i + 1}`)
  await save(
    'App.vue',
    `<script setup lang="ts">\n${names.map((name) => `import ${name} from './${name}.vue'`).join('\n')}\n</script>\n<template><main>${names.map((name) => `<${name} />`).join('')}</main></template>\n`,
  )
  await save(
    'server.js',
    // Without the errorHandler, Vue only logs an error and renders the rest of the page.
    `import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import App from './App.vue'
const app = createSSRApp(App)
app.config.errorHandler = (error) => { console.error(error); process.exit(1) }
console.log(await renderToString(app))
`,
  )
  await save(
    'client.js',
    `import { createSSRApp } from 'vue'\nimport App from './App.vue'\ncreateSSRApp(App).mount('#app')\n`,
  )
  await save(
    'index.html',
    '<!doctype html><meta charset="utf-8"><div id="app"></div><script type="module" src="/client.js"></script>',
  )
  return `${examples.length === 1 ? 'one example' : `${examples.length} examples`}, put into a small app`
}

/** Checks the types of every path and of the app, the way bundlers do it, and the way Node does it. */
async function checkTypes() {
  const shared = { strict: true, skipLibCheck: false, types: [], target: 'es2023', noEmit: true }
  await save('env.d.ts', `declare module '*.css'\n`) // every Vite and Nuxt project has this
  await save('all.ts', paths.map((path, i) => `export * as all${i} from '${path}'\n`).join(''))
  await save(
    'tsconfig.json',
    JSON.stringify({
      compilerOptions: {
        ...shared,
        module: 'esnext',
        moduleResolution: 'bundler',
        lib: ['es2023', 'dom', 'dom.iterable'],
      },
      include: ['*.ts', '*.vue'],
      vueCompilerOptions: { strictTemplates: true },
    }),
  )
  await save(
    'tsconfig.node.json',
    JSON.stringify({ compilerOptions: { ...shared, module: 'nodenext' }, include: ['all.ts'] }),
  )
  await Promise.all([
    node(tool('vue-tsc/bin/vue-tsc.js')),
    node(tool('typescript/bin/tsc'), '-p', 'tsconfig.node.json'),
  ])
  return 'right, for bundlers like Vite and for Node'
}

/** Builds the app for a server, and renders it there. */
async function renderOnServer() {
  await buildApp({ ssr: 'server.js', outDir: 'server' })
  html = (await node('server/server.js')).trim()
  return 'renders the example'
}

/** Builds the app for browsers, and opens the page that came from the server. */
async function openInBrowser() {
  await buildApp({ outDir: 'client' })
  const css = await cssOf('client')
  const [mark] = /data-v-\w+|\.[\w-]+/.exec(await cssOf(`node_modules/${pkg.name}/dist`)) ?? []
  if (mark && !css.includes(mark))
    throw new Error('The styles of your package did not arrive in the app. Your README has to import the CSS file.')

  const browser = await chromium.launch()
  try {
    const page = await browser.newPage()
    const problems = []
    page.on('pageerror', (error) => problems.push(error.message))
    page.on('console', (message) => ['error', 'warning'].includes(message.type()) && problems.push(message.text()))
    await page.route('**/*', async (route) => {
      const { pathname } = new URL(route.request().url())
      if (pathname !== '/') return route.fulfill({ path: join(project, 'client', pathname) })
      const start = await readFile(join(project, 'client/index.html'), 'utf8')
      return route.fulfill({ contentType: 'text/html', body: start.replace('<div id="app">', `<div id="app">${html}`) })
    })
    await page.goto('http://stranger.test/')
    if (problems.length) throw new Error(problems.slice(0, 3).join('\n'))
    const changed = await page.evaluate(elementsChangedByCss)
    if (changed.length)
      throw new Error(
        `Your CSS also changes every other ${changed.map((tag) => `<${tag}>`).join(', ')} on the page. Use <style scoped>.`,
      )
  } finally {
    await browser.close()
  }
  return 'opens the page from the server, with its styles and without a warning'
}

/** Runs in the page. Which plain elements, outside of the app, look different because of the CSS? */
function elementsChangedByCss() {
  const tags = [
    'a',
    'button',
    'fieldset',
    'h1',
    'h2',
    'img',
    'input',
    'label',
    'legend',
    'li',
    'p',
    'select',
    'span',
    'table',
    'td',
    'textarea',
    'ul',
  ]
  const elements = tags.map((tag) => document.body.appendChild(document.createElement(tag)))
  const looks = () =>
    elements.map((element) => {
      const style = getComputedStyle(element)
      return [...style].map((name) => style.getPropertyValue(name)).join()
    })
  const withCss = looks()
  for (const sheet of document.styleSheets) sheet.disabled = true
  const without = looks()
  return tags.filter((_, i) => withCss[i] !== without[i])
}

/** Builds the app with Vite. If that fails, the error has only the lines that matter. */
async function buildApp(options) {
  const define = { __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'true' }
  try {
    await build({ root: project, configFile: false, logLevel: 'silent', plugins: [vue()], define, build: options })
  } catch (error) {
    const lines = stripVTControlCharacters(error.message)
      .replaceAll(`${project}${sep}`, '')
      .split('\n')
      .map((line) => line.trim())
    throw new Error(
      lines
        .filter((line) => line && !/^(Build failed|\[\w+:|Caused by|at )/.test(line))
        .slice(0, 5)
        .join('\n'),
    )
  }
}

async function cssOf(folder) {
  const files = (await readdir(join(project, folder), { recursive: true })).filter((file) => file.endsWith('.css'))
  return (await Promise.all(files.map((file) => readFile(join(project, folder, file), 'utf8')))).join('\n')
}

/** Everything people can import, without package.json and CSS files. */
function importPaths(exports) {
  const all = typeof exports === 'object' ? Object.keys(exports).filter((key) => key.startsWith('.')) : []
  return (all.length ? all : ['.'])
    .filter((path) => !/\.(json|css)$|\*/.test(path))
    .map((path) => path.replace('.', pkg.name))
}

async function step(name, work) {
  try {
    console.log(`${styleText('green', '✓')} ${name.padEnd(8)} ${await work()}`)
    return true
  } catch (error) {
    failed = true
    const hint = HINTS.find(([sign]) => sign.test(error.message))?.[1]
    const text = [error.message.replace(/^Error \[\w+\]: /gm, ''), ...(hint ? [hint] : [])].join('\n')
    console.log(`${styleText('red', '✗')} ${name.padEnd(8)} ${text.replaceAll('\n', '\n           ')}`)
  }
}

function save(file, text) {
  return writeFile(join(project, file), text)
}

function tool(path) {
  return join(process.cwd(), 'node_modules', path)
}

function npm(cwd, ...args) {
  const cli = process.env.npm_execpath
  if (!cli?.endsWith('npm-cli.js')) throw new Error('Start this with "npm run test:package".')
  // "npm publish --dry-run" hands its --dry-run down to every npm that it starts, also to this one.
  const always = ['--dry-run=false', '--ignore-scripts=false', '--no-audit', '--no-fund', '--loglevel=error']
  return run(cwd, [cli, ...args, ...always])
}

function node(...args) {
  return run(project, args)
}

/** Runs Node and gives back what it printed. If it fails, the error has only the lines that matter. */
function run(cwd, args) {
  return new Promise((resolve, reject) => {
    execFile(process.execPath, args, { cwd }, (error, stdout, stderr) => {
      if (!error) return resolve(stdout)
      const lines = `${stdout}\n${stderr}`
        .replaceAll(`${project}${sep}`, '')
        .replace(/Readme\d+\.vue\((\d+),\d+\)/g, 'README.md, line $1')
        .split(/\r?\n/)
        .filter((line) => line.trim() && !line.startsWith('> '))
      const errors = lines.filter((line) => /error TS\d+|^\w*Error\b/.test(line))
      const others = lines.filter((line) => !line.startsWith('npm '))
      reject(new Error((errors.length ? errors.slice(0, 5) : (others.length ? others : lines).slice(-5)).join('\n')))
    })
  })
}
