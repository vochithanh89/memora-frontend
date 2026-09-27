import { expect, test } from '@playwright/test'
import { hydrated, login, open } from './helpers'

test('create a deck, add words, study with flashcards and see progress', async ({ page }) => {
  const deckTitle = `E2E ${Date.now()}`
  await login(page)

  // --- F3: tạo bộ từ ---
  await open(page, '/decks')
  await page.getByRole('button', { name: 'Tạo bộ từ' }).first().click()
  await page.getByLabel('Tên bộ từ').fill(deckTitle)
  await page.getByRole('dialog').getByRole('button', { name: 'Tạo bộ từ' }).click()
  await expect(page.getByRole('heading', { name: deckTitle })).toBeVisible()
  await hydrated(page)
  const deckUrl = page.url()

  // --- F4: thêm từ trong modal (Enter để lưu, modal giữ mở để nhập tiếp) ---
  await page.getByRole('button', { name: 'Thêm từ đầu tiên' }).click()
  const dialog = page.getByRole('dialog')
  for (const [word, meaning] of [
    ['apple', 'quả táo'],
    ['book', 'quyển sách'],
    ['cat', 'con mèo'],
  ]) {
    await dialog.getByLabel('Từ', { exact: true }).fill(word)
    await dialog.getByLabel('Nghĩa', { exact: true }).fill(meaning)
    await dialog.getByLabel('Nghĩa', { exact: true }).press('Enter')
    // Modal đang mở thì Radix ẩn phần còn lại khỏi cây a11y, nên tìm ô bảng bằng CSS
    await expect(page.locator('td', { hasText: meaning })).toBeVisible()
    await expect(dialog.getByLabel('Từ', { exact: true })).toHaveValue('')
  }
  await page.screenshot({ path: 'test-results/screens/card-add-dialog.png' })
  await dialog.getByRole('button', { name: 'Xong' }).click()
  await expect(dialog).toBeHidden()
  // Đóng modal thì trang tải lại phần SSR: số từ cập nhật, nút "Học ngay" mở khóa
  await expect(page.getByRole('link', { name: 'Học ngay' })).toBeVisible()
  await hydrated(page)

  // Sửa trong modal: điền sẵn giá trị cũ, lưu xong thì đóng
  await page.getByRole('button', { name: 'Sửa book' }).click()
  await expect(dialog.getByLabel('Nghĩa', { exact: true })).toHaveValue('quyển sách')
  await dialog.getByLabel('Nghĩa', { exact: true }).fill('cuốn sách')
  await dialog.getByLabel('Nghĩa', { exact: true }).press('Enter')
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('cell', { name: 'cuốn sách' })).toBeVisible()
  await page.screenshot({ path: 'test-results/screens/card-table.png' })

  // --- F5: học bằng flashcard (chế độ học tự do để không phụ thuộc giới hạn từ mới/ngày) ---
  await open(page, `${deckUrl}/study?mode=all`)
  const grades = { apple: true, book: false, cat: true } as Record<string, boolean>
  for (let i = 0; i < 3; i++) {
    const card = page.getByRole('button', { name: /Bấm để xem nghĩa/ })
    const word = (await card.getAttribute('aria-label'))!.split('.')[0]!
    await page.keyboard.press('Space')
    await expect(page.getByRole('button', { name: /Bấm để lật lại/ })).toBeVisible()
    if (i === 0) {
      // Chờ hết hiệu ứng lật thẻ rồi chụp mặt sau
      await page.waitForTimeout(600)
      await page.screenshot({ path: 'test-results/screens/study-card-back.png' })
    }
    await page.keyboard.press(grades[word] ? '2' : '1')
    if (i < 2) await expect(page.getByText(`${i + 2}/3`)).toBeVisible()
  }
  await expect(page.getByRole('heading', { name: 'Hoàn thành phiên học!' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Học lại 1 thẻ chưa nhớ' })).toBeVisible()
  await page.screenshot({ path: 'test-results/screens/study-finished.png' })

  // --- Tiến độ cơ bản trên trang bộ từ ---
  await open(page, deckUrl)
  await expect(page.locator('li', { hasText: 'Đã nhớ' })).toContainText('2')
  await expect(page.locator('li', { hasText: 'Chưa nhớ' })).toContainText('1')
  await expect(page.getByRole('row', { name: /book/ })).toContainText('Chưa nhớ')
  await page.screenshot({ path: 'test-results/screens/deck-detail.png', fullPage: true })

  // Dashboard có số liệu
  await open(page, '/dashboard')
  await expect(page.getByText('Từ đã nhớ')).toBeVisible()
  await page.screenshot({ path: 'test-results/screens/dashboard.png', fullPage: true })

  // --- Dọn dẹp: xóa bộ từ ---
  await open(page, deckUrl)
  await page.getByRole('button', { name: 'Xóa', exact: true }).click()
  await page.getByRole('button', { name: 'Xóa bộ từ' }).click()
  await expect(page).toHaveURL(/\/decks$/)
  await expect(page.getByText(deckTitle)).toHaveCount(0)
})

test('import words from CSV with a preview', async ({ page }) => {
  await login(page)
  await open(page, '/decks')
  await page.getByRole('button', { name: 'Tạo bộ từ' }).first().click()
  await page.getByLabel('Tên bộ từ').fill(`E2E import ${Date.now()}`)
  await page.getByRole('dialog').getByRole('button', { name: 'Tạo bộ từ' }).click()
  await expect(page).toHaveURL(/\/decks\/[0-9a-f-]{36}$/)
  const deckUrl = page.url()

  await open(page, `${deckUrl}/import`)
  await page.getByLabel('Dữ liệu CSV').fill('word,meaning\nsun,mặt trời\n,thiếu từ\nsun,trùng')
  await page.getByRole('button', { name: 'Xem trước' }).click()
  await expect(page.getByText('Sẽ được thêm')).toHaveCount(1)
  await expect(page.getByText('Trùng, bỏ qua')).toBeVisible()
  await page.screenshot({ path: 'test-results/screens/import-preview.png', fullPage: true })
  await page.getByRole('button', { name: 'Nhập 1 từ' }).click()
  await expect(page).toHaveURL(deckUrl)
  await expect(page.getByRole('cell', { name: 'mặt trời' })).toBeVisible()
  await hydrated(page)

  await page.getByRole('button', { name: 'Xóa', exact: true }).click()
  await page.getByRole('button', { name: 'Xóa bộ từ' }).click()
  await expect(page).toHaveURL(/\/decks$/)
})
