import { navigate } from 'astro:transitions/client'
import { toast } from 'sonner'
import { ApiError } from './api'

// API trả message tiếng Anh; giao diện hiển thị theo `code`.
const MESSAGES: Record<string, string> = {
  network_error: 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.',
  validation_error: 'Thông tin chưa hợp lệ, vui lòng kiểm tra lại.',
  invalid_credentials: 'Email hoặc mật khẩu không đúng.',
  email_taken:
    'Email này đã được đăng ký. Nếu chưa xác thực, hãy đăng nhập để gửi lại email xác thực.',
  email_not_verified: 'Bạn cần xác thực email trước khi đăng nhập.',
  invalid_token: 'Liên kết không hợp lệ hoặc đã hết hạn.',
  rate_limited: 'Bạn thử quá nhiều lần. Vui lòng đợi một phút rồi thử lại.',
  invalid_current_password: 'Mật khẩu hiện tại không đúng.',
  unauthorized: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  invalid_refresh_token: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  not_found: 'Không tìm thấy dữ liệu. Có thể nó đã bị xóa.',
  card_duplicate: 'Từ này đã có trong bộ từ.',
  import_empty: 'File không có dòng dữ liệu nào.',
  import_too_large: 'File quá lớn: mỗi lần chỉ nhập tối đa 2.000 dòng.',
  quiz_not_enough_cards: 'Cần ít nhất 2 từ trong bộ để làm trắc nghiệm.',
  ai_unavailable: 'Tính năng AI hiện chưa được bật.',
  ai_quota_exceeded: 'Bạn đã dùng hết lượt AI hôm nay. Quay lại vào ngày mai nhé.',
  ai_failed: 'AI chưa trả lời được lúc này. Vui lòng thử lại sau ít phút.',
  premium_required: 'Tính năng này dành cho Memora Premium. Nâng cấp để tiếp tục sử dụng.',
  free_deck_limit: 'Gói miễn phí đã đạt giới hạn số bộ từ. Nâng cấp Premium để tạo thêm.',
  payment_unavailable: 'Thanh toán trực tuyến hiện chưa được bật.',
  account_locked: 'Tài khoản này đã bị khóa. Vui lòng liên hệ quản trị viên.',
  // Quản trị (F18)
  forbidden: 'Bạn không có quyền thực hiện thao tác này.',
  cannot_modify_self: 'Không thể thực hiện thao tác này trên chính tài khoản của bạn.',
  cannot_modify_owner: 'Không thể thực hiện thao tác này trên tài khoản quản trị mặc định.',
  confirmation_mismatch: 'Email xác nhận không khớp.',
  // Mã lỗi API gắn vào /login?error=… sau khi đăng nhập Google thất bại
  google_failed: 'Đăng nhập bằng Google không thành công. Vui lòng thử lại.',
  google_unavailable: 'Đăng nhập bằng Google hiện chưa được bật.',
  google_email_unverified: 'Email của tài khoản Google này chưa được Google xác thực.',
}

const FALLBACK = 'Đã có lỗi xảy ra, vui lòng thử lại.'

export const messageForCode = (code: string) => MESSAGES[code] ?? FALLBACK

export function errorMessage(error: unknown): string {
  return error instanceof ApiError ? messageForCode(error.code) : FALLBACK
}

/** Lỗi do chưa có Premium (F16): 402 từ API */
export const PREMIUM_ERROR_CODES = new Set(['premium_required', 'free_deck_limit'])

export const isPremiumError = (error: unknown) =>
  error instanceof ApiError && PREMIUM_ERROR_CODES.has(error.code)

/** Toast lỗi của API. Lỗi cần Premium có thêm nút mở trang nâng cấp. */
export function notifyError(error: unknown) {
  toast.error(
    errorMessage(error),
    isPremiumError(error)
      ? { action: { label: 'Xem gói Premium', onClick: () => void navigate('/pricing') } }
      : undefined,
  )
}
