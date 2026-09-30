import { expect, test } from '@playwright/test'
import { login, open } from './helpers'

test('choose a voice in the profile and it carries over to the study screen', async ({ page }) => {
  await login(page)
  await open(page, '/profile')

  // Thẻ dùng client:visible: cuộn tới thì mới hydrate và hiện danh sách giọng
  await page
    .locator('[data-slot="card"]', { hasText: 'Giọng và tốc độ phát âm từ vựng.' })
    .evaluate((card) => card.scrollIntoView({ block: 'center' }))
  const voice = page.getByLabel('Giọng đọc', { exact: true })
  // Lần đầu mở sau khi Vite biên dịch lại module, island client:visible có thể hydrate chậm
  await expect(voice).toBeVisible({ timeout: 15_000 })
  // Giọng có sẵn tùy máy: chọn giọng đầu tiên trong danh sách (sau "Tự động")
  await voice.click()
  const option = page.getByRole('option').nth(1)
  const voiceName = (await option.textContent())!.trim()
  await option.click()
  await expect(voice).toHaveText(voiceName)
  // Slider của shadcn (Radix): chỉnh bằng phím mũi tên, mỗi bước 0.05 → 0.9 + 4 bước = 1.1
  const rate = page.getByRole('slider')
  await rate.focus()
  for (let i = 0; i < 4; i++) await rate.press('ArrowRight')
  await expect(page.getByText('1.10×')).toBeVisible()
  await page.getByRole('button', { name: 'Nghe thử' }).click()
  await page.screenshot({ path: 'test-results/screens/voice-profile.png', fullPage: true })

  // Lọc giọng nữ không bỏ mất giọng đang chọn
  await page.getByRole('button', { name: 'Nữ', exact: true }).click()
  await expect(voice).toHaveText(voiceName)

  // Màn học: nút nhỏ mở cùng thiết lập (lưu theo thiết bị)
  await open(page, '/decks')
  await page
    .getByRole('link', { name: /Everyday English/ })
    .first()
    .click()
  await page.waitForURL(/\/decks\/[0-9a-f-]{36}$/)
  await open(page, `${page.url()}/study?mode=all`)
  await page.getByRole('button', { name: 'Chỉnh giọng đọc' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByLabel('Giọng đọc', { exact: true })).toHaveText(voiceName)
  await expect(dialog.getByText('1.10×')).toBeVisible()
  await page.screenshot({ path: 'test-results/screens/voice-study.png' })
})
