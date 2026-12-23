import vue from '@vitejs/plugin-vue'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'

/** What your users install themselves. It stays out of your package, and Vite loads it before the tests start. */
const external = ['vue']

export default defineConfig({
  plugins: [vue()],
  build: {
    lib: { entry: 'src/index.ts', formats: ['es'], fileName: 'index', cssFileName: 'style' },
    minify: false,
    rolldownOptions: { external },
  },
  optimizeDeps: { include: external },
  test: {
    include: ['test/**/*.test.ts'],
    browser: { enabled: true, headless: true, provider: playwright(), instances: [{ browser: 'chromium' }] },
  },
})
