import { expect, test, type Locator } from '@playwright/test'
import { hydrated, login, open } from './helpers'

// Điện thoại màn hình cảm ứng: media query `pointer: coarse` bật, gợi ý phím tắt bị ẩn
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

/** Vuốt ngang trên phần tử bằng sự kiện pointer kiểu touch (Playwright không có sẵn thao tác vuốt) */
async function swipe(target: Locator, dx: number) {
  const box = (await target.boundingBox())!
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  const event = (type: string, clientX: number) =>
    target.dispatchEvent(type, {
      pointerType: 'touch',
      pointerId: 1,
      isPrimary: true,
      clientX,
      clientY: y,
    })
  await event('pointerdown', x)
  for (let i = 1; i <= 5; i++) await event('pointermove', x + (dx * i) / 5)
  await event('pointerup', x + dx)
  // App bỏ qua click trong 400ms sau khi vuốt (click trình duyệt bắn kèm cú vuốt); chờ như người dùng thật
  await target.page().waitForTimeout(500)
}

test('study on a phone: tap to flip, swipe to grade, bottom tab bar', async ({ page }) => {
  await login(page)

  // Bộ từ riêng cho test
  await open(page, '/library?level=A1')
  // Nút "Thêm" là island client:visible: vừa cuộn tới có thể chưa hydrate xong, nên thử lại
  // (thêm lần nữa cũng không tạo bản trùng: API trả về bộ đã thêm)
  const add = page
    .locator('article', { hasText: 'Màu sắc & quần áo' })
    .getByRole('button', { name: 'Thêm' })
  await expect(async () => {
    await add.click()
    await expect(page).toHaveURL(/\/decks\/[0-9a-f-]{36}$/, { timeout: 2000 })
  }).toPass()
  const deckUrl = page.url()

  await open(page, `${deckUrl}/study?mode=all`)
  const card = page.getByRole('button', { name: /Bấm để xem nghĩa|Bấm để lật lại/ })
  await expect(page.getByText('Chạm vào thẻ để xem nghĩa').first()).toBeVisible()
  await expect(page.getByText('Bấm vào thẻ hoặc').first()).toBeHidden()

  // Chưa lật thì vuốt không chấm điểm
  await swipe(card, 150)
  await expect(page.getByText('1/25')).toBeVisible()

  // Chạm để lật, vuốt phải = đã nhớ
  await card.click()
  await expect(page.getByText('Hoặc vuốt thẻ: sang phải nếu đã nhớ')).toBeVisible()
  await page.screenshot({ path: 'test-results/screens/mobile-study.png' })
  await swipe(card, 150)
  await expect(page.getByText('2/25')).toBeVisible()

  // Vuốt trái = chưa nhớ
  await card.click()
  await swipe(card, -150)
  await expect(page.getByText('3/25')).toBeVisible()

  // Tiến độ bộ từ: 1 đã nhớ, 1 chưa nhớ — đi bằng thanh tab dưới đáy
  await page
    .getByRole('navigation', { name: 'Menu chính' })
    .getByRole('link', { name: 'Bộ từ' })
    .click()
  await expect(page).toHaveURL(/\/decks$/)
  await open(page, deckUrl)
  await expect(page.getByRole('button', { name: /Đã nhớ\s*1/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /Chưa nhớ\s*1/ })).toBeVisible()

  // Dọn dẹp
  await hydrated(page)
  await page.getByRole('button', { name: 'Xóa', exact: true }).click()
  await page.getByRole('button', { name: 'Xóa bộ từ' }).click()
  await expect(page).toHaveURL(/\/decks$/)
})
