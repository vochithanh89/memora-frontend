import { expect, test } from '@playwright/test'
import { hydrated, login, open } from './helpers'

// Gọi Gemini thật: cần LLM_API_KEY trong memora-api/.dev.vars. Văn bản và từ cố định nên từ lần
// chạy thứ hai sẽ trúng ai_cache, không tốn thêm lượt AI.
const TEXT =
  'Climate change is one of the most pressing issues of our time. Rising sea levels threaten ' +
  'coastal communities, while prolonged droughts devastate agriculture.'

test.setTimeout(120_000)

test('create a deck from a text with AI, then fill a card with AI', async ({ page }) => {
  await login(page)

  // --- Tạo bộ từ từ văn bản ---
  await open(page, '/decks')
  await page.getByRole('link', { name: 'Tạo bằng AI', exact: true }).click()
  await expect(page).toHaveURL(/\/decks\/from-text$/)
  await hydrated(page)

  await page.getByLabel('Đoạn văn bản tiếng Anh').fill(TEXT)
  await expect(page.getByText(/Còn \d+\/\d+ lượt AI hôm nay/)).toBeVisible()
  await page.getByRole('button', { name: 'Tìm từ vựng bằng AI' }).click()

  const title = page.getByLabel('Tên bộ từ')
  await expect(title).not.toHaveValue('', { timeout: 60_000 })
  const items = page.getByRole('checkbox', { name: /^Chọn từ / })
  const total = await items.count()
  expect(total).toBeGreaterThan(2)
  await page.screenshot({ path: 'test-results/screens/ai-preview.png', fullPage: true })

  // Bỏ chọn từ đầu tiên, đổi tên bộ từ
  await items.first().click()
  await expect(page.getByText(`Đã chọn ${total - 1}/${total} từ`)).toBeVisible()
  const deckTitle = `AI E2E ${Date.now()}`
  await title.fill(deckTitle)
  await page.getByRole('button', { name: `Tạo bộ từ (${total - 1} từ)` }).click()

  await expect(page.getByRole('heading', { name: deckTitle })).toBeVisible()
  await hydrated(page)
  await expect(
    page.getByRole('button', { name: new RegExp(`Tất cả\\s*${total - 1}`) }),
  ).toBeVisible()

  // --- Điền bằng AI trong modal thêm từ ---
  await page.getByRole('button', { name: 'Thêm từ' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Từ', { exact: true }).fill('resilient')
  await dialog.getByRole('button', { name: 'Điền bằng AI' }).click()
  await expect(dialog.getByLabel('Nghĩa', { exact: true })).not.toHaveValue('', { timeout: 30_000 })
  await expect(dialog.getByLabel('Phiên âm')).toHaveValue(/^\/.+\/$/)
  await expect(dialog.getByLabel('Loại từ')).toHaveText(/adjective/)
  await page.screenshot({ path: 'test-results/screens/ai-autofill.png' })
  await dialog.getByLabel('Nghĩa', { exact: true }).press('Enter')
  // Câu ví dụ cũng chứa từ này: lấy ô đầu tiên (cột Từ)
  await expect(page.locator('td', { hasText: 'resilient' }).first()).toBeVisible()
  await dialog.getByRole('button', { name: 'Xong' }).click()
  await expect(page.getByRole('button', { name: new RegExp(`Tất cả\\s*${total}`) })).toBeVisible()

  // Đóng modal thì trang tải lại phần SSR: chờ số từ ở đầu trang cập nhật rồi mới thao tác tiếp
  await expect(page.getByRole('link', { name: `Học ngay (${total})` })).toBeVisible()
  await hydrated(page)

  // Dọn dẹp
  await page.getByRole('button', { name: 'Xóa', exact: true }).click()
  await page.getByRole('button', { name: 'Xóa bộ từ' }).click()
  await expect(page).toHaveURL(/\/decks$/)
})
