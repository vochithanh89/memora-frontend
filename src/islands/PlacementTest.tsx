import { navigate } from 'astro:transitions/client'
import { cn } from 'cn'
import { ArrowRight, Gauge, HelpCircle, RotateCcw } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Kbd } from '@/components/ui/kbd'
import { Progress } from '@/components/ui/progress'
import { Spinner } from '@/components/ui/spinner'
import { api } from '@/lib/api'
import { notifyError } from '@/lib/errors'
import { LEVEL_BADGE, LEVEL_NAMES } from '@/lib/levels'
import { LEVEL_CAN_DO } from '@/lib/onboarding'
import type { Level, PlacementResult, PlacementTest as Test } from '@/lib/types'

type Props = {
  /** Nhúng trong khảo sát ban đầu: trả trình độ về khảo sát thay vì lưu vào hồ sơ */
  onDone?: (level: Level) => void
  onCancel?: () => void
  /** Trang riêng: lưu xong thì về đây */
  next?: string
}

type Answer = { id: string; answer: string | null }

/**
 * Bài kiểm tra trình độ (F14): mỗi cấp A1→C2 vài câu "chọn nghĩa đúng", server chấm. Không báo
 * đúng / sai từng câu. Cấp đang làm chắc chắn không đạt thì dừng luôn: cấp cao hơn không còn
 * ảnh hưởng tới kết quả (trình độ = cấp cao nhất mà mọi cấp từ A1 đều đạt).
 */
export default function PlacementTest({ onDone, onCancel, next = '/profile' }: Props) {
  const [test, setTest] = useState<Test | null>(null)
  const [loading, setLoading] = useState(false)
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<Answer[]>([])
  const [result, setResult] = useState<PlacementResult | null>(null)
  const [saving, setSaving] = useState(false)

  const start = async () => {
    setLoading(true)
    try {
      setTest(await api<Test>('/v1/placement-test'))
      setIndex(0)
      setAnswers([])
      setResult(null)
    } catch (err) {
      notifyError(err)
    } finally {
      setLoading(false)
    }
  }

  const submit = useCallback(async (list: Answer[]) => {
    setLoading(true)
    try {
      setResult(
        await api<PlacementResult>('/v1/placement-test', {
          method: 'POST',
          body: { answers: list },
        }),
      )
    } catch (err) {
      notifyError(err)
    } finally {
      setLoading(false)
    }
  }, [])

  const question = test?.questions[index]

  const choose = useCallback(
    (answer: string | null) => {
      if (!test || !question || loading) return
      const list = [...answers, { id: question.id, answer }]
      setAnswers(list)

      // Số câu chưa đúng của cấp này (server mới biết đáp án, nên "chưa đúng" ở đây chỉ tính
      // các câu "Tôi không biết"). Hết câu của cấp mà vẫn có thể đạt thì làm tiếp.
      const sameLevel = test.questions.filter((q) => q.level === question.level)
      const skipped = list.filter(
        (a) => a.answer === null && sameLevel.some((q) => q.id === a.id),
      ).length
      const failed = sameLevel.length - skipped < Math.min(test.passMark, sameLevel.length)
      if (failed || index === test.questions.length - 1) void submit(list)
      else setIndex(index + 1)
    },
    [test, question, loading, answers, index, submit],
  )

  // Phím 1–4 chọn đáp án, 0 = "Tôi không biết"
  useEffect(() => {
    if (!question || result) return
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, [role=dialog]')) {
        return
      }
      const n = Number(e.key)
      if (e.key === '0') choose(null)
      else if (n >= 1 && n <= question.options.length) choose(question.options[n - 1]!)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [question, result, choose])

  const saveLevel = async (level: Level) => {
    if (onDone) return onDone(level)
    setSaving(true)
    try {
      await api('/v1/me', { method: 'PATCH', body: { level } })
      toast.success(`Đã cập nhật trình độ: ${level}`)
      await navigate(next)
    } catch (err) {
      notifyError(err)
      setSaving(false)
    }
  }

  // --- Giới thiệu ---
  if (!test) {
    return (
      <div className="mx-auto grid max-w-xl gap-6 rounded-2xl border bg-card p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">
            <Gauge className="size-5" />
          </span>
          <div>
            <h2 className="text-lg font-semibold">Kiểm tra trình độ từ vựng</h2>
            <p className="text-sm text-muted-foreground">Khoảng 3–5 phút, tối đa 30 câu</p>
          </div>
        </div>
        <ul className="grid gap-2 text-sm text-muted-foreground">
          <li>• Mỗi câu là một từ tiếng Anh, chọn nghĩa tiếng Việt đúng.</li>
          <li>• Câu hỏi khó dần từ A1 đến C2. Bài dừng sớm khi đã đủ để xác định trình độ.</li>
          <li>
            • Không biết thì chọn{' '}
            <span className="font-medium text-foreground">Tôi không biết</span> thay vì đoán, kết
            quả sẽ chính xác hơn.
          </li>
        </ul>
        <div className="grid gap-2 sm:flex">
          {onCancel && (
            <Button variant="outline" onClick={onCancel}>
              Tự chọn trình độ
            </Button>
          )}
          <Button size="lg" onClick={start} disabled={loading} className="sm:flex-1">
            {loading ? <Spinner /> : <ArrowRight />} Bắt đầu
          </Button>
        </div>
      </div>
    )
  }

  // --- Kết quả ---
  if (result) {
    return (
      <div className="mx-auto grid max-w-xl gap-6 rounded-2xl border bg-card p-6 sm:p-8">
        <div className="text-center">
          <p className="text-sm text-muted-foreground">Trình độ từ vựng của bạn</p>
          <div
            className={cn(
              'mx-auto my-3 grid size-20 place-items-center rounded-2xl text-3xl font-bold',
              LEVEL_BADGE[result.level],
            )}
          >
            {result.level}
          </div>
          <h2 className="text-2xl font-bold tracking-tight">{LEVEL_NAMES[result.level]}</h2>
          <p className="mt-1 text-muted-foreground">{LEVEL_CAN_DO[result.level]}</p>
        </div>

        <ul className="grid gap-2" aria-label="Kết quả theo cấp">
          {result.byLevel
            .filter((l) => l.total > 0)
            .map((l) => (
              <li key={l.level} className="flex items-center gap-3 text-sm">
                <span className="w-7 font-semibold">{l.level}</span>
                <Progress value={(l.correct / l.total) * 100} className="flex-1" />
                <span className="w-10 text-right text-muted-foreground tabular-nums">
                  {l.correct}/{l.total}
                </span>
              </li>
            ))}
        </ul>

        <div className="grid gap-2">
          <Button onClick={() => saveLevel(result.level)} disabled={saving}>
            {saving && <Spinner />}
            {onDone ? `Dùng trình độ ${result.level}` : 'Lưu vào hồ sơ'}
          </Button>
          <Button variant="ghost" onClick={start} disabled={loading}>
            <RotateCcw /> Làm lại
          </Button>
        </div>
      </div>
    )
  }

  if (!question) return null

  // --- Làm bài ---
  return (
    <div className="mx-auto grid max-w-2xl gap-6">
      <div className="flex items-center gap-3">
        <Progress value={(index / test.questions.length) * 100} className="flex-1" />
        <span className="text-sm text-muted-foreground tabular-nums">
          {index + 1}/{test.questions.length}
        </span>
      </div>

      <div className="rounded-2xl border bg-card p-6 text-center sm:p-10">
        <p className="mb-3 text-sm text-muted-foreground">Nghĩa của từ này là gì?</p>
        <h2 className="text-3xl font-bold tracking-tight wrap-break-word sm:text-4xl">
          {question.word}
        </h2>
        {question.ipa && (
          <p className="mt-2 font-mono text-sm text-muted-foreground">{question.ipa}</p>
        )}
      </div>

      <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label="Đáp án">
        {question.options.map((option, i) => (
          <button
            key={`${question.id}-${i}`}
            type="button"
            onClick={() => choose(option)}
            disabled={loading}
            aria-label={`Đáp án ${i + 1}: ${option}`}
            className="flex items-center gap-3 rounded-xl border bg-card px-4 py-3 text-left transition-colors outline-none hover:border-primary hover:bg-primary/5 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
          >
            <Kbd>{i + 1}</Kbd>
            <span className="flex-1 wrap-break-word">{option}</span>
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" onClick={() => choose(null)} disabled={loading}>
          <HelpCircle /> Tôi không biết
          <Kbd className="ml-1 hidden pointer-fine:inline-flex">0</Kbd>
        </Button>
        {loading && <Spinner className="text-muted-foreground" />}
      </div>
    </div>
  )
}
