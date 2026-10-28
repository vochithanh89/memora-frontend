import { expect, test } from '@playwright/test'
import { hydrated, login, open } from './helpers'

// Tài khoản demo đã làm khảo sát (db:seed), nên ở đây kiểm tra luồng làm lại từ trang Hồ sơ.
// Chọn đúng các câu trả lời như seed để không làm đổi dữ liệu demo.
test('redo the onboarding survey from the profile page', async ({ page }) => {
  await login(page)
  await open(page, '/profile')
  await page.getByRole('link', { name: 'Làm lại khảo sát' }).click()
  await expect(page).toHaveURL(/\/onboarding\?next=\/profile$/)
  await hydrated(page)

  const next = page.getByRole('button', { name: 'Tiếp tục' })

  // 1. Nhóm tuổi (F15)
  await expect(page.getByRole('heading', { name: /nhóm tuổi nào/ })).toBeVisible()
  await page.getByRole('radio', { name: /Người lớn/ }).check()
  await next.click()

  // 2. Trình độ hiện tại
  await expect(page.getByRole('heading', { name: /Trình độ tiếng Anh hiện tại/ })).toBeVisible()
  await page.getByRole('radio', { name: /Trung cấp/ }).check()
  await page.screenshot({ path: 'test-results/screens/onboarding-level.png', fullPage: true })
  await next.click()

  // 3. Mục đích + trình độ muốn đạt
  await page.getByRole('checkbox', { name: /Thi chứng chỉ/ }).check()
  await page.getByRole('checkbox', { name: 'Công việc', exact: true }).check()
  await page.getByRole('radio', { name: /^B2/ }).check()
  // Trình độ muốn đạt không có mức thấp hơn trình độ hiện tại
  await expect(page.getByRole('radio', { name: /^A2/ })).toHaveCount(0)
  await page.screenshot({ path: 'test-results/screens/onboarding-goals.png', fullPage: true })
  await next.click()

  // 4. Chủ đề quan tâm: phải chọn ít nhất một
  for (const name of ['Công việc & kinh doanh', 'Du lịch', 'Khoa học & công nghệ']) {
    await page.getByRole('checkbox', { name }).check()
  }
  await page.screenshot({ path: 'test-results/screens/onboarding-interests.png', fullPage: true })
  await next.click()

  // 5. Thời gian mỗi ngày
  await page.getByRole('radio', { name: /Chăm chỉ/ }).check()
  await page.getByRole('button', { name: 'Hoàn tất' }).click()

  // Gợi ý bộ từ phù hợp
  await expect(page.getByRole('heading', { name: 'Xong rồi, Demo User!' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Thêm & học' }).first()).toBeVisible()
  await page.screenshot({ path: 'test-results/screens/onboarding-done.png', fullPage: true })

  await page.getByRole('button', { name: 'Tiếp tục' }).click()
  await expect(page).toHaveURL(/\/profile$/)
  await hydrated(page)
  await expect(page.getByText('Khoa học & công nghệ')).toBeVisible()
  await expect(page.getByText('20 phút')).toBeVisible()
  await expect(page.getByText(/Người lớn/)).toBeVisible()
})
