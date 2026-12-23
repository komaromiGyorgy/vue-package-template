# 15 mistakes, and who notices them

I took the template and made one mistake at a time. After each one I ran the four commands, and wrote down who noticed.

<!-- table -->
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
