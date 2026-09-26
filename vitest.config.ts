import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

// Unit test cho code thuần (src/lib, src/stores). Trang Astro và luồng người dùng được test bằng E2E.
export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: { include: ['test/**/*.test.ts'] },
})
