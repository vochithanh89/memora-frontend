import { expect, test } from '@playwright/test'
import { hydrated, login, open } from './helpers'

test('navigates between app pages without a full page reload', async ({ page }) => {
  await login(page)

  // Đánh dấu trên `window`: reload thật sẽ làm mất dấu này
  await page.evaluate(() => ((window as unknown as { marker: string }).marker = 'same-document'))

  const nav = page.getByRole('navigation').first()
  for (const [label, url] of [
    ['Bộ từ vựng', /\/decks$/],
    ['Hồ sơ', /\/profile$/],
    ['Tổng quan', /\/dashboard$/],
  ] as const) {
    await nav.getByRole('link', { name: label }).click()
    await expect(page).toHaveURL(url)
    await hydrated(page)
  }

  expect(await page.evaluate(() => (window as unknown as { marker?: string }).marker)).toBe(
    'same-document',
  )
  // Menu đánh dấu đúng trang hiện tại sau khi chuyển trang phía client
  await expect(nav.getByRole('link', { name: 'Tổng quan' })).toHaveAttribute('aria-current', 'page')
})

test('shows a progress bar while a slow page is loading', async ({ page }) => {
  await login(page)
  // Làm chậm trang đích để thấy trạng thái đang tải
  await page.route('**/profile', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500))
    await route.continue()
  })

  const bar = page.locator('#nav-progress > div')
  await page.getByRole('navigation').first().getByRole('link', { name: 'Hồ sơ' }).click()
  await expect(bar).toHaveCSS('opacity', '1')
  await expect(page.locator('html')).toHaveClass(/is-navigating/)

  await expect(page).toHaveURL(/\/profile$/)
  await expect(bar).toHaveCSS('opacity', '0')
  await expect(page.locator('html')).not.toHaveClass(/is-navigating/)
})

test('keyboard shortcuts of the study page stop working after leaving it', async ({ page }) => {
  await login(page)

  const reviewRequests: string[] = []
  page.on('request', (req) => {
    if (req.method() === 'POST' && req.url().includes('/api/v1/reviews'))
      reviewRequests.push(req.url())
  })

  // Bộ từ mẫu của tài khoản demo
  await open(page, '/decks?q=IELTS')
  await page.getByRole('link', { name: /IELTS Core Vocabulary/ }).click()
  // ClientRouter đổi URL bất đồng bộ sau khi tải xong trang mới
  await expect(page).toHaveURL(/\/decks\/[0-9a-f-]{36}$/)
  await hydrated(page)
  const deckUrl = page.url()
  await open(page, `${deckUrl}/study?mode=all`)
  await expect(page.getByRole('button', { name: /Bấm để xem nghĩa/ })).toBeVisible()

  // Rời màn học bằng ClientRouter, rồi bấm các phím tắt của màn học
  await page.getByRole('navigation').first().getByRole('link', { name: 'Bộ từ vựng' }).click()
  await expect(page).toHaveURL(/\/decks$/)
  await hydrated(page)
  await page.keyboard.press('Space')
  await page.keyboard.press('2')
  await page.waitForTimeout(500)

  expect(reviewRequests).toEqual([])
})

test('after logging out, going back does not show the private page again', async ({ page }) => {
  await login(page)
  await page.getByRole('navigation').first().getByRole('link', { name: 'Bộ từ vựng' }).click()
  await expect(page).toHaveURL(/\/decks$/)
  await hydrated(page)

  await page.getByRole('button', { name: 'Đăng xuất' }).first().click()
  await expect(page).toHaveURL(/\/login$/)

  await page.goBack()
  await expect(page).toHaveURL(/\/login\?next=/)
  await expect(page.getByRole('heading', { name: /Chào mừng trở lại/ })).toBeVisible()
})
