import {
  ArrowLeft,
  ArrowRight,
  AudioLines,
  Check,
  PartyPopper,
  RotateCcw,
  Shuffle,
  Volume2,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Kbd } from '@/components/ui/kbd'
import { Progress } from '@/components/ui/progress'
import { Spinner } from '@/components/ui/spinner'
import { api } from '@/lib/api'
import { errorMessage } from '@/lib/errors'
import { speak } from '@/lib/tts'
import type { StudyCard } from '@/lib/types'
import { RecallMeter } from '@/components/deck/RecallMeter'
import VoiceSettings from './VoiceSettings'

type Props = {
  cards: StudyCard[]
  /** Ngôn ngữ phát âm mặc định (thẻ ở trang Ôn tập hôm nay mang ngôn ngữ của deck riêng) */
  language: string
  backHref: string
  backLabel: string
}

function shuffled<T>(items: T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j]!, copy[i]!]
  }
  return copy
}

export default function FlashcardSession({ cards, language, backHref, backLabel }: Props) {
  const [queue, setQueue] = useState(cards)
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  /** Kết quả gần nhất của từng thẻ trong phiên */
  const [results, setResults] = useState<Map<string, boolean>>(new Map())
  const [sending, setSending] = useState(false)
  const [finished, setFinished] = useState(false)

  // Thời gian phản hồi = từ lúc thẻ hiện ra đến lúc lật (thời gian nhớ lại).
  const shownAt = useRef(0)
  const responseMs = useRef(0)
  // Dùng lại id khi gửi lại sau lỗi mạng để API không ghi trùng lượt ôn.
  const pendingReviewId = useRef<string | null>(null)

  const card = queue[index]
  const cardLanguage = card?.deckLanguage ?? language

  // --- Vuốt thẻ (màn hình cảm ứng): sau khi lật, vuốt phải = đã nhớ, vuốt trái = chưa nhớ ---
  const SWIPE_THRESHOLD = 90
  const [dragX, setDragX] = useState(0)
  const [dragging, setDragging] = useState(false)
  const swipe = useRef<{ startX: number; moved: boolean } | null>(null)
  // Vừa vuốt xong thì bỏ qua click trình duyệt bắn ngay sau đó (không lật thẻ). Dùng mốc thời gian
  // thay vì cờ: có lần vuốt không kèm click, cờ còn lại sẽ nuốt mất lần chạm kế tiếp.
  const suppressClickUntil = useRef(0)

  useEffect(() => {
    shownAt.current = performance.now()
    pendingReviewId.current = null
  }, [index, queue])

  const flip = useCallback(() => {
    setFlipped((f) => {
      if (!f) responseMs.current = Math.round(performance.now() - shownAt.current)
      return !f
    })
  }, [])

  const goTo = useCallback(
    (next: number) => {
      if (next < 0 || next >= queue.length) return
      setIndex(next)
      setFlipped(false)
    },
    [queue.length],
  )

  const grade = useCallback(
    async (recalled: boolean) => {
      if (!card || !flipped || sending) return
      setSending(true)
      pendingReviewId.current ??= crypto.randomUUID()
      try {
        await api('/v1/reviews', {
          method: 'POST',
          body: {
            cardId: card.id,
            recalled,
            responseMs: responseMs.current,
            clientReviewId: pendingReviewId.current,
          },
        })
      } catch (err) {
        toast.error(errorMessage(err), { description: 'Kết quả chưa được lưu, hãy thử lại.' })
        setSending(false)
        return
      }

      const nextResults = new Map(results).set(card.id, recalled)
      setResults(nextResults)
      setSending(false)
      // Sang thẻ chưa chấm tiếp theo; hết thì kết thúc phiên
      const nextIndex = queue.findIndex((c, i) => i > index && !nextResults.has(c.id))
      const fallback = queue.findIndex((c) => !nextResults.has(c.id))
      if (nextIndex >= 0) goTo(nextIndex)
      else if (fallback >= 0) goTo(fallback)
      else setFinished(true)
    },
    [card, flipped, sending, results, queue, index, goTo],
  )

  const shuffleRemaining = () => {
    const done = queue.filter((c) => results.has(c.id))
    const rest = shuffled(queue.filter((c) => !results.has(c.id)))
    setQueue([...done, ...rest])
    setIndex(done.length)
    setFlipped(false)
  }

  const restart = (subset: StudyCard[]) => {
    setQueue(subset)
    setResults(new Map())
    setIndex(0)
    setFlipped(false)
    setFinished(false)
  }

  useEffect(() => {
    if (finished) return
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, [role=dialog]')) {
        return
      }
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        flip()
      } else if (e.key === 'ArrowLeft') goTo(index - 1)
      else if (e.key === 'ArrowRight') goTo(index + 1)
      else if (e.key === '1') void grade(false)
      else if (e.key === '2') void grade(true)
      else if (e.key.toLowerCase() === 'p' && card) speak(card.word, cardLanguage)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [finished, flip, goTo, grade, index, card, cardLanguage])

  if (finished || !card) {
    const forgotten = queue.filter((c) => results.get(c.id) === false)
    const remembered = queue.length - forgotten.length
    return (
      <div className="mx-auto max-w-lg rounded-2xl border bg-card p-8 text-center">
        <div className="mx-auto mb-5 grid size-16 place-items-center rounded-2xl bg-success/15 text-success">
          <PartyPopper className="size-8" />
        </div>
        <h2 className="text-2xl font-bold tracking-tight">Hoàn thành phiên học!</h2>
        <p className="mt-2 text-muted-foreground">
          Bạn đã ôn {queue.length} thẻ. Memora sẽ nhắc bạn ôn lại đúng lúc.
        </p>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-success/10 p-4">
            <p className="text-3xl font-bold text-success tabular-nums">{remembered}</p>
            <p className="text-sm text-muted-foreground">Đã nhớ</p>
          </div>
          <div className="rounded-xl bg-highlight/15 p-4">
            <p className="text-3xl font-bold tabular-nums">{forgotten.length}</p>
            <p className="text-sm text-muted-foreground">Chưa nhớ</p>
          </div>
        </div>
        <div className="mt-6 flex flex-col gap-2">
          {forgotten.length > 0 && (
            <Button onClick={() => restart(forgotten)}>
              <RotateCcw /> Học lại {forgotten.length} thẻ chưa nhớ
            </Button>
          )}
          <a href={backHref} className={buttonVariants({ variant: 'outline' })}>
            {backLabel}
          </a>
        </div>
      </div>
    )
  }

  const gradedCount = results.size
  const result = results.get(card.id)

  return (
    <div className="mx-auto max-w-2xl">
      {/* Thanh tiến độ phiên */}
      <div className="mb-4 flex items-center gap-3">
        <Progress value={(gradedCount / queue.length) * 100} className="flex-1" />
        <span className="text-sm text-muted-foreground tabular-nums">
          {index + 1}/{queue.length}
        </span>
        <Button
          size="icon-sm"
          variant="ghost"
          onClick={shuffleRemaining}
          aria-label="Xáo trộn các thẻ chưa học"
        >
          <Shuffle />
        </Button>
        <Dialog>
          <DialogTrigger asChild>
            <Button size="icon-sm" variant="ghost" aria-label="Chỉnh giọng đọc">
              <AudioLines />
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Giọng đọc</DialogTitle>
              <DialogDescription>
                Áp dụng ngay cho các lần phát âm tiếp theo. Cũng chỉnh được trong Hồ sơ.
              </DialogDescription>
            </DialogHeader>
            <VoiceSettings sample={card.word} sampleLang={cardLanguage} />
          </DialogContent>
        </Dialog>
      </div>

      {/* Thẻ lật */}
      <div
        role="button"
        tabIndex={0}
        aria-label={
          flipped ? `Nghĩa: ${card.meaning}. Bấm để lật lại` : `${card.word}. Bấm để xem nghĩa`
        }
        onClick={() => {
          if (performance.now() < suppressClickUntil.current) return
          flip()
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.stopPropagation()
        }}
        onPointerDown={(e) => {
          if (e.pointerType === 'mouse') return
          swipe.current = { startX: e.clientX, moved: false }
          setDragging(true)
        }}
        onPointerMove={(e) => {
          const s = swipe.current
          if (!s) return
          const dx = e.clientX - s.startX
          if (Math.abs(dx) > 8) s.moved = true
          // Chưa lật thì chưa được chấm: thẻ chỉ nhích nhẹ
          setDragX(flipped && !sending ? dx : dx * 0.15)
        }}
        onPointerUp={() => {
          const s = swipe.current
          swipe.current = null
          setDragging(false)
          if (!s?.moved) return
          suppressClickUntil.current = performance.now() + 400
          if (flipped && !sending && Math.abs(dragX) >= SWIPE_THRESHOLD) void grade(dragX > 0)
          setDragX(0)
        }}
        onPointerCancel={() => {
          swipe.current = null
          setDragging(false)
          setDragX(0)
        }}
        style={{
          transform: dragX ? `translateX(${dragX}px) rotate(${dragX / 25}deg)` : undefined,
          transition: dragging ? 'none' : 'transform 200ms ease-out',
        }}
        className="relative aspect-[3/2] w-full cursor-pointer touch-pan-y rounded-3xl outline-none select-none perspective-distant focus-visible:ring-4 focus-visible:ring-ring/50 sm:aspect-[16/9]"
      >
        {/* Nhãn khi vuốt: đậm dần theo khoảng vuốt */}
        {flipped && Math.abs(dragX) > 20 && (
          <span
            className={`absolute top-4 z-10 rounded-full px-3 py-1 text-sm font-semibold shadow ${
              dragX > 0
                ? 'right-4 bg-success text-primary-foreground'
                : 'left-4 bg-card text-foreground'
            }`}
            style={{ opacity: Math.min(1, Math.abs(dragX) / SWIPE_THRESHOLD) }}
          >
            {dragX > 0 ? 'Đã nhớ ✓' : 'Chưa nhớ'}
          </span>
        )}
        <div
          className={`relative size-full transition-transform duration-500 transform-3d motion-reduce:transition-none ${flipped ? 'rotate-y-180' : ''}`}
        >
          {/* Mặt trước */}
          <div className="absolute inset-0 flex flex-col rounded-3xl border bg-card p-6 shadow-lg backface-hidden sm:p-8">
            <CardHeader card={card} result={result} language={cardLanguage} />
            <div className="flex flex-1 flex-col items-center justify-center text-center">
              <p className="text-4xl font-bold tracking-tight wrap-break-word sm:text-5xl">
                {card.word}
              </p>
              {(card.ipa || card.partOfSpeech) && (
                <p className="mt-3 font-mono text-sm text-muted-foreground">
                  {[card.ipa, card.partOfSpeech].filter(Boolean).join(' · ')}
                </p>
              )}
            </div>
            <p className="text-center text-sm text-muted-foreground">
              <span className="pointer-coarse:hidden">
                Bấm vào thẻ hoặc <Kbd>Space</Kbd> để xem nghĩa
              </span>
              <span className="hidden pointer-coarse:inline">Chạm vào thẻ để xem nghĩa</span>
            </p>
          </div>
          {/* Mặt sau */}
          <div className="absolute inset-0 flex rotate-y-180 flex-col rounded-3xl bg-primary p-6 text-primary-foreground shadow-lg backface-hidden sm:p-8">
            <p className="text-sm font-medium opacity-80">{card.word}</p>
            <div className="flex flex-1 flex-col justify-center">
              <p className="text-3xl font-bold wrap-break-word sm:text-4xl">{card.meaning}</p>
              {card.example && <p className="mt-4 text-base italic opacity-90">“{card.example}”</p>}
            </div>
          </div>
        </div>
      </div>

      {/* Chấm điểm */}
      <div className="mt-6 grid grid-cols-2 gap-3">
        <Button
          size="lg"
          variant="outline"
          className="h-12 border-highlight/60 hover:bg-highlight/15"
          disabled={!flipped || sending}
          onClick={() => grade(false)}
        >
          <X /> Chưa nhớ <Kbd className="ml-1 hidden pointer-fine:inline-flex">1</Kbd>
        </Button>
        <Button
          size="lg"
          className="h-12 bg-success text-primary-foreground hover:bg-success/90"
          disabled={!flipped || sending}
          onClick={() => grade(true)}
        >
          {sending ? <Spinner /> : <Check />} Đã nhớ{' '}
          <Kbd className="ml-1 hidden bg-primary-foreground/20 text-primary-foreground pointer-fine:inline-flex">
            2
          </Kbd>
        </Button>
      </div>
      {!flipped ? (
        <p className="mt-3 text-center text-sm text-muted-foreground">
          Hãy tự nhớ nghĩa trước, rồi lật thẻ để tự đánh giá.
        </p>
      ) : (
        <p className="mt-3 hidden text-center text-sm text-muted-foreground pointer-coarse:block">
          Hoặc vuốt thẻ: sang phải nếu đã nhớ, sang trái nếu chưa nhớ.
        </p>
      )}

      {/* Điều hướng */}
      <div className="mt-6 flex items-center justify-between">
        <Button variant="ghost" onClick={() => goTo(index - 1)} disabled={index === 0}>
          <ArrowLeft /> Trước
        </Button>
        <p className="hidden text-xs text-muted-foreground pointer-fine:sm:block">
          <Kbd>←</Kbd> <Kbd>→</Kbd> chuyển thẻ · <Kbd>P</Kbd> phát âm
        </p>
        <Button
          variant="ghost"
          onClick={() => goTo(index + 1)}
          disabled={index === queue.length - 1}
        >
          Sau <ArrowRight />
        </Button>
      </div>
    </div>
  )
}

function CardHeader({
  card,
  result,
  language,
}: {
  card: StudyCard
  result: boolean | undefined
  language: string
}) {
  return (
    <div className="flex items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
      <span className="truncate rounded-full bg-muted px-2.5 py-1">
        {card.deckTitle ?? (card.status === 'new' ? 'Từ mới' : 'Ôn tập')}
      </span>
      <div className="flex items-center gap-2">
        {/* Khả năng nhớ ước tính trước lượt ôn này (F9) */}
        {result === undefined && card.recallProbability !== null && (
          <RecallMeter value={card.recallProbability} />
        )}
        {result !== undefined && (
          <span className={result ? 'text-success' : 'text-foreground'}>
            {result ? 'Đã nhớ ✓' : 'Chưa nhớ'}
          </span>
        )}
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label={`Phát âm ${card.word}`}
          onClick={(e) => {
            e.stopPropagation()
            speak(card.word, language)
          }}
        >
          <Volume2 />
        </Button>
      </div>
    </div>
  )
}
