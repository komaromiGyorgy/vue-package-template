# A component for other people

In your own app you know everything around a component. In a package you don't: not the page, not the styles, not even if there's a browser. This is what I'd look at before I publish one.

[StarRating.vue](../src/StarRating.vue) does all of it, in about 70 lines.

## Props

- **Give them types and a comment.** Your users see the comment in their editor when they type.

  ```ts
  const { label, max = 5 } = defineProps<{
    /** What people rate. It stands above the stars, and screen readers read it out. */
    label: string
    /** How many stars there are. */
    max?: number
  }>()
  ```

- **Don't change what came in.** If a prop is an object, it belongs to your user. Send an event instead. The linter notices this one.
- **Don't write words into the component,** not even "on" and "off". Not everybody speaks English. Take them as a prop or a slot, like `label` here.

Vue only checks your props in TypeScript. Its build removes the check that runs in the browser, so somebody who writes plain JavaScript gets no warning if they forget one.

## Events and v-model

- **If your component has one main value, use `defineModel`.** Then `v-model` works, and it also works without it.

  ```ts
  /** How many stars are chosen. 0 means none yet. */
  const stars = defineModel<number>({ default: 0 })
  ```

- **For everything else, use `defineEmits` with types.** Then your users know what they get.

## Slots

A slot is better than ten props for icons, colors and texts. Tell it what's going on, so your users can react:

```vue
<slot name="star" :on="star <= stars">{{ star <= stars ? '★' : '☆' }}</slot>
```

What's between the tags is what people see if they bring nothing.

## Styles

| Do this | Because without it |
|---|---|
| `<style scoped>` | your style for `label` changes every label on their page |
| Class names with the name of your component, like `star-rating__star` | their style for `.star` changes yours, and `scoped` doesn't stop that |
| `var(--star-rating-on, #b45309)` for colors and sizes | they have to fight your CSS to change a color |
| Styles in the component, not in an extra import in your code | Node can't load your package, because it doesn't know CSS |

Your users import the CSS once: `import 'your-package/style.css'`. Say it in your README. The package check notices if you forget.

## Ids

`useId()` gives you an id that's the same on the server and in the browser. With `Math.random()` you get another one on each side, and Vue complains about it on every page load.

## No browser on the server

In Nuxt, your component runs on a server first. There's no `window` and no `document`.

- **Put everything that needs a browser into `onMounted`,** or into something that only runs after a click.
- **Clean up in `onUnmounted`:** timers, observers, and listeners on `window`. Your component can come and go a hundred times on one page.
- **Render the same thing on both sides.** Dates, languages and random numbers are the usual trap.

## Keyboard and screen readers

Use real buttons, inputs and links, because browsers and screen readers know them already. The stars here are five radio buttons, so the arrow keys work, and I didn't write a line for it.

Sometimes HTML doesn't have what you need, like tabs or a switch. The W3C has [a page for each of them](https://www.w3.org/WAI/ARIA/apg/patterns/). It says which keys people expect, and what a screen reader has to know.

If you want to hide one, don't use `display: none`. That takes it away from the keyboard too. Make it transparent, and put it over what people see.

Don't say anything only with a color. The chosen stars are filled and the others are empty, so you see it without colors too.

This is also why the tests run in a real browser. A fake one doesn't have arrow keys like that.
