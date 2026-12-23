<script setup lang="ts">
import { useId } from 'vue'

const { label, max = 5 } = defineProps<{
  /** What people rate. It stands above the stars, and screen readers read it out. */
  label: string
  /** How many stars there are. */
  max?: number
}>()

/** How many stars are chosen. 0 means none yet. */
const stars = defineModel<number>({ default: 0 })

defineSlots<{
  /** Your own star. `on` tells you if it is chosen. */
  star?: (props: { on: boolean }) => unknown
}>()

// The inputs belong together because they share a name. useId() makes the same one on the server and in the browser.
const name = useId()
</script>

<template>
  <fieldset class="star-rating">
    <legend class="star-rating__label">{{ label }}</legend>
    <label
      v-for="star in max"
      :key="star"
      class="star-rating__star"
      :class="{ 'star-rating__star--on': star <= stars }"
    >
      <input
        v-model="stars"
        class="star-rating__input"
        type="radio"
        :name
        :value="star"
        :aria-label="`${star}/${max}`"
      />
      <slot name="star" :on="star <= stars">{{ star <= stars ? '★' : '☆' }}</slot>
    </label>
  </fieldset>
</template>

<style scoped>
.star-rating {
  border: 0;
  margin: 0;
  padding: 0;
}

.star-rating__label {
  padding: 0;
}

.star-rating__star {
  color: var(--star-rating-off, #767676);
  cursor: pointer;
  display: inline-block;
  font-size: var(--star-rating-size, 2rem);
  line-height: 1.2;
  position: relative;
}

.star-rating__star--on {
  color: var(--star-rating-on, #b45309);
}

/* You see the star, but the input is still there for the keyboard. "display: none" would take it away. */
.star-rating__input {
  cursor: inherit;
  height: 100%;
  inset: 0;
  margin: 0;
  opacity: 0;
  position: absolute;
  width: 100%;
}

.star-rating__star:has(:focus-visible) {
  outline: 2px solid;
}
</style>
