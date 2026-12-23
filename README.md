# vue-package-template

A starting point for your own Vue component on npm. It has the build, the tests and the release, and a guide for each step.

**It also tests your README.** Before you publish, `npm run test:package` packs your package, installs it in an empty project, and builds a small app from the example in your README. The app runs on a server first, like in Nuxt, and then in a real browser.

For example, your component uses `window` too early. Then you get this:

```
✓ pack     my-package-1.2.0.tgz, installed in an empty project with Vue 3.5.2
✓ files    7 files, and all of them belong there
✓ vue      only one, and it is the one from the app
✓ import   my-package: StarRating
✓ require  my-package: StarRating
✓ README   one example, put into a small app
✓ types    right, for bundlers like Vite and for Node
✗ server   ReferenceError: window is not defined
           There is no browser on a server. Move that code into onMounted().

Do not publish this yet.
```

Lint, types and the normal tests are all green in that case.

I made 15 mistakes in this template, one at a time, to see what notices them. Lint, types and tests found 3. The other 12 only showed up in the small app. [Here are all 15](docs/mistakes.md), with what your users would get.

One of them really happened to me. I had promised that the template works with Vue 3.5.0, but its types need 3.5.2.

## Make your package

You need [Node](https://nodejs.org) 22.13 or newer, git, and a GitHub account.

1. **Make a repository.** [This link](https://github.com/new?template_name=vue-package-template&template_owner=komaromiGyorgy) opens GitHub, with the template already chosen. Give it the name of your package.

2. **Get it on your computer.** The last line downloads a small Chromium for the tests, about 120 MB.

   ```sh
   git clone https://github.com/you/your-package
   cd your-package
   npm install
   npx playwright install --only-shell chromium
   ```

   npm may warn you about vulnerabilities. They're in a helper of the test tools, and nothing of that goes into your package. To be sure, run `npm audit --omit=dev`. That has to find 0.

3. **Make it yours.** This asks for the name, one sentence about it, your own name and the repository. It writes them everywhere, and deletes what only the template needs.

   ```sh
   npm run setup
   ```

4. **Write your component.** The example is in `src/`, `test/`, `playground/` and the README. Put your own in its place. This opens a small page with it, and the page changes while you type:

   ```sh
   npm run dev
   ```

5. **Check everything.** GitHub does the same when you push to `main`, and for every pull request.

   ```sh
   npm run check
   ```

6. **Publish it.** [This guide](docs/publish.md) goes from your npm account to your second version.

## What's in it

One small component, so you can see how things fit together:

<img src="docs/star-rating.png" width="360" alt="How was the soup? Three of five stars are chosen.">

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { StarRating } from 'vue-package-template'
import 'vue-package-template/style.css'

const stars = ref(3)
</script>

<template>
  <StarRating v-model="stars" label="How was the soup?" />
</template>
```

And these tools. Each command finds something that the others don't:

| Command | Tool | Notices, for example |
|---|---|---|
| `npm run lint` | [ESLint, with Vue's own rules](https://eslint.vuejs.org) | that you change an object that came in as a prop |
| `npm run types` | [vue-tsc](https://github.com/vuejs/language-tools) | that you put `undefined` where you promise a number |
| `npm test` | [Vitest, in a real Chromium](https://vitest.dev/guide/browser/) | that nobody can use it with the keyboard |
| `npm run test:package` | [one file](scripts/test-package.mjs), made for this | everything that's only wrong after you publish |

`npm run check` runs all four. [Vite](https://vite.dev/guide/build#library-mode) builds the package.

## The guides

- **[A component for other people](docs/component.md)**: props, events, styles, ids, servers and keyboards.
- **[Publish it](docs/publish.md)**: the first version by hand, and every later one from GitHub, without a token.
- **[package.json, line by line](docs/package-json.md)**: what each line does, and what happens without it.
- **[15 mistakes](docs/mistakes.md)**: what your users get, and who notices.
- **[Change it](docs/change-it.md)**: a second component, your own `use…()` function, Prettier, TypeScript 7. Also why some of it isn't in here.

## Good to know

- It's for Vue 3.5.2 and newer. I also tried the example in a real Nuxt 4.7 app.
- It uses TypeScript 6. Vue's type checker doesn't work with TypeScript 7 yet. For your users it makes no difference.
- The release works the way [npm's docs](https://docs.npmjs.com/trusted-publishers) describe it. I tried all of it except the upload to npm, because I haven't published a real package with it yet.
- GitHub tests the template on Linux, Windows and macOS.

I told Claude Code what I wanted, and it wrote most of the code and text. The license is MIT. `npm run setup` puts your name there, because the package is yours.

For a package without Vue there's [ts-package-template](https://github.com/komaromiGyorgy/ts-package-template).
