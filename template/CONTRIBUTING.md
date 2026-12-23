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

1. Run `npm version patch`. Use `minor` if there is something new, and `major` if somebody has to change their code.
2. Run `git push --follow-tags`. GitHub checks the package again and puts it on npm's waiting list.
3. Approve it with `npm stage approve`, or under "Staged Packages" on npmjs.com.

The very first version needs a few steps more. They are in [the guide of the template](https://github.com/komaromiGyorgy/vue-package-template/blob/main/docs/publish.md).
