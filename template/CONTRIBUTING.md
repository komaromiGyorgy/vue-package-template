# Working on {{name}}

You need Node 22.13 or newer. Start with these two:

```sh
npm install
npx playwright install --only-shell chromium
```

| Command | What it does |
|---|---|
| `npm run dev` | Opens a page with the component from `playground/`. It changes while you type |
| `npm test` | Runs the tests from `test/` in a real browser |
| `npm run check` | Runs everything that GitHub runs too: lint, types, tests, and the package check |
| `npm run test:package` | Only the package check. It packs the package, installs it in an empty project, and builds an app there from the example in the README |

## Publish a new version

1. Commit your changes.
2. Run `npm version patch`. Use `minor` if there is something new, and `major` if somebody has to change their code.
3. Run `git push --follow-tags`. GitHub checks the package again and uploads it to npm, but nobody can install it yet.
4. Run `npm stage list`, and then `npm stage approve` with the id from that list. You can also approve it on npmjs.com, under "Staged Packages".

The first version needs a few steps more. They're in the guides of the template that this package started from:

- [Publish it](https://github.com/komaromiGyorgy/vue-package-template/blob/main/docs/publish.md)
- [A component for other people](https://github.com/komaromiGyorgy/vue-package-template/blob/main/docs/component.md): props, events, styles, servers and keyboards
- [package.json, line by line](https://github.com/komaromiGyorgy/vue-package-template/blob/main/docs/package-json.md)
- [Change it](https://github.com/komaromiGyorgy/vue-package-template/blob/main/docs/change-it.md): a second component, another package, TypeScript 7
