import type { Level } from './types'

/** Tên gọi tiếng Việt của các trình độ CEFR (hồ sơ, thư viện bộ từ). */
export const LEVEL_NAMES: Record<Level, string> = {
  A1: 'Mới bắt đầu',
  A2: 'Sơ cấp',
  B1: 'Trung cấp',
  B2: 'Trung cao cấp',
  C1: 'Cao cấp',
  C2: 'Thành thạo',
}

/** Màu nhãn trình độ: đậm dần từ A1 đến C2 (dùng token màu, không hard-code). */
export const LEVEL_BADGE: Record<Level, string> = {
  A1: 'bg-success/15 text-success',
  A2: 'bg-success/25 text-success',
  B1: 'bg-primary/10 text-primary',
  B2: 'bg-primary/20 text-primary',
  C1: 'bg-highlight/25 text-foreground',
  C2: 'bg-foreground text-background',
}
