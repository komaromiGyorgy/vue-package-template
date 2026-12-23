# 15 mistakes, and who notices them

I took the template and made one mistake at a time. After each one I ran the four commands, and wrote down who noticed.

<!-- table -->
| The mistake | What your users get | Who notices |
|---|---|---|
| You change an object that came in as a prop | Their data changes, and they don't know why | `lint` |
| You put `undefined` where your types promise a number | Their code breaks on something that can't happen | `types` |
| You hide an input with `display: none` | Nobody can use it with the keyboard | `test` |
| Vue is in your package, because it isn't `external` | The component doesn't react any more | `test:package` |
| Vue is in `dependencies` | The same, if they have another version | `test:package` |
| You use `window` outside of `onMounted` | An error page in Nuxt: `window is not defined` | `test:package` |
| You make an id with `Math.random()` | `Hydration` warnings, and labels that point nowhere | `test:package` |
| `sideEffects` is `false` | No styles, if they build with webpack | `test:package` |
| The README doesn't import the CSS | No styles at all | `test:package` |
| `exports` doesn't name the CSS | `"./style.css" is not exported` | `test:package` |
| A style for `legend`, without `scoped` | Every other `<legend>` on their page changes too | `test:package` |
| The types say `./StarRating.vue` | All types are `any`, if they use "nodenext" | `test:package` |
| You promise an older Vue than your types need | All types are `any` | `test:package` |
| `files` is missing in package.json | They get your tests, but not your component | `test:package` |
| You rename a prop, and the README shows the old name | They copy an example that doesn't work | `test:package` |
<!-- end -->

If TypeScript notices something, the package can't be built either. So `test:package` stops there too.

## How to read this

- **Most of them look fine on your computer.** Your tests use the files in `src/`, there's always a browser, and there's only one Vue. For your users that isn't sure.
- **I picked these mistakes.** They happen to real packages, but the numbers don't say how often.
- **They run again after every change.** The code for it is in [test-template.mjs](../template/test-template.mjs). If one of them gets through, the run on GitHub fails.

## What nobody notices

These are still your job:

- **You break something in a small version.** You remove a prop, and only raise the last number. [This table](publish.md#which-number) helps.
- **An explanation in your README is wrong.** Only the examples run, not the sentences.
- **It works, but not after a click.** The package check opens the page and looks for errors. What happens after a click is for your tests.
