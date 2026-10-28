import type { AiTask, PaymentDisplayStatus, UserPlan } from './admin-types'

// Nhãn và định dạng dùng chung cho các trang quản trị (F18).

export const PLAN_META: Record<UserPlan, { label: string; badge: string }> = {
  premium: { label: 'Premium', badge: 'bg-highlight/20 text-warning' },
  trial: { label: 'Dùng thử', badge: 'bg-primary/10 text-primary' },
  free: { label: 'Miễn phí', badge: 'bg-muted text-muted-foreground' },
}

export const PAYMENT_STATUS_META: Record<PaymentDisplayStatus, { label: string; badge: string }> = {
  paid: { label: 'Thành công', badge: 'bg-success/15 text-success' },
  failed: { label: 'Thất bại', badge: 'bg-destructive/10 text-destructive' },
  pending: { label: 'Đang chờ', badge: 'bg-primary/10 text-primary' },
  expired: { label: 'Hết hạn', badge: 'bg-muted text-muted-foreground' },
}

/** Mô tả thao tác trong nhật ký quản trị */
export const AUDIT_ACTIONS: Record<string, string> = {
  'user.premium.grant': 'Cấp Premium',
  'user.premium.revoke': 'Thu hồi Premium',
  'user.trial.grant': 'Đặt thời gian dùng thử',
  'user.lock': 'Khóa tài khoản',
  'user.unlock': 'Mở khóa tài khoản',
  'user.logout_all': 'Đăng xuất mọi thiết bị',
  'user.verify_email': 'Xác thực email',
  'user.role': 'Đổi vai trò',
  'user.delete': 'Xóa tài khoản',
  'library.create': 'Tạo bộ từ thư viện',
  'library.update': 'Sửa bộ từ thư viện',
  'library.delete': 'Xóa bộ từ thư viện',
  'library.card.add': 'Thêm từ vào thư viện',
  'library.card.update': 'Sửa từ trong thư viện',
  'library.card.delete': 'Xóa từ khỏi thư viện',
  'word.update': 'Sửa độ khó từ',
  'word.rescore': 'AI chấm lại độ khó',
  'ai_cache.delete': 'Xóa kết quả AI',
  'setting.update': 'Đổi cấu hình',
}

export const formatNumber = (n: number) => n.toLocaleString('vi-VN')

export const formatPercent = (v: number | null) => (v === null ? '—' : `${Math.round(v * 100)}%`)

export function formatDateTime(iso: string, timeZone: string) {
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  }).format(new Date(iso))
}

/** "3 ngày trước", "vừa xong"… */
export function formatRelative(iso: string, now = Date.now()) {
  const seconds = Math.round((now - new Date(iso).getTime()) / 1000)
  const rtf = new Intl.RelativeTimeFormat('vi', { numeric: 'auto' })
  if (seconds < 60) return 'vừa xong'
  if (seconds < 3600) return rtf.format(-Math.floor(seconds / 60), 'minute')
  if (seconds < 86_400) return rtf.format(-Math.floor(seconds / 3600), 'hour')
  if (seconds < 30 * 86_400) return rtf.format(-Math.floor(seconds / 86_400), 'day')
  if (seconds < 365 * 86_400) return rtf.format(-Math.floor(seconds / (30 * 86_400)), 'month')
  return rtf.format(-Math.floor(seconds / (365 * 86_400)), 'year')
}

/** Link giữ nguyên query hiện tại, chỉ đổi các tham số truyền vào (rỗng = xóa) */
export function hrefWith(url: URL, changes: Record<string, string | number | null | undefined>) {
  const next = new URLSearchParams(url.search)
  for (const [key, value] of Object.entries(changes)) {
    if (value === null || value === undefined || value === '') next.delete(key)
    else next.set(key, String(value))
  }
  if (next.get('page') === '1') next.delete('page')
  const qs = next.toString()
  return qs ? `${url.pathname}?${qs}` : url.pathname
}

/** Tên tác vụ AI (`ai_task`) */
export const AI_TASK_LABELS: Record<AiTask, string> = {
  autofill: 'Điền thẻ',
  text_to_deck: 'Tạo bộ từ văn bản',
  difficulty: 'Chấm độ khó',
}
