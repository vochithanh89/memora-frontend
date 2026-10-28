import { expect, test, type Page } from '@playwright/test'
import { ADMIN, hydrated, login, open } from './helpers'

// Quản trị đợt 2–3 (F18): thư viện, độ khó từ, cấu hình runtime và các trang hệ thống.
// Playwright chạy tuần tự (1 worker) nên được đổi cấu hình thật rồi khôi phục.

const suffix = () => Date.now().toString(36)

test('create a library deck, add a word, publish it, then delete it', async ({ page }) => {
  const title = `Bộ E2E ${suffix()}`
  await login(page, ADMIN)
  await open(page, '/admin/library')
  await page.getByRole('button', { name: 'Tạo bộ từ' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Tên bộ từ').fill(title)
  await expect(dialog.getByLabel('Slug')).toHaveValue(/^bo-e2e-/)
  await dialog.getByLabel('Mô tả').fill('Bộ từ tạo bởi E2E')
  await dialog.getByLabel('Chủ đề', { exact: true }).fill('Kiểm thử')
  await dialog.getByRole('checkbox', { name: 'Đời sống hằng ngày' }).check()
  await dialog.getByRole('button', { name: 'Tạo bộ từ' }).click()

  await expect(page).toHaveURL(/\/admin\/library\/[0-9a-f-]{36}$/)
  await hydrated(page)
  await expect(page.getByText('Đang ẩn — người học chưa thấy bộ này')).toBeVisible()

  // Thêm từ bằng dialog thẻ dùng chung
  await page.getByRole('button', { name: 'Thêm từ' }).click()
  const cardDialog = page.getByRole('dialog')
  await cardDialog.getByLabel('Từ', { exact: true }).fill('meticulous')
  await cardDialog.getByLabel('Nghĩa', { exact: true }).fill('tỉ mỉ, kỹ lưỡng')
  await cardDialog.getByRole('button', { name: /^Thêm/ }).click()
  await expect(page.getByText('Đã thêm “meticulous”')).toBeVisible()
  // Đóng dialog: phần SSR tải lại (số từ), chờ island hydrate lại rồi mới bấm tiếp
  await page.keyboard.press('Escape')
  await expect(page.getByText('1 · 0')).toBeVisible()
  await hydrated(page)
  await expect(page.getByRole('cell', { name: 'tỉ mỉ, kỹ lưỡng' })).toBeVisible()

  // Xuất bản
  await page.getByRole('button', { name: 'Sửa', exact: true }).click()
  await page
    .getByRole('dialog')
    .getByRole('checkbox', { name: /Xuất bản/ })
    .check()
  await page.getByRole('dialog').getByRole('button', { name: 'Lưu' }).click()
  await expect(page.getByText('Đang hiện', { exact: true })).toBeVisible()
  await page.screenshot({ path: 'test-results/screens/admin-library-deck.png', fullPage: true })

  // Người học tìm thấy trong thư viện
  await open(page, `/library?q=${encodeURIComponent(title)}`)
  await expect(page.getByRole('link', { name: title })).toBeVisible()

  // Dọn dẹp
  await page.goBack()
  await hydrated(page)
  await page.getByRole('button', { name: 'Xóa', exact: true }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Xóa' }).click()
  await expect(page).toHaveURL(/\/admin\/library$/)
})

/** Đặt giá trị một ô số trên trang Cấu hình rồi lưu */
async function saveSetting(page: Page, label: string, value: string) {
  await open(page, '/admin/settings')
  await page.getByLabel(label).fill(value)
  await page.getByRole('button', { name: 'Lưu cấu hình' }).click()
  await expect(page.getByText('Đã lưu cấu hình')).toBeVisible()
}

test('settings take effect immediately: price and announcement', async ({ page }) => {
  await login(page, ADMIN)
  await saveSetting(page, 'Giá mỗi lần mua (VND)', '79000')
  try {
    await open(page, '/#bang-gia')
    await expect(page.locator('#bang-gia').getByText('79.000đ')).toBeVisible()
  } finally {
    await saveSetting(page, 'Giá mỗi lần mua (VND)', '99000')
  }

  // Banner thông báo
  const message = `Bảo trì E2E ${suffix()}`
  await open(page, '/admin/settings')
  await page.getByRole('checkbox', { name: 'Hiện thông báo' }).check()
  await page.getByLabel('Nội dung').fill(message)
  await page.getByRole('button', { name: 'Lưu cấu hình' }).click()
  await expect(page.getByText('Đã lưu cấu hình')).toBeVisible()
  await page.screenshot({ path: 'test-results/screens/admin-settings.png', fullPage: true })
  try {
    await open(page, '/dashboard')
    await expect(page.getByRole('status').filter({ hasText: message })).toBeVisible()
  } finally {
    await open(page, '/admin/settings')
    await page.getByRole('checkbox', { name: 'Hiện thông báo' }).uncheck()
    await page.getByRole('button', { name: 'Lưu cấu hình' }).click()
    await expect(page.getByText('Đã lưu cấu hình')).toBeVisible()
  }
  await open(page, '/dashboard')
  await expect(page.getByText(message)).toHaveCount(0)

  // Mỗi lần đổi đều có trong nhật ký
  await open(page, '/admin/audit?type=setting')
  await expect(page.getByText('Đổi cấu hình').first()).toBeVisible()
})

test('edit a word difficulty by hand', async ({ page }) => {
  await login(page, ADMIN)
  // Bảo đảm từ có trong bảng (lần chạy trước có thể làm mất điểm nếu Gemini quá thời gian chờ)
  const seeded = await page.request.put('/api/v1/admin/words', {
    data: { word: 'abandon', score: 5, cefrLevel: 'B1' },
    headers: { Origin: new URL(page.url()).origin },
  })
  expect(seeded.ok()).toBe(true)
  await open(page, '/admin/words?q=abandon')
  const row = page.getByRole('row', { name: /abandon/ }).first()
  await row.getByRole('button', { name: /Sửa độ khó/ }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('combobox', { name: 'Độ khó (1–10)' }).click()
  await page.getByRole('option', { name: /^7/ }).click()
  await dialog.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.getByText('Đã lưu độ khó của “abandon”')).toBeVisible()
  await expect(page.getByRole('row', { name: /abandon/ }).first()).toContainText('Sửa tay')
  await expect(page.getByRole('row', { name: /abandon/ }).first()).toContainText('Khó 7')
  await page.screenshot({ path: 'test-results/screens/admin-words.png', fullPage: true })

  // AI chấm lại (Gemini thật, cần LLM_API_KEY): trả từ về điểm do AI chấm. Gemini đôi khi chậm
  // quá thời gian chờ (30 giây) — khi đó app báo "chưa chấm được"; cả hai đều là hành vi đúng.
  await page
    .getByRole('row', { name: /abandon/ })
    .first()
    .getByRole('button', { name: /AI chấm lại/ })
    .click()
  await expect(page.getByText(/AI đã chấm lại “abandon”|AI chưa chấm được “abandon”/)).toBeVisible({
    timeout: 45_000,
  })
})

test('system pages render', async ({ page }) => {
  await login(page, ADMIN)
  await open(page, '/admin/system')
  await expect(page.getByText('Cơ sở dữ liệu')).toBeVisible()
  await expect(page.getByText('Biến cấu hình bắt buộc')).toBeVisible()
  await page.screenshot({ path: 'test-results/screens/admin-system.png', fullPage: true })

  await open(page, '/admin/ai-logs')
  await expect(page.getByRole('cell', { name: 'Chấm độ khó' }).first()).toBeVisible()
  await page.screenshot({ path: 'test-results/screens/admin-ai-logs.png', fullPage: true })

  await open(page, '/admin/ai-cache')
  await expect(page.getByRole('heading', { name: 'Kết quả AI đã lưu' })).toBeVisible()
})
