import { cn } from 'cn'
import {
  ArrowRight,
  Check,
  ClipboardCheck,
  GraduationCap,
  RotateCcw,
  Trophy,
  Volume2,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button, buttonVariants } from '@/components/ui/button'
import { Kbd } from '@/components/ui/kbd'
import { Progress } from '@/components/ui/progress'
import { Spinner } from '@/components/ui/spinner'
import { api } from '@/lib/api'
import { errorMessage } from '@/lib/errors'
import { speak } from '@/lib/tts'
import type { Quiz, QuizDirection, QuizQuestion } from '@/lib/types'

type Props = {
  deckId: string
  language: string
  cardCount: number
}

type Answer = { chosen: number; correct: boolean }

const COUNTS = [10, 20] as const
const DIRECTIONS: { value: QuizDirection; label: string; hint: string }[] = [
  { value: 'word_to_meaning', label: 'Từ → Nghĩa', hint: 'Thấy từ tiếng Anh, chọn nghĩa đúng' },
  { value: 'meaning_to_word', label: 'Nghĩa → Từ', hint: 'Thấy nghĩa, chọn từ tiếng Anh đúng' },
]

/** Xáo lại thứ tự đáp án khi làm lại các câu sai (không nhớ vị trí đáp án cũ). */
function reshuffle(q: QuizQuestion): QuizQuestion {
  const options = [...q.options].sort(() => Math.random() - 0.5)
  return { ...q, options, answerIndex: options.indexOf(q.options[q.answerIndex]!) }
}

/**
 * Trắc nghiệm 4 đáp án (F11). Mỗi câu trả lời gửi `POST /reviews` với `source: 'quiz'` nên
 * tiến độ và lịch ôn cập nhật như khi học flashcard. `responseMs` đo từ lúc hiện câu hỏi.
 */
export default function QuizSession({ deckId, language, cardCount }: Props) {
  const [count, setCount] = useState<number>(COUNTS[0])
  const [direction, setDirection] = useState<QuizDirection>('word_to_meaning')
  const [loading, setLoading] = useState(false)
  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null)
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<Map<string, Answer>>(new Map())
  const [sending, setSending] = useState(false)
  const [finished, setFinished] = useState(false)
  const shownAt = useRef(0)

  const question = questions?.[index]
  const answer = question ? answers.get(question.cardId) : undefined

  useEffect(() => {
    shownAt.current = performance.now()
  }, [index, questions])

  const start = async () => {
    setLoading(true)
    try {
      const quiz = await api<Quiz>(`/v1/decks/${deckId}/quiz?count=${count}&direction=${direction}`)
      play(quiz.questions)
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const play = (list: QuizQuestion[]) => {
    setQuestions(list)
    setIndex(0)
    setAnswers(new Map())
    setFinished(false)
  }

  const choose = useCallback(
    async (chosen: number) => {
      if (!question || answer || sending) return
      const responseMs = Math.round(performance.now() - shownAt.current)
      const correct = chosen === question.answerIndex
      setAnswers((prev) => new Map(prev).set(question.cardId, { chosen, correct }))
      setSending(true)
      try {
        await api('/v1/reviews', {
          method: 'POST',
          body: {
            cardId: question.cardId,
            recalled: correct,
            responseMs,
            clientReviewId: crypto.randomUUID(),
            source: 'quiz',
          },
        })
      } catch (err) {
        toast.error(errorMessage(err), { description: 'Kết quả câu này chưa được lưu.' })
      } finally {
        setSending(false)
      }
    },
    [question, answer, sending],
  )

  const next = useCallback(() => {
    if (!questions || !answer || sending) return
    if (index < questions.length - 1) setIndex(index + 1)
    else setFinished(true)
  }, [questions, answer, sending, index])

  // Phím tắt: 1–4 chọn đáp án, Enter sang câu tiếp, P phát âm
  useEffect(() => {
    if (!question || finished) return
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, [role=dialog]')) {
        return
      }
      const n = Number(e.key)
      if (n >= 1 && n <= question.options.length) void choose(n - 1)
      else if (e.key === 'Enter') {
        e.preventDefault()
        next()
      } else if (e.key.toLowerCase() === 'p' && (answer || direction === 'word_to_meaning')) {
        speak(question.word, language)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [question, finished, answer, choose, next, direction, language])

  // --- Chọn cách làm bài ---
  if (!questions) {
    return (
      <div className="mx-auto grid max-w-xl gap-6 rounded-2xl border bg-card p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">
            <ClipboardCheck className="size-5" />
          </span>
          <div>
            <h2 className="text-lg font-semibold">Kiểm tra trắc nghiệm</h2>
            <p className="text-sm text-muted-foreground">
              Bộ có {cardCount} từ. Ưu tiên các từ chưa nhớ và đến hạn ôn.
            </p>
          </div>
        </div>

        <div className="grid gap-2">
          <p className="text-sm font-medium">Số câu</p>
          <div className="flex gap-2" role="group" aria-label="Số câu">
            {COUNTS.map((n) => (
              <Button
                key={n}
                variant={count === n ? 'default' : 'outline'}
                aria-pressed={count === n}
                onClick={() => setCount(n)}
                className="flex-1"
              >
                {Math.min(n, cardCount)} câu
              </Button>
            ))}
          </div>
        </div>

        <div className="grid gap-2">
          <p className="text-sm font-medium">Kiểu câu hỏi</p>
          <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label="Kiểu câu hỏi">
            {DIRECTIONS.map((d) => (
              <button
                key={d.value}
                type="button"
                aria-pressed={direction === d.value}
                onClick={() => setDirection(d.value)}
                className="rounded-xl border px-4 py-3 text-left transition-colors outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:border-primary aria-pressed:bg-primary/5 aria-pressed:ring-1 aria-pressed:ring-primary"
              >
                <span className="block font-medium">{d.label}</span>
                <span className="text-sm text-muted-foreground">{d.hint}</span>
              </button>
            ))}
          </div>
        </div>

        <Button size="lg" onClick={start} disabled={loading}>
          {loading ? <Spinner /> : <ArrowRight />} Bắt đầu
        </Button>
      </div>
    )
  }

  // --- Kết quả ---
  if (finished || !question) {
    const wrong = questions.filter((q) => !answers.get(q.cardId)?.correct)
    const score = questions.length - wrong.length
    const percent = Math.round((score / questions.length) * 100)
    return (
      <div className="mx-auto grid max-w-xl gap-6 rounded-2xl border bg-card p-6 text-center sm:p-8">
        <div>
          <div
            className={cn(
              'mx-auto mb-4 grid size-16 place-items-center rounded-2xl',
              percent >= 80 ? 'bg-success/15 text-success' : 'bg-warning/15 text-warning',
            )}
          >
            <Trophy className="size-8" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight">
            {score}/{questions.length} câu đúng · {percent}%
          </h2>
          <p className="mt-1 text-muted-foreground">
            {percent === 100
              ? 'Xuất sắc! Bạn trả lời đúng tất cả.'
              : percent >= 80
                ? 'Rất tốt! Ôn thêm vài từ sai là thuộc hết.'
                : 'Các từ sai đã được đưa vào lịch ôn sớm hơn.'}
          </p>
        </div>

        {wrong.length > 0 && (
          <div className="text-left">
            <p className="mb-2 text-sm font-medium">Câu sai</p>
            <ul className="divide-y rounded-xl border">
              {wrong.map((q) => (
                <li key={q.cardId} className="grid gap-0.5 px-4 py-3 text-sm">
                  <span className="font-medium">{q.prompt}</span>
                  <span className="text-success">✓ {q.options[q.answerIndex]}</span>
                  {answers.get(q.cardId) && (
                    <span className="text-destructive line-through">
                      {q.options[answers.get(q.cardId)!.chosen]}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="grid gap-2">
          {wrong.length > 0 && (
            <Button onClick={() => play(wrong.map(reshuffle))}>
              <RotateCcw /> Làm lại {wrong.length} câu sai
            </Button>
          )}
          <a href={`/decks/${deckId}/study`} className={buttonVariants({ variant: 'outline' })}>
            <GraduationCap /> Học lại bằng flashcard
          </a>
          <Button variant="ghost" onClick={() => setQuestions(null)}>
            Làm bài mới
          </Button>
        </div>
      </div>
    )
  }

  // --- Làm bài ---
  const promptIsWord = direction === 'word_to_meaning'
  return (
    <div className="mx-auto grid max-w-2xl gap-6">
      <div className="flex items-center gap-3">
        <Progress value={(answers.size / questions.length) * 100} className="flex-1" />
        <span className="text-sm text-muted-foreground tabular-nums">
          {index + 1}/{questions.length}
        </span>
      </div>

      <div className="rounded-2xl border bg-card p-6 text-center sm:p-10">
        <p className="mb-3 text-sm text-muted-foreground">
          {promptIsWord ? 'Nghĩa của từ này là gì?' : 'Từ nào có nghĩa này?'}
        </p>
        <div className="flex items-center justify-center gap-2">
          <h2
            className={cn(
              'font-bold tracking-tight wrap-break-word',
              promptIsWord ? 'text-3xl sm:text-4xl' : 'text-xl sm:text-2xl',
            )}
          >
            {question.prompt}
          </h2>
          {(promptIsWord || answer) && (
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label={`Phát âm ${question.word}`}
              onClick={() => speak(question.word, language)}
            >
              <Volume2 />
            </Button>
          )}
        </div>
        {promptIsWord && (question.ipa || question.partOfSpeech) && (
          <p className="mt-2 font-mono text-sm text-muted-foreground">
            {[question.ipa, question.partOfSpeech].filter(Boolean).join(' · ')}
          </p>
        )}
      </div>

      <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label="Đáp án">
        {question.options.map((option, i) => {
          const isAnswer = i === question.answerIndex
          const isChosen = answer?.chosen === i
          return (
            <button
              key={`${question.cardId}-${i}`}
              type="button"
              onClick={() => void choose(i)}
              disabled={!!answer}
              aria-label={`Đáp án ${i + 1}: ${option}`}
              className={cn(
                'flex items-center gap-3 rounded-xl border bg-card px-4 py-3 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                !answer && 'hover:border-primary hover:bg-primary/5',
                answer && isAnswer && 'border-success bg-success/10',
                answer && isChosen && !isAnswer && 'border-destructive bg-destructive/10',
                answer && !isAnswer && !isChosen && 'opacity-50',
              )}
            >
              <Kbd>{i + 1}</Kbd>
              <span className="flex-1 wrap-break-word">{option}</span>
              {answer && isAnswer && <Check className="size-5 shrink-0 text-success" />}
              {answer && isChosen && !isAnswer && (
                <X className="size-5 shrink-0 text-destructive" />
              )}
            </button>
          )
        })}
      </div>

      <div className="flex min-h-10 items-center justify-between gap-3">
        <p
          className={cn(
            'text-sm font-medium',
            answer?.correct ? 'text-success' : 'text-destructive',
          )}
          aria-live="polite"
        >
          {answer && (answer.correct ? 'Chính xác!' : 'Chưa đúng — xem đáp án màu xanh.')}
        </p>
        {answer ? (
          <Button onClick={next} disabled={sending}>
            {sending && <Spinner />}
            {index < questions.length - 1 ? 'Câu tiếp' : 'Xem kết quả'}
            <Kbd className="ml-1 hidden pointer-fine:inline-flex">Enter</Kbd>
          </Button>
        ) : (
          <p className="text-sm text-muted-foreground pointer-coarse:hidden">
            Chọn đáp án hoặc bấm phím <Kbd>1</Kbd>–<Kbd>{question.options.length}</Kbd>
          </p>
        )}
      </div>
    </div>
  )
}
