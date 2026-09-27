import { expect, test } from '@playwright/test'
import { hydrated, login, open } from './helpers'

test('add a ready-made deck from the library and start studying', async ({ page }) => {
  await login(page)

  await open(page, '/library?level=A2')
  const card = page.locator('article', { hasText: 'Mua sắm & tiền bạc' })
  await expect(card).toBeVisible()
  await page.screenshot({ path: 'test-results/screens/library.png', fullPage: true })

  // Xem trước danh sách từ
  await card.getByRole('link', { name: 'Xem trước' }).click()
  await expect(page).toHaveURL(/\/library\/[0-9a-f-]{36}$/)
  await hydrated(page)
  await expect(page.getByRole('cell', { name: 'mặc thử' })).toBeVisible()
  const libraryUrl = page.url()

  // Thêm vào bộ từ của tôi → mở deck vừa sao chép
  await page.getByRole('button', { name: 'Thêm vào bộ từ của tôi' }).click()
  await expect(page).toHaveURL(/\/decks\/[0-9a-f-]{36}$/)
  await hydrated(page)
  await expect(page.getByRole('heading', { name: 'Mua sắm & tiền bạc' })).toBeVisible()
  await expect(page.getByRole('cell', { name: 'mặc thử' })).toBeVisible()
  const deckUrl = page.url()

  // Học được ngay
  await open(page, `${deckUrl}/study`)
  await expect(page.getByRole('button', { name: /Bấm để xem nghĩa/ })).toBeVisible()

  // Thư viện hiện trạng thái đã thêm
  await open(page, libraryUrl)
  await expect(page.getByRole('link', { name: /Đã thêm/ })).toBeVisible()

  // Dọn dẹp
  await open(page, deckUrl)
  await page.getByRole('button', { name: 'Xóa', exact: true }).click()
  await page.getByRole('button', { name: 'Xóa bộ từ' }).click()
  await expect(page).toHaveURL(/\/decks$/)
})
