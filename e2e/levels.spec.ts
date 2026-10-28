import { expect, test } from '@playwright/test'
import { hydrated, login, open } from './helpers'

// F14 (kiểm tra trình độ), F15 (lọc theo lứa tuổi), F16 (trang Premium), F17 (độ khó của từ).
// Tài khoản demo có Premium 1 năm (db:seed) nên không có banner dùng thử.

test('placement test stops early and shows the result', async ({ page }) => {
  await login(page)
  await open(page, '/profile')
  await page.getByRole('link', { name: 'Kiểm tra trình độ' }).click()
  await expect(page).toHaveURL(/\/placement-test\?next=\/profile$/)
  await hydrated(page)

  await page.getByRole('button', { name: 'Bắt đầu' }).click()
  await expect(page.getByText('Nghĩa của từ này là gì?')).toBeVisible()
  await expect(page.getByRole('group', { name: 'Đáp án' }).getByRole('button')).toHaveCount(4)
  await page.screenshot({ path: 'test-results/screens/placement-question.png', fullPage: true })

  // "Tôi không biết" 3 câu A1 → không thể đạt A1 (cần 3/5) → dừng, kết quả A1
  for (let i = 0; i < 3; i++) {
    await page.getByRole('button', { name: /Tôi không biết/ }).click()
  }
  await expect(page.getByText('Trình độ từ vựng của bạn')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Mới bắt đầu' })).toBeVisible()
  await expect(page.getByRole('list', { name: 'Kết quả theo cấp' })).toContainText('0/3')
  await page.screenshot({ path: 'test-results/screens/placement-result.png', fullPage: true })
  // Không lưu, để giữ nguyên trình độ của tài khoản demo
  await expect(page.getByRole('button', { name: 'Lưu vào hồ sơ' })).toBeVisible()
})

test('onboarding offers the placement test inline', async ({ page }) => {
  await login(page)
  await open(page, '/onboarding?next=/profile')
  await page.getByRole('radio', { name: /Người lớn/ }).check()
  await page.getByRole('button', { name: 'Tiếp tục' }).click()
  await page.getByRole('button', { name: /Làm bài kiểm tra trình độ/ }).click()
  await expect(page.getByRole('heading', { name: 'Kiểm tra trình độ từ vựng' })).toBeVisible()
  // Quay lại tự chọn: vẫn ở bước trình độ
  await page.getByRole('button', { name: 'Tự chọn trình độ' }).click()
  await expect(page.getByRole('heading', { name: /Trình độ tiếng Anh hiện tại/ })).toBeVisible()
})

test('library filters by age group', async ({ page }) => {
  await login(page)
  await open(page, '/library')
  const ageFilter = page.getByRole('navigation', { name: 'Lọc theo lứa tuổi' })
  await ageFilter.getByRole('link', { name: 'Trẻ em' }).click()
  await expect(page).toHaveURL(/\/library\?age=kids$/)
  await hydrated(page)
  // Bộ từ cho người đi làm không có trong nhóm trẻ em
  await expect(page.locator('article').first()).toBeVisible()
  await expect(page.getByText(/^C1 ·/)).toHaveCount(0)

  // Giữ bộ lọc lứa tuổi khi đổi trình độ
  await page
    .getByRole('navigation', { name: 'Lọc theo trình độ' })
    .getByRole('link', { name: 'A1' })
    .click()
  await expect(page).toHaveURL(/\/library\?level=A1&age=kids$/)
  await hydrated(page)
  await expect(page.locator('article').first()).toBeVisible()
  await page.screenshot({ path: 'test-results/screens/library-kids.png', fullPage: true })
})

test('deck words show AI difficulty and can be sorted by it', async ({ page }) => {
  await login(page)
  await open(page, '/decks')
  await page.getByRole('link', { name: 'IELTS Core Vocabulary' }).first().click()
  await expect(page).toHaveURL(/\/decks\/[0-9a-f-]{36}$/)
  await hydrated(page)

  const table = page.getByRole('table')
  // Mọi từ của demo đã được AI chấm (db:score-difficulty)
  await expect(table.getByText(/^(Dễ|Vừa|Khó) \d+$/).first()).toBeVisible()

  await page.getByRole('combobox', { name: 'Sắp xếp' }).click()
  await page.getByRole('option', { name: 'Khó → dễ' }).click()
  // Radix ẩn (aria-hidden) phần còn lại của trang tới khi menu đóng hẳn
  await expect(page.getByRole('listbox')).toBeHidden()
  await expect(page.getByRole('combobox', { name: 'Sắp xếp' })).toHaveText('Khó → dễ')
  const scores = await table
    .getByText(/^(Dễ|Vừa|Khó) \d+$/)
    .allTextContents()
    .then((list) => list.map((t) => Number(t.split(' ')[1])))
  expect(scores.length).toBeGreaterThan(1)
  expect(scores).toEqual([...scores].sort((a, b) => b - a))
  await page.screenshot({ path: 'test-results/screens/deck-difficulty.png', fullPage: true })
})

test('pricing page shows the current plan', async ({ page }) => {
  await login(page)
  await open(page, '/pricing')
  await expect(page.getByText(/Bạn đang dùng Premium đến hết ngày/)).toBeVisible()
  await expect(page.getByRole('button', { name: /Gia hạn thêm 30 ngày/ })).toBeVisible()
  await page.screenshot({ path: 'test-results/screens/pricing.png', fullPage: true })

  // Link quay về với chữ ký sai / không có đơn
  await open(page, '/billing/return?vnp_TxnRef=MEMFAKE&vnp_SecureHash=abc')
  await expect(page.getByRole('heading', { name: 'Không tìm thấy giao dịch' })).toBeVisible()
})
