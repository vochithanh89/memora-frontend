import { cn } from 'cn'
import { LEVEL_BADGE } from '@/lib/levels'
import type { Level } from '@/lib/types'

/** Nhóm độ khó do AI chấm (F17, thang 1–10) */
export function difficultyTone(score: number) {
  if (score <= 3) return { label: 'Dễ', className: 'bg-success/15 text-success' }
  if (score <= 6) return { label: 'Vừa', className: 'bg-primary/10 text-primary' }
  return { label: 'Khó', className: 'bg-warning/15 text-warning' }
}

/**
 * Trình độ CEFR và độ khó của từ (AI ước tính, F17). Từ vừa thêm có thể chưa được chấm (chấm
 * chạy nền sau khi lưu) thì không hiện gì.
 */
export function DifficultyBadge({
  difficulty,
  wordLevel,
  className,
}: {
  difficulty: number | null
  wordLevel: Level | null
  className?: string
}) {
  if (difficulty === null && wordLevel === null) return null
  const tone = difficulty !== null ? difficultyTone(difficulty) : null
  return (
    <span
      className={cn('inline-flex items-center gap-1', className)}
      title={`AI ước tính: ${[wordLevel && `trình độ ${wordLevel}`, difficulty !== null && `độ khó ${difficulty}/10`].filter(Boolean).join(', ')}`}
    >
      {wordLevel && (
        <span className={cn('rounded px-1.5 text-[0.6875rem] font-bold', LEVEL_BADGE[wordLevel])}>
          {wordLevel}
        </span>
      )}
      {tone && (
        <span className={cn('rounded px-1.5 text-[0.6875rem] font-medium', tone.className)}>
          {tone.label} {difficulty}
        </span>
      )}
    </span>
  )
}
