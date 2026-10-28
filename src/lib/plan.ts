import type { PublicSettings } from './settings'
import type { User } from './types'

// Gói Premium (F16). Giá, số ngày, thời gian dùng thử, giới hạn bộ từ là cấu hình do admin chỉnh
// (F18): lấy bằng `getPublicSettings()` (src/lib/settings.ts), không viết cứng.

/** "99.000đ / 30 ngày" */
export const priceLabel = (s: Pick<PublicSettings, 'premiumPriceVnd' | 'premiumDays'>) =>
  `${formatVnd(s.premiumPriceVnd)} / ${s.premiumDays} ngày`

/** Tính năng chỉ có ở Premium (thứ tự hiển thị trên trang Nâng cấp) */
export const PREMIUM_FEATURES = [
  { title: 'AI soạn từ vựng', hint: 'Tự điền nghĩa, phiên âm, ví dụ; tạo bộ từ từ một đoạn văn' },
  { title: 'Trắc nghiệm', hint: 'Kiểm tra 4 đáp án, kết quả cập nhật vào lịch ôn' },
  { title: 'Thư viện bộ từ mẫu', hint: 'Thêm các bộ từ A1–C2 có sẵn để học ngay' },
  { title: 'Biểu đồ tiến độ', hint: 'Lượt ôn theo ngày và đường cong quên' },
  { title: 'Không giới hạn bộ từ', hint: 'Gói miễn phí giới hạn số bộ từ tự tạo' },
] as const

export const formatVnd = (amount: number) => `${amount.toLocaleString('vi-VN')}đ`

/** `mm:ss` */
export function formatCountdown(seconds: number) {
  const s = Math.max(0, Math.floor(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export function formatDate(iso: string, timeZone: string) {
  return new Intl.DateTimeFormat('vi-VN', {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
    timeZone,
  }).format(new Date(iso))
}

export type PlanState = 'premium' | 'trial' | 'free'

export const planState = (user: Pick<User, 'isPremium' | 'trialSecondsLeft'>): PlanState =>
  user.isPremium ? 'premium' : user.trialSecondsLeft > 0 ? 'trial' : 'free'
