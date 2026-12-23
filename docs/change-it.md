# Change it

The template is small on purpose. This page shows how to add what you miss, and says why some of it isn't there from the start.

## A second component

1. Make the file, for example `src/ThumbsUp.vue`.
2. Add it to `src/index.ts`.

   ```ts
   export { default as ThumbsUp } from './ThumbsUp.vue'
   ```

3. Show it in your README, in its own `vue` block. Then the package check tries it too.

All styles go into the same `style.css`. If somebody only uses one component, the JavaScript of the others isn't in their app.

## A composable

That's Vue's word for a function like `useCounter()`. The same three steps, with a file like `src/useCounter.ts`:

```ts
export { useCounter } from './useCounter.ts'
```

## `app.use(YourPackage)`

Some packages register all their components at once. Then people can write `<StarRating>` without an import, but their editor doesn't know the component, and all of them end up in the app.

**Why it isn't here:** with an import, all of that works on its own.

## Another package that you need

If it's something small that only you use:

```sh
npm install that-package
```

If your users have it too, like Pinia or vue-router:

```sh
npm install --save-peer that-package
```

Either way, add the name to `external` in vite.config.ts. Otherwise Vite copies the package into yours.

## TypeScript 7

Vue's type checker doesn't work with it yet, and [Vue's own project generator](https://github.com/vuejs/create-vue) stays on 6.0 too. For your users it makes no difference: they can use your types with 7.

## Prettier

```sh
npm install -D prettier
npx prettier --write . --no-semi --single-quote --print-width 120
```

**Why it isn't here:** it makes code look the same, but it doesn't find mistakes. The three options are how the code here is written.

## Storybook

`npm run dev` shows whatever is in `playground/App.vue`. For one or two components that's enough. If you have ten, or designers who want to look at them, [Storybook](https://storybook.js.org/docs/get-started/frameworks/vue3-vite) is worth it.

## A changelog file

GitHub writes notes for each release, from your pull requests and commits. If you also want a file, use [Changesets](https://github.com/changesets/changesets).

**Why it isn't here:** you'd have to write something for each change, and that's a lot for a small package.
