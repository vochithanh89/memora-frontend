import { callApi } from './server-api'

// Cấu hình công khai do admin chỉnh (F18, `GET /v1/settings/public`): giá Premium, thời gian dùng
// thử, giới hạn, banner thông báo. Chỉ gọi từ server (frontmatter .astro); cache trong isolate một
// phút để không gọi API ở mọi trang. API lỗi thì dùng giá trị mặc định (khớp mặc định của API).

export type Announcement = { active: boolean; message: string; tone: 'info' | 'warning' }

export type PublicSettings = {
  premiumPriceVnd: number
  premiumDays: number
  trialMinutes: number
  freeDeckLimit: number
  aiDailyLimit: number
  aiEnabled: boolean
  /** null: không có thông báo */
  announcement: Announcement | null
}

export const DEFAULT_PUBLIC_SETTINGS: PublicSettings = {
  premiumPriceVnd: 99_000,
  premiumDays: 30,
  trialMinutes: 10,
  freeDeckLimit: 3,
  aiDailyLimit: 50,
  aiEnabled: true,
  announcement: null,
}

const CACHE_MS = 60_000
let cache: { value: PublicSettings; at: number } | null = null

export async function getPublicSettings(): Promise<PublicSettings> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.value
  try {
    const res = await callApi('/v1/settings/public')
    if (!res.ok) throw new Error(`settings: ${res.status}`)
    cache = { value: (await res.json()) as PublicSettings, at: Date.now() }
    return cache.value
  } catch (err) {
    console.error('Cannot load public settings', err)
    return cache?.value ?? DEFAULT_PUBLIC_SETTINGS
  }
}

/** Xóa cache sau khi admin lưu cấu hình (trang tiếp theo thấy giá trị mới ngay) */
export function clearPublicSettingsCache() {
  cache = null
}
