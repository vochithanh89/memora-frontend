import { defineConfig } from '@playwright/test'

/**
 * E2E chạy trên máy dev, với cả API và frontend đang chạy (`npm run dev` ở workspace gốc)
 * và DB đã seed tài khoản demo (`npm run db:seed`). Không chạy trong CI vì cần repo API.
 */
export default defineConfig({
  testDir: './e2e',
  outputDir: './test-results',
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list']],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:4321',
    // Dùng Edge cài sẵn trên máy, không cần `playwright install`
    channel: process.env.E2E_BROWSER_CHANNEL ?? 'msedge',
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
})
