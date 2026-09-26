import type { CardStatus } from './types'

/** Nhãn và màu thống nhất cho trạng thái học của từ (badge, thanh tiến độ, chú thích). */
export const STATUS_META: Record<CardStatus, { label: string; badge: string; bar: string }> = {
  new: {
    label: 'Chưa học',
    badge: 'bg-muted text-muted-foreground',
    bar: 'bg-muted-foreground/25',
  },
  learning: {
    label: 'Chưa nhớ',
    badge: 'bg-highlight/20 text-foreground',
    bar: 'bg-highlight',
  },
  mastered: {
    label: 'Đã nhớ',
    badge: 'bg-success/15 text-success',
    bar: 'bg-success',
  },
}
