# package.json, line by line

Your users depend on these lines. The commands under `scripts` are only for you.

```json
{
  "name": "your-package",
  "version": "0.1.0",
  "repository": { "type": "git", "url": "git+https://github.com/you/your-package.git" },
  "type": "module",
  "exports": {
    ".": "./dist/index.js",
    "./style.css": "./dist/style.css"
  },
  "files": ["dist"],
  "sideEffects": ["**/*.css"],
  "peerDependencies": { "vue": "^3.5.2" }
}
```

## The lines that matter

| Line | What it does | What happens if it's wrong |
|---|---|---|
| `type` | Says that your `.js` files are ES modules | Node can't load your package |
| `exports` | Lists what people can import. The rest is private, so you can rename it any time | `"./style.css" is not exported` |
| `files` | Lists what goes into the package. README, LICENSE and package.json always do | Without it, they get your tests, but not your component |
| `sideEffects` | Lets bundlers like Vite leave out the components that nobody uses, but never the CSS | With `false`, webpack leaves out the CSS too |
| `peerDependencies` | Says which Vue your users need, and that it's theirs | Two Vues in one app, and your component breaks |
| `repository` | Has to be your repository on GitHub | npm refuses the release |

**You don't see a line for the types.** TypeScript finds them on its own, because `dist/index.d.ts` is next to `dist/index.js`.

**Careful with the number after `vue`.** It's a promise. `npm run test:package` installs exactly the oldest Vue that you promise, and tries your component with it. Your own tests run with the newest one.

## Where does a package go?

| You need it because | Put it in | Command |
|---|---|---|
| your users have it already, and there can only be one, like Vue, vue-router or Pinia | `peerDependencies` | `npm install --save-peer that-package` |
| your component uses it | `dependencies` | `npm install that-package` |
| you test or build with it | `devDependencies` | `npm install -D that-package` |

For the first two, also add it to `external` in vite.config.ts. Otherwise Vite copies it into your package.

## The scripts that run on their own

| Script | When it runs | What it does |
|---|---|---|
| `prebuild` | before each build | Deletes the old `dist`, so a file that you removed doesn't go out again |
| `prepack` | before npm packs the package | Builds it, so you can't publish an old build |
| `prepublishOnly` | before `npm publish` | Runs `npm run check` |

`build` itself does three things: Vite writes the JavaScript and the CSS, vue-tsc writes the types, and [fix-types.mjs](../scripts/fix-types.mjs) repairs one line in them. The file says why.

## The other files

- **`vite.config.ts`** is for the build, the playground and the tests.
- **`tsconfig.json`** checks your code. **`tsconfig.build.json`** writes the types.
- **`.npmrc`** makes npm wait: it only installs versions that are at least a week old. When somebody hacks a package, the bad version is usually gone by then, [in 8 of 10 attacks](https://blog.yossarian.net/2025/11/21/We-should-all-be-using-dependency-cooldowns). npm knows this setting since version 11.10. If you need a newer version right away, for example because it fixes a security problem, add `--min-release-age=0` to `npm install`.
