import { Check, Pencil, Plus, Search, Trash2, Volume2, X } from 'lucide-react'
import { useMemo, useState, type KeyboardEvent } from 'react'
import { toast } from 'sonner'
import { SubmitButton } from '@/components/form/form-parts'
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
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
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
import { errorMessage } from '@/lib/errors'
import { STATUS_META } from '@/lib/status'
import { speak } from '@/lib/tts'
import type { Card, CardFields, CardStatus } from '@/lib/types'
import { useForm } from '@/lib/use-form'
import { cardSchema } from '@/lib/validation'

type Props = {
  deckId: string
  language: string
  initialCards: Card[]
}

const FIELDS: { key: keyof CardFields; label: string; placeholder: string }[] = [
  { key: 'word', label: 'Từ', placeholder: 'serendipity' },
  { key: 'meaning', label: 'Nghĩa', placeholder: 'sự tình cờ may mắn' },
  { key: 'ipa', label: 'Phiên âm', placeholder: '/ˌser.ənˈdɪp.ə.ti/' },
  { key: 'partOfSpeech', label: 'Loại từ', placeholder: 'noun' },
  { key: 'example', label: 'Ví dụ', placeholder: 'It was pure serendipity that…' },
]

const EMPTY_FIELDS = { word: '', meaning: '', ipa: '', partOfSpeech: '', example: '' }

const toDraft = (card: Card): Record<string, string> =>
  Object.fromEntries(FIELDS.map(({ key }) => [key, card[key] ?? '']))

type Filter = 'all' | CardStatus

export default function CardTable({ deckId, language, initialCards }: Props) {
  const [cards, setCards] = useState(initialCards)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [editing, setEditing] = useState<{ id: string; draft: Record<string, string> } | null>(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<Card | null>(null)

  // --- Thêm từ ---
  const addForm = useForm(cardSchema, EMPTY_FIELDS)
  const onAdd = addForm.handleSubmit(async (data) => {
    const res = await api<{ created: Card[]; duplicates: string[] }>(`/v1/decks/${deckId}/cards`, {
      method: 'POST',
      body: data,
    })
    if (res.duplicates.length > 0) {
      toast.error(`“${data.word}” đã có trong bộ từ này`)
      return
    }
    setCards((prev) => [...prev, ...res.created])
    addForm.reset(EMPTY_FIELDS)
    // Focus lại ô "Từ" (id do useForm gán) để nhập tiếp từ sau
    document.getElementById('word')?.focus()
  })

  // --- Sửa trên dòng ---
  const saveEdit = async () => {
    if (!editing || saving) return
    const parsed = cardSchema.safeParse(editing.draft)
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? 'Thông tin chưa hợp lệ')
      return
    }
    setSaving(true)
    try {
      const { card } = await api<{ card: Card }>(`/v1/cards/${editing.id}`, {
        method: 'PATCH',
        body: parsed.data,
      })
      setCards((prev) => prev.map((c) => (c.id === card.id ? card : c)))
      setEditing(null)
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const onEditKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void saveEdit()
    } else if (e.key === 'Escape') {
      setEditing(null)
    }
  }

  // --- Xóa ---
  const confirmDelete = async (e: React.MouseEvent) => {
    e.preventDefault()
    if (!deleting) return
    try {
      await api(`/v1/cards/${deleting.id}`, { method: 'DELETE' })
      setCards((prev) => prev.filter((c) => c.id !== deleting.id))
      setDeleting(null)
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return cards.filter(
      (c) =>
        (filter === 'all' || c.status === filter) &&
        (!q || c.word.toLowerCase().includes(q) || c.meaning.toLowerCase().includes(q)),
    )
  }, [cards, query, filter])

  const counts = useMemo(() => {
    const result = { all: cards.length, new: 0, learning: 0, mastered: 0 }
    for (const c of cards) result[c.status]++
    return result
  }, [cards])

  return (
    <div className="space-y-6">
      {/* Thêm từ nhanh */}
      <form
        method="post"
        noValidate
        onSubmit={onAdd}
        className="rounded-xl border bg-card p-4"
        aria-label="Thêm từ vựng"
      >
        <p className="mb-3 text-sm font-medium">Thêm từ mới</p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_1.4fr_1fr_0.7fr_1.6fr_auto]">
          {FIELDS.map(({ key, label, placeholder }) => {
            const field = addForm.field(key)
            return (
              <div key={key}>
                <Input
                  {...field}
                  aria-label={label}
                  placeholder={`${label}${key === 'word' || key === 'meaning' ? ' *' : ''}`}
                  title={`Ví dụ: ${placeholder}`}
                />
                {addForm.errors[key] && (
                  <p className="mt-1 text-xs text-destructive">{addForm.errors[key]}</p>
                )}
              </div>
            )
          })}
          <SubmitButton submitting={addForm.submitting}>
            <Plus /> Thêm
          </SubmitButton>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Chỉ cần Từ và Nghĩa. Nhấn Enter để thêm nhanh từ tiếp theo.
        </p>
      </form>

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
      </div>

      {/* Bảng từ */}
      {cards.length === 0 ? (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Plus />
            </EmptyMedia>
            <EmptyTitle>Bộ từ chưa có từ nào</EmptyTitle>
            <EmptyDescription>
              Thêm từ bằng form phía trên, hoặc nhập hàng loạt từ file CSV.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="overflow-x-auto rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[22%]">Từ</TableHead>
                <TableHead className="w-[26%]">Nghĩa</TableHead>
                <TableHead className="hidden md:table-cell">Ví dụ</TableHead>
                <TableHead className="w-28">Trạng thái</TableHead>
                <TableHead className="w-24 text-right">
                  <span className="sr-only">Thao tác</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((card) =>
                editing?.id === card.id ? (
                  <EditRow
                    key={card.id}
                    draft={editing.draft}
                    saving={saving}
                    onChange={(key, value) =>
                      setEditing((e) => e && { ...e, draft: { ...e.draft, [key]: value } })
                    }
                    onKeyDown={onEditKey}
                    onSave={saveEdit}
                    onCancel={() => setEditing(null)}
                  />
                ) : (
                  <TableRow
                    key={card.id}
                    onDoubleClick={() => setEditing({ id: card.id, draft: toDraft(card) })}
                  >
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
                    </TableCell>
                    <TableCell className="text-right align-top">
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label={`Sửa ${card.word}`}
                        onClick={() => setEditing({ id: card.id, draft: toDraft(card) })}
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
                ),
              )}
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

function EditRow({
  draft,
  saving,
  onChange,
  onKeyDown,
  onSave,
  onCancel,
}: {
  draft: Record<string, string>
  saving: boolean
  onChange: (key: keyof CardFields, value: string) => void
  onKeyDown: (e: KeyboardEvent) => void
  onSave: () => void
  onCancel: () => void
}) {
  const input = (key: keyof CardFields, label: string, extra = {}) => (
    <Input
      value={draft[key] ?? ''}
      onChange={(e) => onChange(key, e.target.value)}
      onKeyDown={onKeyDown}
      aria-label={label}
      placeholder={label}
      {...extra}
    />
  )
  return (
    <TableRow className="bg-muted/40 hover:bg-muted/40">
      <TableCell className="space-y-1.5 align-top">
        {input('word', 'Từ', { autoFocus: true })}
        {input('ipa', 'Phiên âm')}
        {input('partOfSpeech', 'Loại từ')}
      </TableCell>
      <TableCell className="align-top">{input('meaning', 'Nghĩa')}</TableCell>
      <TableCell className="hidden align-top md:table-cell">{input('example', 'Ví dụ')}</TableCell>
      <TableCell className="align-top text-xs text-muted-foreground">
        Enter: lưu
        <br />
        Esc: hủy
      </TableCell>
      <TableCell className="text-right align-top">
        <Button size="icon-sm" variant="ghost" aria-label="Lưu" onClick={onSave} disabled={saving}>
          <Check />
        </Button>
        <Button size="icon-sm" variant="ghost" aria-label="Hủy" onClick={onCancel}>
          <X />
        </Button>
      </TableCell>
    </TableRow>
  )
}
