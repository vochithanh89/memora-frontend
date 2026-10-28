import { expect, type Page } from '@playwright/test'

// Tài khoản demo tạo bởi `npm run db:seed` của memora-api (đã xác thực email)
export const DEMO = { email: 'demo@memora.local', password: 'demo1234' }
// Admin mặc định (F18), cũng do `npm run db:seed` tạo
export const ADMIN = { email: 'ct03dev@gmail.com', password: 'admin1234' }

/**
 * Chờ các island client:load / client:idle hydrate xong (Astro bỏ thuộc tính `ssr`).
 * Điền form trước lúc đó thì React hydrate sẽ ghi đè giá trị, bấm nút thì chưa có handler.
 * Gọi sau mọi lần chuyển trang, kể cả chuyển trang bằng ClientRouter.
 */
export async function hydrated(page: Page) {
  await page.waitForFunction(
    () => !document.querySelector('astro-island[ssr]:is([client="load"], [client="idle"])'),
  )
}

/** Tải trang (điều hướng thật) rồi chờ hydrate. */
export async function open(page: Page, url: string) {
  await page.goto(url)
  await hydrated(page)
}

export async function login(page: Page, account = DEMO) {
  await open(page, '/login')
  await page.getByLabel('Email').fill(account.email)
  await page.getByLabel('Mật khẩu', { exact: true }).fill(account.password)
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
  await hydrated(page)
}
