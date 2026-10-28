import { expect, test } from '@playwright/test'
import { open } from './helpers'

// Landing page cho khách chưa đăng nhập: nội dung phải khớp với app (SM-2 + độ khó AI, gói Premium)
test('landing page describes the current product and plans', async ({ page }) => {
  await open(page, '/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Nhớ từ vựng')
  await expect(page.getByText('Lịch ôn SM-2 theo độ khó của từng từ')).toBeVisible()
  // Không còn nhắc tới mô hình HLR đã bỏ
  await expect(page.getByText(/Half-Life|Duolingo/)).toHaveCount(0)

  const features = page.locator('#tinh-nang')
  await expect(features.getByRole('heading', { level: 3 })).toHaveCount(9)
  await expect(features.getByText('Premium', { exact: true })).toHaveCount(4)

  const pricing = page.locator('#bang-gia')
  await expect(pricing.getByText('99.000đ')).toBeVisible()
  await expect(pricing.getByText('Dùng thử 10 phút')).toBeVisible()
  await expect(pricing.getByRole('link', { name: /Dùng thử miễn phí/ })).toHaveAttribute(
    'href',
    '/register',
  )

  await page.getByRole('link', { name: 'Bảng giá' }).first().click()
  await expect(page).toHaveURL(/#bang-gia$/)
  await expect(page.getByText('API: đã kết nối')).toBeVisible()
  await page.screenshot({ path: 'test-results/screens/landing.png', fullPage: true })
})

test('landing page on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await open(page, '/')
  // Không tràn ngang
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
  await page.screenshot({ path: 'test-results/screens/landing-mobile.png', fullPage: true })
})
