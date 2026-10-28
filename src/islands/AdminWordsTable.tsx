import { navigate } from 'astro:transitions/client'
import { Pencil, Sparkles } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { DifficultyBadge } from '@/components/deck/DifficultyBadge'
import { FormAlert, SubmitButton } from '@/components/form/form-parts'
import { SelectField } from '@/components/form/select-field'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Spinner } from '@/components/ui/spinner'
import type { AdminWord } from '@/lib/admin-types'
import { formatRelative } from '@/lib/admin'
import { api } from '@/lib/api'
import { errorMessage, notifyError } from '@/lib/errors'
import { LEVEL_NAMES } from '@/lib/levels'
import { LEVELS, type Level } from '@/lib/types'

type Props = { items: AdminWord[] }

const SCORE_OPTIONS = Array.from({ length: 10 }, (_, i) => ({
  value: String(i + 1),
  label: `${i + 1}${i === 0 ? ' — rất dễ' : i === 9 ? ' — rất khó' : ''}`,
}))
const LEVEL_OPTIONS = LEVELS.map((l) => ({ value: l, label: `${l} · ${LEVEL_NAMES[l]}` }))

/**
 * Bảng độ khó từ vựng (F18): sửa tay (AI không chấm đè) hoặc yêu cầu AI chấm lại. Điểm dùng chung
 * cho mọi người học và quyết định hệ số dễ ban đầu của SM-2 với thẻ chưa học.
 */
export default function AdminWordsTable({ items }: Props) {
  const [editing, setEditing] = useState<AdminWord | null>(null)
  const [score, setScore] = useState('5')
  const [level, setLevel] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [rescoring, setRescoring] = useState<string | null>(null)

  const refresh = () => navigate(location.pathname + location.search, { history: 'replace' })

  const edit = (word: AdminWord) => {
    setScore(String(word.score))
    setLevel(word.cefrLevel ?? '')
    setError(null)
    setEditing(word)
  }

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!editing) return
    setSubmitting(true)
    setError(null)
    try {
      await api('/v1/admin/words', {
        method: 'PUT',
        body: {
          word: editing.word,
          score: Number(score),
          cefrLevel: (level || null) as Level | null,
        },
      })
      toast.success(`Đã lưu độ khó của “${editing.word}”`)
      setEditing(null)
      await refresh()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const rescore = async (word: string) => {
    setRescoring(word)
    try {
      const res = await api<{ scored: boolean }>('/v1/admin/words/rescore', {
        method: 'POST',
        body: { word },
      })
      if (res.scored) toast.success(`AI đã chấm lại “${word}”`)
      else
        toast.error(
          `AI chưa chấm được “${word}” (AI đang tắt hoặc lỗi). Từ tạm thời không có độ khó.`,
        )
      await refresh()
    } catch (err) {
      notifyError(err)
    } finally {
      setRescoring(null)
    }
  }

  return (
    <>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead className="border-b text-left text-muted-foreground">
            <tr>
              <th className="px-4 py-2.5 font-medium">Từ</th>
              <th className="px-4 py-2.5 font-medium">Độ khó · Trình độ</th>
              <th className="hidden px-4 py-2.5 font-medium sm:table-cell">Nguồn</th>
              <th className="hidden px-4 py-2.5 text-right font-medium md:table-cell">Số thẻ</th>
              <th className="hidden px-4 py-2.5 font-medium lg:table-cell">Cập nhật</th>
              <th className="w-24 px-4 py-2.5">
                <span className="sr-only">Thao tác</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((w) => (
              <tr key={w.word} className="border-b last:border-0">
                <td className="px-4 py-2.5 font-medium">{w.word}</td>
                <td className="px-4 py-2.5">
                  <DifficultyBadge difficulty={w.score} wordLevel={w.cefrLevel} />
                </td>
                <td className="hidden px-4 py-2.5 sm:table-cell">
                  {w.source === 'manual' ? (
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                      Sửa tay
                    </span>
                  ) : (
                    <span className="text-xs text-muted-foreground">AI · {w.model}</span>
                  )}
                </td>
                <td className="hidden px-4 py-2.5 text-right tabular-nums md:table-cell">
                  {w.cardCount}
                </td>
                <td className="hidden px-4 py-2.5 text-muted-foreground lg:table-cell">
                  {formatRelative(w.updatedAt)}
                </td>
                <td className="px-4 py-2 text-right whitespace-nowrap">
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Sửa độ khó của ${w.word}`}
                    onClick={() => edit(w)}
                  >
                    <Pencil />
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`AI chấm lại ${w.word}`}
                    title="AI chấm lại"
                    disabled={rescoring !== null}
                    onClick={() => rescore(w.word)}
                  >
                    {rescoring === w.word ? <Spinner /> : <Sparkles />}
                  </Button>
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                  Không có từ nào khớp bộ lọc.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="sm:max-w-sm">
          {editing && (
            <form method="post" onSubmit={save} className="grid gap-4">
              <DialogHeader>
                <DialogTitle>Độ khó của “{editing.word}”</DialogTitle>
                <DialogDescription>
                  Giá trị sửa tay được giữ, AI không chấm đè. Áp dụng cho thẻ chưa học của mọi
                  người.
                </DialogDescription>
              </DialogHeader>
              <Field>
                <FieldLabel htmlFor="word-score">Độ khó (1–10)</FieldLabel>
                <SelectField
                  id="word-score"
                  value={score}
                  onValueChange={setScore}
                  options={SCORE_OPTIONS}
                />
                <FieldDescription>Hệ số dễ ban đầu = 2,5 − 0,1 × (độ khó − 5)</FieldDescription>
              </Field>
              <Field>
                <FieldLabel htmlFor="word-level">Trình độ CEFR</FieldLabel>
                <SelectField
                  id="word-level"
                  value={level}
                  onValueChange={setLevel}
                  options={LEVEL_OPTIONS}
                  emptyLabel="Không rõ"
                />
              </Field>
              <FormAlert message={error} />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                  Hủy
                </Button>
                <SubmitButton submitting={submitting}>Lưu</SubmitButton>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
