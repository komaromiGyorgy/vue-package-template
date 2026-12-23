# {{name}}

{{description}}

## Install

```sh
npm install {{name}}
```

You need Vue 3.5.2 or newer.

## Use

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { StarRating } from '{{name}}'
import '{{name}}/style.css'

const stars = ref(3)
</script>

<template>
  <StarRating v-model="stars" label="How was the soup?" />
</template>
```

| Prop | What it does | Default |
|---|---|---|
| `label` | What people rate. Screen readers read it out | You have to give one |
| `max` | How many stars there are | `5` |
| `v-model` | How many stars are chosen | `0` |

Use the slot `star` for your own star. `on` tells you if it's chosen:

```html
<StarRating v-model="stars" label="How was the soup?">
  <template #star="{ on }">{{ on ? '♥' : '♡' }}</template>
</StarRating>
```

You can change the look with `--star-rating-on`, `--star-rating-off` and `--star-rating-size`.

## License

MIT
