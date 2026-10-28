import { navigate } from 'astro:transitions/client'
import { Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import CardFormDialog from '@/components/deck/CardFormDialog'
import { DifficultyBadge } from '@/components/deck/DifficultyBadge'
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
import { Input } from '@/components/ui/input'
import type { AdminLibraryCard } from '@/lib/admin-types'
import { api } from '@/lib/api'
import { notifyError } from '@/lib/errors'
import type { CardFields } from '@/lib/types'

type Props = {
  deckId: string
  language: string
  initialCards: AdminLibraryCard[]
}

/**
 * Danh sách từ của một bộ thư viện ở trang quản trị (F18): thêm / sửa / xóa. Dùng lại
 * `CardFormDialog` (có "Điền bằng AI") với API thư viện. Từ mới được AI chấm độ khó ở nền.
 */
export default function AdminLibraryCards({ deckId, language, initialCards }: Props) {
  const [cards, setCards] = useState(initialCards)
  const [query, setQuery] = useState('')
  const [dialog, setDialog] = useState<{
    open: boolean
    card: AdminLibraryCard | null
    key: number
  }>({ open: false, card: null, key: 0 })
  const [deleting, setDeleting] = useState<AdminLibraryCard | null>(null)
  const [changed, setChanged] = useState(false)

  // Số từ ở phần SSR (đầu trang) cập nhật khi đóng dialog
  const refreshPage = () => navigate(location.pathname, { history: 'replace' })
  const openDialog = (card: AdminLibraryCard | null) =>
    setDialog((d) => ({ open: true, card, key: d.key + 1 }))

  const saveCard = async (data: CardFields, card: AdminLibraryCard | null) => {
    const base = `/v1/admin/library/${deckId}/cards`
    const res = card
      ? await api<{ card: AdminLibraryCard }>(`${base}/${card.id}`, { method: 'PATCH', body: data })
      : await api<{ card: AdminLibraryCard }>(base, { method: 'POST', body: data })
    // Độ khó giữ nguyên khi sửa (AI chấm lại nền nếu là từ mới)
    return { ...res.card, difficulty: card?.difficulty ?? null, wordLevel: card?.wordLevel ?? null }
  }

  const confirmDelete = async (e: React.MouseEvent) => {
    e.preventDefault()
    if (!deleting) return
    try {
      await api(`/v1/admin/library/${deckId}/cards/${deleting.id}`, { method: 'DELETE' })
      setCards((prev) => prev.filter((c) => c.id !== deleting.id))
      setDeleting(null)
      toast.success(`Đã xóa “${deleting.word}”`)
      void refreshPage()
    } catch (err) {
      notifyError(err)
    }
  }

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q
      ? cards.filter((c) => c.word.toLowerCase().includes(q) || c.meaning.toLowerCase().includes(q))
      : cards
  }, [cards, query])

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm từ hoặc nghĩa…"
            aria-label="Tìm từ trong bộ"
            className="pl-8"
          />
        </div>
        <Button onClick={() => openDialog(null)}>
          <Plus /> Thêm từ
        </Button>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead className="border-b text-left text-muted-foreground">
            <tr>
              <th className="w-10 px-3 py-2.5 text-right font-medium">#</th>
              <th className="px-3 py-2.5 font-medium">Từ</th>
              <th className="px-3 py-2.5 font-medium">Nghĩa</th>
              <th className="hidden px-3 py-2.5 font-medium lg:table-cell">Ví dụ</th>
              <th className="w-24 px-3 py-2.5">
                <span className="sr-only">Thao tác</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.map((card, i) => (
              <tr key={card.id} className="border-b align-top last:border-0">
                <td className="px-3 py-2.5 text-right text-muted-foreground tabular-nums">
                  {i + 1}
                </td>
                <td className="px-3 py-2.5">
                  <span className="font-medium">{card.word}</span>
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
                </td>
                <td className="px-3 py-2.5">{card.meaning}</td>
                <td className="hidden px-3 py-2.5 text-muted-foreground italic lg:table-cell">
                  {card.example}
                </td>
                <td className="px-3 py-2 text-right whitespace-nowrap">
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
                </td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">
                  {cards.length === 0 ? 'Bộ này chưa có từ nào.' : 'Không có từ nào khớp.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <CardFormDialog<AdminLibraryCard>
        key={dialog.key}
        deckId={deckId}
        language={language}
        open={dialog.open}
        onOpenChange={(open) => {
          setDialog((d) => ({ ...d, open }))
          if (!open && changed) {
            setChanged(false)
            void refreshPage()
          }
        }}
        card={dialog.card}
        saveCard={saveCard}
        onCreated={(created) => {
          setCards((prev) => [...prev, ...created])
          setChanged(true)
        }}
        onUpdated={(card) => {
          setCards((prev) => prev.map((c) => (c.id === card.id ? card : c)))
        }}
      />

      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa “{deleting?.word}” khỏi bộ?</AlertDialogTitle>
            <AlertDialogDescription>
              Bản sao của người đã thêm bộ này không bị ảnh hưởng.
            </AlertDialogDescription>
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
