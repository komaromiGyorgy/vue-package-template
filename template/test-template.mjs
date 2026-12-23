// Tests the template itself. It makes the mistakes from docs/mistakes.md, one at a time, and checks who notices. It also
// follows the recipes from docs/change-it.md, and there nobody may complain. "npm run setup" deletes this file.
//
//   npm run test:template                all of them
//   npm run test:template -- scoped      only those with "scoped" in their name
//   npm run test:template -- --write     writes the table in docs/mistakes.md again
//   npm run test:template -- --part=1/4  only a quarter of them, so GitHub can do four at the same time
import { spawn } from 'node:child_process'
import { cp, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { availableParallelism, tmpdir } from 'node:os'
import { join } from 'node:path'

const COMMANDS = ['lint', 'types', 'test', 'test:package']
const COMPONENT = 'src/StarRating.vue'

const MISTAKES = [
  {
    name: 'You change an object that came in as a prop',
    users: "Their data changes, and they don't know why",
    noticed: ['lint'],
    change: async (edit) => {
      await edit(COMPONENT, (code) =>
        code
          .replace('max = 5 }', 'max = 5, dish = { rated: false } }')
          .replace('  max?: number\n', '  max?: number\n  dish?: { rated: boolean }\n')
          .replace('<fieldset class="star-rating">', '<fieldset class="star-rating" @click="dish.rated = true">'),
      )
    },
  },
  {
    name: 'You put `undefined` where your types promise a number',
    users: "Their code breaks on something that can't happen",
    noticed: ['types', 'test:package'],
    change: (edit) =>
      edit(COMPONENT, (code) =>
        code.replace('  </fieldset>', '    <button type="button" @click="stars = undefined">×</button>\n  </fieldset>'),
      ),
  },
  {
    name: 'You hide an input with `display: none`',
    users: 'Nobody can use it with the keyboard',
    noticed: ['test'],
    change: (edit) => edit(COMPONENT, (code) => code.replace('  opacity: 0;\n', '  display: none;\n')),
  },
  {
    name: "Vue is in your package, because it isn't `external`",
    users: "`Cannot read properties of null (reading 'ce')`",
    noticed: ['test:package'],
    change: (edit) => edit('vite.config.ts', (code) => code.replace("external = ['vue']", 'external = []')),
  },
  {
    name: 'Vue is in `dependencies`',
    users: 'The same, if they have another version',
    noticed: ['test:package'],
    change: (edit) =>
      edit.json('package.json', (pkg) => {
        pkg.dependencies = { vue: '3.5.48' }
      }),
  },
  {
    name: 'You use `window` outside of `onMounted`',
    users: 'An error page in Nuxt: `window is not defined`',
    noticed: ['test:package'],
    change: (edit) =>
      edit(COMPONENT, (code) =>
        code
          .replace('const name = useId()', 'const name = useId()\nconst wide = window.innerWidth > 600')
          .replace('<fieldset class="star-rating">', '<fieldset class="star-rating" :data-wide="wide">'),
      ),
  },
  {
    name: 'You make an id with `Math.random()`',
    users: 'A `Hydration` error on every page load',
    noticed: ['test:package'],
    change: (edit) =>
      edit(COMPONENT, (code) =>
        code
          .replace("import { useId } from 'vue'\n", '')
          .replace('const name = useId()', 'const name = String(Math.random())')
          .replace('<legend class', '<legend :id="name" class'),
      ),
  },
  {
    name: '`sideEffects` is `false`',
    users: 'No styles, if they build with webpack',
    noticed: ['test:package'],
    change: (edit) =>
      edit.json('package.json', (pkg) => {
        pkg.sideEffects = false
      }),
  },
  {
    name: "The README doesn't import the CSS",
    users: 'No styles at all',
    noticed: ['test:package'],
    change: (edit) => edit('README.md', (text) => text.replace("import 'vue-package-template/style.css'\n", '')),
  },
  {
    name: "`exports` doesn't name the CSS",
    users: '`"./style.css" is not exported`',
    noticed: ['test:package'],
    change: (edit) =>
      edit.json('package.json', (pkg) => {
        delete pkg.exports['./style.css']
      }),
  },
  {
    name: 'A style for `legend`, without `scoped`',
    users: 'Every other `<legend>` on their page changes too',
    noticed: ['test:package'],
    change: (edit) =>
      edit(COMPONENT, (code) =>
        code
          .replace('<style scoped>', '<style>')
          .replace('.star-rating__label {\n  padding: 0;', 'legend {\n  padding: 0;'),
      ),
  },
  {
    name: 'The types say `./StarRating.vue`',
    users: 'All types are `any`, if they use "nodenext"',
    noticed: ['test:package'],
    change: (edit) =>
      edit.json('package.json', (pkg) => {
        pkg.scripts.build = pkg.scripts.build.replace(' && node scripts/fix-types.mjs', '')
      }),
  },
  {
    name: 'You promise an older Vue than your types need',
    users: 'All types are `any`',
    noticed: ['test:package'],
    change: (edit) =>
      edit.json('package.json', (pkg) => {
        pkg.peerDependencies.vue = '^3.5.0'
      }),
  },
  {
    name: '`files` is missing in package.json',
    users: 'They get your tests, but not your component',
    noticed: ['test:package'],
    change: (edit) =>
      edit.json('package.json', (pkg) => {
        delete pkg.files
      }),
  },
  {
    name: 'You rename a prop, and the README shows the old name',
    users: "They copy an example that doesn't work",
    noticed: ['test:package'],
    change: async (edit) => {
      await edit(COMPONENT, (code) =>
        code
          .replace('{ label, max', '{ title, max')
          .replace('  label: string', '  title: string')
          .replace('{{ label }}', '{{ title }}'),
      )
      await edit('test/StarRating.test.ts', (code) => code.replaceAll('label:', 'title:'))
      await edit('playground/App.vue', (code) => code.replaceAll('label=', 'title='))
    },
  },
]

const RECIPES = [
  {
    name: 'Nothing changes',
    change: async () => {},
  },
  {
    name: 'A second component',
    change: async (edit) => {
      await edit(
        'src/ThumbsUp.vue',
        () =>
          `<script setup lang="ts">\nconst thanks = defineModel<boolean>({ default: false })\n</script>\n\n<template>\n  <button class="thumbs-up" type="button" :aria-pressed="thanks" @click="thanks = !thanks"><slot>👍</slot></button>\n</template>\n\n<style scoped>\n.thumbs-up[aria-pressed='true'] {\n  background: gold;\n}\n</style>\n`,
      )
      await edit('src/index.ts', (code) => `${code}export { default as ThumbsUp } from './ThumbsUp.vue'\n`)
      await edit(
        'README.md',
        (text) =>
          `${text}\n\`\`\`vue\n<script setup lang="ts">\nimport { ThumbsUp } from 'vue-package-template'\nimport 'vue-package-template/style.css'\n</script>\n\n<template>\n  <ThumbsUp>Good</ThumbsUp>\n</template>\n\`\`\`\n`,
      )
    },
  },
  {
    name: 'A composable',
    change: async (edit) => {
      await edit(
        'src/useCounter.ts',
        () =>
          `import { ref, type Ref } from 'vue'\n\nexport function useCounter(): { count: Ref<number>, more: () => void } {\n  const count = ref(0)\n  return { count, more: () => { count.value += 1 } }\n}\n`,
      )
      await edit('src/index.ts', (code) => `${code}export { useCounter } from './useCounter.ts'\n`)
      await edit(
        'README.md',
        (text) =>
          `${text}\n\`\`\`vue\n<script setup lang="ts">\nimport { useCounter } from 'vue-package-template'\n\nconst { count, more } = useCounter()\n</script>\n\n<template>\n  <button type="button" @click="more">{{ count }}</button>\n</template>\n\`\`\`\n`,
      )
    },
  },
]

const words = process.argv.slice(2)
const write = words.includes('--write')
const [part, parts] = (words.find((word) => word.startsWith('--part='))?.slice(7) ?? '1/1').split('/').map(Number)
const only = words.find((word) => !word.startsWith('--'))?.toLowerCase() ?? ''
const list = [...RECIPES.map((recipe) => ({ ...recipe, noticed: [] })), ...MISTAKES]
  .filter(({ name }) => name.toLowerCase().includes(only))
  .filter((_, i) => i % parts === part - 1)
const queue = list.values()
let surprises = 0
await Promise.all(
  Array.from({ length: Math.max(1, Math.floor(availableParallelism() / 3)) }, async () => {
    for (const mistake of queue) {
      const { noticed, says } = await tryIt(mistake)
      const expected = noticed.join() === mistake.noticed.join()
      if (!expected) surprises += 1
      console.log(
        `${expected ? ' ' : '!'} ${mistake.name}\n    ${noticed.join(', ') || 'nobody'}${expected ? '' : `, and I expected ${mistake.noticed.join(', ') || 'nobody'}`}`,
      )
      for (const line of says) console.log(`      ${line}`)
    }
  }),
)

const table = [
  '| The mistake | What your users get | Who notices |',
  '|---|---|---|',
  ...MISTAKES.map(({ name, users, noticed }) => `| ${name} | ${users} | \`${noticed[0]}\` |`),
].join('\n')
const page = await readFile('docs/mistakes.md', 'utf8')
const right = page.replace(/<!-- table -->[\s\S]*<!-- end -->/, () => `<!-- table -->\n${table}\n<!-- end -->`)
if (write) await writeFile('docs/mistakes.md', right)
else if (right !== page) {
  console.log('\nThe table in docs/mistakes.md is old. Run "npm run test:template -- --write".')
  surprises += 1
}
process.exitCode = surprises ? 1 : 0

/** Makes a copy of the template, changes it, and runs all the commands there. */
async function tryIt({ change }) {
  const folder = await mkdtemp(join(tmpdir(), 'template-'))
  try {
    await cp('.', folder, {
      recursive: true,
      filter: (path) => !/^(node_modules|dist|\.git|\.vitest)([\\/]|$)/.test(path),
    })
    await symlink(join(process.cwd(), 'node_modules'), join(folder, 'node_modules'), 'junction')
    const edit = async (file, how) => {
      const before = await readFile(join(folder, file), 'utf8').catch(() => '')
      const after = how(before)
      if (after === before) throw new Error(`The change to ${file} does nothing.`)
      await writeFile(join(folder, file), after)
    }
    edit.json = (file, how) =>
      edit(file, (text) => {
        const data = JSON.parse(text)
        how(data)
        return JSON.stringify(data, null, 2)
      })
    await change(edit)
    const runs = await Promise.all(COMMANDS.map((command) => npm(folder, 'run', '--silent', command)))
    const says = runs.flatMap(({ code, text }, i) =>
      code
        ? [
            `${COMMANDS[i]}: ${text
              .split('\n')
              .find((line) => /✗|rror|×|warning/.test(line))
              ?.trim()}`,
          ]
        : [],
    )
    return { noticed: COMMANDS.filter((_, i) => runs[i].code !== 0), says }
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
}

function npm(cwd, ...args) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [process.env.npm_execpath, ...args], {
      cwd,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    let text = ''
    for (const out of [child.stdout, child.stderr])
      out.on('data', (data) => {
        text += data
      })
    child.on('close', (code) => resolve({ code, text }))
  })
}
