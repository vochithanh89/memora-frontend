import { expect, test } from '@playwright/test'
import { ADMIN, DEMO, hydrated, login, open } from './helpers'

// Quản trị (F18). Tài khoản admin và giao dịch mẫu (MEMSEED*) do `npm run db:seed` tạo.

test('non-admin users get a 404 for admin pages', async ({ page }) => {
  await login(page)
  const res = await page.goto('/admin')
  expect(res?.status()).toBe(404)
  await expect(page.getByRole('link', { name: 'Quản trị' })).toHaveCount(0)
})

test('admin overview, user search and a user action with audit log', async ({ page }) => {
  await login(page, ADMIN)
  await page.getByRole('link', { name: 'Quản trị' }).first().click()
  await expect(page).toHaveURL(/\/admin$/)
  await hydrated(page)
  await expect(page.getByRole('heading', { name: 'Tổng quan' })).toBeVisible()
  await expect(page.getByText('Người học hoạt động')).toBeVisible()
  await expect(page.getByRole('list', { name: 'Đăng ký mới' })).toBeVisible()
  await page.screenshot({ path: 'test-results/screens/admin-overview.png', fullPage: true })

  // Tìm tài khoản demo
  await open(page, `/admin/users?q=${encodeURIComponent(DEMO.email)}`)
  await expect(page.getByText(DEMO.email)).toBeVisible()
  await page.getByRole('link', { name: 'Demo User' }).click()
  await expect(page).toHaveURL(/\/admin\/users\/[0-9a-f-]{36}$/)
  await hydrated(page)
  await expect(page.getByRole('heading', { name: 'Demo User' })).toBeVisible()
  await expect(page.getByText('MEMSEED1')).toBeVisible()

  // Đặt thời gian dùng thử (không ảnh hưởng Premium của tài khoản demo)
  await page.getByRole('button', { name: 'Đặt thời gian dùng thử' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Số phút').fill('10')
  const reason = `E2E ${Date.now()}`
  await dialog.getByLabel('Lý do').fill(reason)
  await dialog.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.getByText('Đã cập nhật thời gian dùng thử')).toBeVisible()
  await expect(page.getByText(`“${reason}”`)).toBeVisible()
  await page.screenshot({ path: 'test-results/screens/admin-user.png', fullPage: true })

  // Admin không tự khóa được mình: trang của chính mình không có nút khóa
  await open(page, `/admin/users?q=${encodeURIComponent(ADMIN.email)}`)
  await page.getByRole('link', { name: 'Quản trị viên' }).first().click()
  await hydrated(page)
  await expect(page.getByRole('button', { name: 'Khóa tài khoản' })).toHaveCount(0)
})

test('revenue page lists payments and exports CSV', async ({ page }) => {
  await login(page, ADMIN)
  await open(page, '/admin/revenue?days=30')
  await expect(page.getByRole('heading', { name: 'Doanh thu', exact: true })).toBeVisible()
  await expect(page.getByRole('list', { name: 'Doanh thu theo ngày' })).toBeVisible()

  await open(page, '/admin/revenue?q=MEMSEED')
  await expect(page.getByText('MEMSEED1')).toBeVisible()
  await expect(page.getByText('MEMSEED2')).toBeVisible()
  await page
    .getByRole('navigation', { name: 'Lọc theo trạng thái' })
    .getByRole('link', { name: 'Thành công' })
    .click()
  await expect(page).toHaveURL(/status=paid/)
  await hydrated(page)
  await expect(page.getByText('MEMSEED2')).toHaveCount(0)
  await page.screenshot({ path: 'test-results/screens/admin-revenue.png', fullPage: true })

  const download = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Xuất CSV' }).click()
  const file = await download
  expect(file.suggestedFilename()).toMatch(/^memora-payments-\d{4}-\d{2}-\d{2}\.csv$/)
})

test('admin pages on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await login(page, ADMIN)
  await open(page, '/admin')
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
  await page.screenshot({ path: 'test-results/screens/admin-mobile.png', fullPage: true })
})
