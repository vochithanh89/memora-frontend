import { cn } from 'cn'

/**
 * Khả năng nhớ ước tính (F9) dạng thanh đo: phần đầy mang mức độ (xanh → cam → đỏ), phần nền là
 * bậc nhạt của cùng màu; con số luôn đi kèm nên không phụ thuộc vào màu.
 * `null` = thẻ chưa học.
 */
export function RecallMeter({ value, className }: { value: number | null; className?: string }) {
  if (value === null) return <span className="text-xs text-muted-foreground">—</span>
  const percent = Math.round(value * 100)
  const tone =
    value >= 0.7
      ? { track: 'bg-primary/15', fill: 'bg-primary', label: 'còn nhớ tốt' }
      : value >= 0.4
        ? { track: 'bg-warning/15', fill: 'bg-warning', label: 'sắp quên' }
        : { track: 'bg-destructive/15', fill: 'bg-destructive', label: 'có thể đã quên' }
  return (
    <span
      className={cn('inline-flex items-center gap-2', className)}
      title={`Khả năng nhớ ước tính: ${percent}% (${tone.label})`}
    >
      <span
        role="meter"
        aria-label="Khả năng nhớ"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className={cn('h-1.5 w-12 overflow-hidden rounded-full', tone.track)}
      >
        <span
          className={cn('block h-full rounded-full', tone.fill)}
          style={{ width: `${percent}%` }}
        />
      </span>
      <span className="text-xs text-muted-foreground tabular-nums">{percent}%</span>
    </span>
  )
}
