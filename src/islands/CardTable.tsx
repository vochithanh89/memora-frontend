import { navigate } from 'astro:transitions/client'
import { Pencil, Plus, Search, Trash2, Volume2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import CardFormDialog from '@/components/deck/CardFormDialog'
import { DifficultyBadge } from '@/components/deck/DifficultyBadge'
import { RecallMeter } from '@/components/deck/RecallMeter'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { SelectField } from '@/components/form/select-field'
import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { api } from '@/lib/api'
import { notifyError } from '@/lib/errors'
import { STATUS_META } from '@/lib/status'
import { speak } from '@/lib/tts'
import { LEVELS, type Card, type CardStatus } from '@/lib/types'

type Props = {
  deckId: string
  language: string
  initialCards: Card[]
}

type Filter = 'all' | CardStatus

// Sắp xếp theo độ khó do AI chấm (F17); từ chưa chấm luôn nằm cuối
type Sort = 'added' | 'easy' | 'hard' | 'word'
const SORTS = [
  { value: 'added', label: 'Thứ tự thêm' },
  { value: 'easy', label: 'Dễ → khó' },
  { value: 'hard', label: 'Khó → dễ' },
  { value: 'word', label: 'A → Z' },
] as const

const LEVEL_OPTIONS = LEVELS.map((l) => ({ value: l, label: `Trình độ ${l}` }))

function compare(sort: Sort) {
  return (a: Card, b: Card) => {
    if (sort === 'word') return a.word.localeCompare(b.word)
    if (sort === 'added') return 0
    if (a.difficulty === null || b.difficulty === null) {
      return Number(a.difficulty === null) - Number(b.difficulty === null)
    }
    return sort === 'easy' ? a.difficulty - b.difficulty : b.difficulty - a.difficulty
  }
}

export default function CardTable({ deckId, language, initialCards }: Props) {
  const [cards, setCards] = useState(initialCards)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  // '' = mọi trình độ
  const [level, setLevel] = useState('')
  const [sort, setSort] = useState<Sort>('added')
  const [deleting, setDeleting] = useState<Card | null>(null)
  // Dialog thêm / sửa: `card = null` là thêm mới. `key` đổi mỗi lần mở để form khởi tạo lại.
  const [dialog, setDialog] = useState<{ open: boolean; card: Card | null; key: number }>({
    open: false,
    card: null,
    key: 0,
  })
  // Có thêm từ trong lần mở dialog này → đóng thì tải lại phần SSR (số từ, tiến độ, nút Học)
  const [added, setAdded] = useState(false)
  const refreshPage = () =>
    navigate(`${window.location.pathname}${window.location.search}`, { history: 'replace' })
  const openDialog = (card: Card | null) => setDialog((d) => ({ open: true, card, key: d.key + 1 }))

  // --- Xóa ---
  const confirmDelete = async (e: React.MouseEvent) => {
    e.preventDefault()
    if (!deleting) return
    try {
      await api(`/v1/cards/${deleting.id}`, { method: 'DELETE' })
      setCards((prev) => prev.filter((c) => c.id !== deleting.id))
      setDeleting(null)
      void refreshPage()
    } catch (err) {
      notifyError(err)
    }
  }

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return cards
      .filter(
        (c) =>
          (filter === 'all' || c.status === filter) &&
          (!level || c.wordLevel === level) &&
          (!q || c.word.toLowerCase().includes(q) || c.meaning.toLowerCase().includes(q)),
      )
      .sort(compare(sort))
  }, [cards, query, filter, level, sort])

  const scored = cards.some((c) => c.difficulty !== null)

  const counts = useMemo(() => {
    const result = { all: cards.length, new: 0, learning: 0, mastered: 0 }
    for (const c of cards) result[c.status]++
    return result
  }, [cards])

  return (
    <div className="space-y-6">
      {/* Bộ lọc */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm từ hoặc nghĩa…"
            className="pl-8"
            aria-label="Tìm từ"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <div className="flex flex-wrap gap-1" role="group" aria-label="Lọc theo trạng thái">
            {(['all', 'new', 'learning', 'mastered'] as const).map((key) => (
              <Button
                key={key}
                size="sm"
                variant={filter === key ? 'secondary' : 'ghost'}
                aria-pressed={filter === key}
                onClick={() => setFilter(key)}
              >
                {key === 'all' ? 'Tất cả' : STATUS_META[key].label}
                <span className="text-muted-foreground tabular-nums">{counts[key]}</span>
              </Button>
            ))}
          </div>
          <Button onClick={() => openDialog(null)} className="ml-auto sm:ml-2">
            <Plus /> Thêm từ
          </Button>
        </div>
      </div>
      {scored && (
        <div className="-mt-3 flex flex-wrap gap-2">
          <SelectField
            value={level}
            onValueChange={setLevel}
            options={LEVEL_OPTIONS}
            emptyLabel="Mọi trình độ"
            className="w-auto min-w-36"
            aria-label="Lọc theo trình độ của từ"
          />
          <SelectField
            value={sort}
            onValueChange={(v) => setSort(v as Sort)}
            options={SORTS}
            className="w-auto min-w-36"
            aria-label="Sắp xếp"
          />
        </div>
      )}

      {/* Bảng từ */}
      {cards.length === 0 ? (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Plus />
            </EmptyMedia>
            <EmptyTitle>Bộ từ chưa có từ nào</EmptyTitle>
            <EmptyDescription>Thêm từng từ, hoặc nhập hàng loạt từ file CSV.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button onClick={() => openDialog(null)}>
              <Plus /> Thêm từ đầu tiên
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <div className="overflow-x-auto rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[22%]">Từ</TableHead>
                <TableHead className="w-[26%]">Nghĩa</TableHead>
                <TableHead className="hidden md:table-cell">Ví dụ</TableHead>
                <TableHead className="w-32">Trạng thái</TableHead>
                <TableHead className="w-24 text-right">
                  <span className="sr-only">Thao tác</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((card) => (
                <TableRow key={card.id} onDoubleClick={() => openDialog(card)}>
                  <TableCell className="align-top">
                    <div className="flex items-center gap-1">
                      <span className="font-medium">{card.word}</span>
                      <Button
                        size="icon-xs"
                        variant="ghost"
                        aria-label={`Phát âm ${card.word}`}
                        onClick={() => speak(card.word, language)}
                      >
                        <Volume2 />
                      </Button>
                    </div>
                    {(card.ipa || card.partOfSpeech) && (
                      <p className="text-xs text-muted-foreground">
                        {[card.ipa, card.partOfSpeech && `(${card.partOfSpeech})`]
                          .filter(Boolean)
                          .join(' ')}
                      </p>
                    )}
                    <DifficultyBadge
                      difficulty={card.difficulty}
                      wordLevel={card.wordLevel}
                      className="mt-1"
                    />
                  </TableCell>
                  <TableCell className="align-top whitespace-normal">{card.meaning}</TableCell>
                  <TableCell className="hidden align-top whitespace-normal text-muted-foreground italic md:table-cell">
                    {card.example}
                  </TableCell>
                  <TableCell className="align-top">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_META[card.status].badge}`}
                    >
                      {STATUS_META[card.status].label}
                    </span>
                    {card.recallProbability !== null && (
                      <RecallMeter value={card.recallProbability} className="mt-1.5 flex" />
                    )}
                  </TableCell>
                  <TableCell className="text-right align-top">
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`Sửa ${card.word}`}
                      onClick={() => openDialog(card)}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      className="text-muted-foreground hover:text-destructive"
                      aria-label={`Xóa ${card.word}`}
                      onClick={() => setDeleting(card)}
                    >
                      <Trash2 />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {visible.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                    Không có từ nào khớp bộ lọc.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}

      <CardFormDialog
        key={dialog.key}
        deckId={deckId}
        language={language}
        open={dialog.open}
        onOpenChange={(open) => {
          setDialog((d) => ({ ...d, open }))
          if (!open && added) {
            setAdded(false)
            void refreshPage()
          }
        }}
        card={dialog.card}
        onCreated={(created) => {
          setCards((prev) => [...prev, ...created])
          setAdded(true)
        }}
        onUpdated={(card) => setCards((prev) => prev.map((c) => (c.id === card.id ? card : c)))}
      />

      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa “{deleting?.word}”?</AlertDialogTitle>
            <AlertDialogDescription>Tiến độ học của từ này cũng bị xóa.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmDelete}>
              Xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
