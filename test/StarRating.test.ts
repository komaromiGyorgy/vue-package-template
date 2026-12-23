import { expect, test } from 'vitest'
import { userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-vue'
import { h, nextTick, ref } from 'vue'
import { StarRating } from '../src/index.ts'

test('a click chooses that many stars', async () => {
  const screen = await render(StarRating, { props: { label: 'Soup' } })
  await screen.getByRole('radio', { name: '3/5' }).click()
  expect(screen.emitted('update:modelValue')).toEqual([[3]])
})

test('v-model works in both directions', async () => {
  const stars = ref(2)
  const screen = await render(() =>
    h(StarRating, {
      label: 'Soup',
      modelValue: stars.value,
      'onUpdate:modelValue': (n: number) => {
        stars.value = n
      },
    }),
  )
  await expect.element(screen.getByRole('radio', { name: '2/5' })).toBeChecked()
  await screen.getByRole('radio', { name: '4/5' }).click()
  expect(stars.value).toBe(4)
  stars.value = 1
  await nextTick()
  await expect.element(screen.getByRole('radio', { name: '1/5' })).toBeChecked()
})

test('the arrow keys move from star to star', async () => {
  const stars = ref(3)
  const screen = await render(() =>
    h(StarRating, {
      label: 'Soup',
      modelValue: stars.value,
      'onUpdate:modelValue': (n: number) => {
        stars.value = n
      },
    }),
  )
  await userEvent.tab()
  await expect.element(screen.getByRole('radio', { name: '3/5' })).toHaveFocus()
  await userEvent.keyboard('{ArrowRight}')
  expect(stars.value).toBe(4)
})

test('two of them on one page do not share their stars', async () => {
  const screen = await render(() => [
    h(StarRating, { label: 'Soup', modelValue: 1 }),
    h(StarRating, { label: 'Bread', modelValue: 5 }),
  ])
  await expect.element(screen.getByRole('group', { name: 'Soup' }).getByRole('radio', { name: '1/5' })).toBeChecked()
  await expect.element(screen.getByRole('group', { name: 'Bread' }).getByRole('radio', { name: '5/5' })).toBeChecked()
})

test('you can bring your own star', async () => {
  const screen = await render(StarRating, {
    props: { label: 'Soup', max: 3, modelValue: 2 },
    slots: { star: ({ on }: { on: boolean }) => (on ? 'yes ' : 'no ') },
  })
  expect(screen.getByRole('group').element().textContent).toContain('yes yes no')
})
