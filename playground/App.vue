<script setup lang="ts">
import { ref } from 'vue'
import { StarRating } from '../src/index.ts'

const soup = ref(3)
const bread = ref(0)
</script>

<template>
  <StarRating v-model="soup" label="How was the soup?" />
  <StarRating v-model="bread" label="And the bread?" :max="3" style="--star-rating-on: #be185d">
    <template #star="{ on }">{{ on ? '♥' : '♡' }}</template>
  </StarRating>
  <p>Soup {{ soup }}, bread {{ bread }}</p>
</template>
