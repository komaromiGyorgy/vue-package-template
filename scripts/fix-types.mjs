// vue-tsc writes "from './StarRating.vue'" into the types. Vite and Nuxt projects understand that. A project with
// "moduleResolution": "nodenext" doesn't: it wants a real file ending, and without one all your types become "any".
import { readdir, readFile, writeFile } from 'node:fs/promises'

for (const file of await readdir('dist', { recursive: true })) {
  if (!file.endsWith('.d.ts')) continue
  const types = await readFile(`dist/${file}`, 'utf8')
  await writeFile(`dist/${file}`, types.replace(/(from '\.[^']+\.vue)'/g, "$1.js'"))
}
