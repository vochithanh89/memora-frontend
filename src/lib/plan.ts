import type { User } from './types'

// Gói Premium (F16). Giá và giới hạn thật lấy từ `GET /v1/billing/plan`; hằng số ở đây chỉ để
// hiển thị ở chỗ không gọi API (banner, trang khóa tính năng).

export const PREMIUM_PRICE_LABEL = '99.000đ/tháng'
/** Số bộ từ tối đa của gói miễn phí (khớp `FREE_DECK_LIMIT` của API) */
export const FREE_DECK_LIMIT = 3
/** Thời gian dùng thử Premium của tài khoản mới, tính theo thời gian sử dụng */
export const TRIAL_MINUTES = 10

/** Tính năng chỉ có ở Premium (thứ tự hiển thị trên trang Nâng cấp) */
export const PREMIUM_FEATURES = [
  { title: 'AI soạn từ vựng', hint: 'Tự điền nghĩa, phiên âm, ví dụ; tạo bộ từ từ một đoạn văn' },
  { title: 'Trắc nghiệm', hint: 'Kiểm tra 4 đáp án, kết quả cập nhật vào lịch ôn' },
  { title: 'Thư viện bộ từ mẫu', hint: 'Thêm các bộ từ A1–C2 có sẵn để học ngay' },
  { title: 'Biểu đồ tiến độ', hint: 'Lượt ôn theo ngày và đường cong quên' },
  { title: 'Không giới hạn bộ từ', hint: 'Gói miễn phí tạo tối đa 3 bộ' },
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
