import { expect, test } from '@playwright/test'
import { hydrated, login, open } from './helpers'

test('take a multiple-choice quiz and see the deck progress change', async ({ page }) => {
  await login(page)

  // Bộ từ riêng cho test: sao chép một bộ 25 từ từ thư viện
  await open(page, '/library?level=A1')
  await page
    .locator('article', { hasText: 'Động vật & thiên nhiên' })
    .getByRole('button', { name: 'Thêm' })
    .click()
  await expect(page).toHaveURL(/\/decks\/[0-9a-f-]{36}$/)
  await hydrated(page)
  const deckUrl = page.url()
  await expect(page.getByRole('button', { name: /Chưa học\s*25/ })).toBeVisible()

  // Vào trắc nghiệm, chọn 10 câu, từ → nghĩa
  await page.getByRole('link', { name: 'Kiểm tra' }).click()
  await expect(page).toHaveURL(/\/quiz$/)
  await hydrated(page)
  await page.getByRole('button', { name: '10 câu' }).click()
  await page.getByRole('button', { name: /Từ → Nghĩa/ }).click()
  await page.getByRole('button', { name: 'Bắt đầu' }).click()

  // Câu đầu: bấm chọn bằng chuột, xem đúng / sai
  await expect(page.getByText('1/10')).toBeVisible()
  await expect(page.getByRole('button', { name: /^Đáp án \d/ })).toHaveCount(4)
  await page.getByRole('button', { name: /^Đáp án 1/ }).click()
  await expect(page.getByText(/Chính xác!|Chưa đúng/)).toBeVisible()
  await page.screenshot({ path: 'test-results/screens/quiz-question.png' })
  await page.getByRole('button', { name: /Câu tiếp/ }).click()

  // Các câu còn lại: phím 2 để chọn, Enter để sang câu tiếp
  for (let i = 2; i <= 10; i++) {
    await expect(page.getByText(`${i}/10`)).toBeVisible()
    await page.keyboard.press('2')
    await expect(page.getByText(/Chính xác!|Chưa đúng/)).toBeVisible()
    await expect(page.getByRole('button', { name: /Câu tiếp|Xem kết quả/ })).toBeEnabled()
    await page.keyboard.press('Enter')
  }

  await expect(page.getByRole('heading', { name: /\d+\/10 câu đúng/ })).toBeVisible()
  await page.screenshot({ path: 'test-results/screens/quiz-result.png', fullPage: true })

  // Kết quả được ghi như lượt ôn: 10 từ không còn "chưa học"
  await open(page, deckUrl)
  await expect(page.getByRole('button', { name: /Chưa học\s*15/ })).toBeVisible()

  // Dọn dẹp
  await page.getByRole('button', { name: 'Xóa', exact: true }).click()
  await page.getByRole('button', { name: 'Xóa bộ từ' }).click()
  await expect(page).toHaveURL(/\/decks$/)
})
