import { Sparkles } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { FormAlert, SubmitButton, TextField } from '@/components/form/form-parts'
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
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Spinner } from '@/components/ui/spinner'
import { api } from '@/lib/api'
import { notifyError } from '@/lib/errors'
import { PARTS_OF_SPEECH } from '@/lib/part-of-speech'
import type { AiCard, AiQuota, Card, CardFields } from '@/lib/types'
import { useForm } from '@/lib/use-form'
import { cardSchema } from '@/lib/validation'

const EMPTY = { word: '', meaning: '', ipa: '', partOfSpeech: '', example: '' }

/** Thẻ tối thiểu dialog cần (thẻ của người dùng hoặc thẻ thư viện) */
type EditableCard = CardFields & { id: string }

const toValues = (card: EditableCard | null) =>
  card
    ? {
        word: card.word,
        meaning: card.meaning,
        ipa: card.ipa ?? '',
        partOfSpeech: card.partOfSpeech ?? '',
        example: card.example ?? '',
      }
    : EMPTY

type Props<T extends EditableCard> = {
  deckId: string
  /** Ngôn ngữ phát âm của deck (`en` / `en-GB`): AI dùng để chọn phiên âm Anh-Mỹ / Anh-Anh */
  language: string
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Có thẻ là sửa, `null` là thêm mới */
  card: T | null
  onCreated: (cards: T[]) => void
  onUpdated: (card: T) => void
  /**
   * Lưu bằng API khác thay cho API thẻ của người dùng (vd thẻ thư viện ở trang quản trị, F18).
   * Từ bị trùng thì ném ApiError `card_duplicate`.
   */
  saveCard?: (data: CardFields, card: T | null) => Promise<T>
}

/**
 * Thêm / sửa một thẻ. Nơi dùng đổi `key` mỗi lần mở để form khởi tạo lại theo `card`.
 * Chế độ thêm giữ dialog mở sau mỗi lần lưu để nhập liên tục
 * (Enter ở ô bất kỳ là lưu); chế độ sửa lưu xong thì đóng.
 */
export default function CardFormDialog<T extends EditableCard = Card>({
  deckId,
  language,
  open,
  onOpenChange,
  card,
  onCreated,
  onUpdated,
  saveCard,
}: Props<T>) {
  const isEdit = card !== null
  const form = useForm(cardSchema, toValues(card))
  const customPartOfSpeech =
    card?.partOfSpeech && !PARTS_OF_SPEECH.some((p) => p.value === card.partOfSpeech)
      ? card.partOfSpeech
      : null

  // --- Điền bằng AI (F6): điền vào các ô, người dùng sửa lại rồi mới lưu ---
  const [filling, setFilling] = useState(false)
  const fillWithAi = async () => {
    const word = form.values.word?.trim()
    if (!word) {
      toast.error('Nhập từ trước rồi bấm "Điền bằng AI"')
      document.getElementById('word')?.focus()
      return
    }
    setFilling(true)
    try {
      const res = await api<{ card: AiCard; quota: AiQuota }>('/v1/ai/autofill', {
        method: 'POST',
        body: { word, language },
      })
      const { meaning, ipa, partOfSpeech, example } = res.card
      form.reset({ ...form.values, meaning, ipa, partOfSpeech, example })
      toast.success('Đã điền bằng AI, kiểm tra lại trước khi lưu', {
        description: `Còn ${res.quota.remaining}/${res.quota.limit} lượt AI hôm nay.`,
      })
    } catch (err) {
      notifyError(err)
    } finally {
      setFilling(false)
    }
  }

  const onSubmit = form.handleSubmit(async (data) => {
    if (saveCard) {
      const saved = await saveCard(data, card)
      if (isEdit) {
        onUpdated(saved)
        toast.success('Đã lưu thay đổi')
        onOpenChange(false)
      } else {
        onCreated([saved])
        toast.success(`Đã thêm “${data.word}”`)
        form.reset(EMPTY)
        document.getElementById('word')?.focus()
      }
      return
    }

    if (isEdit) {
      const res = await api<{ card: T }>(`/v1/cards/${card.id}`, { method: 'PATCH', body: data })
      onUpdated(res.card)
      toast.success('Đã lưu thay đổi')
      onOpenChange(false)
      return
    }

    const res = await api<{ created: T[]; duplicates: string[] }>(`/v1/decks/${deckId}/cards`, {
      method: 'POST',
      body: data,
    })
    if (res.duplicates.length > 0) {
      toast.error(`“${data.word}” đã có trong bộ từ này`)
      return
    }
    onCreated(res.created)
    toast.success(`Đã thêm “${data.word}”`)
    form.reset(EMPTY)
    // Nhập tiếp từ sau (id do useForm gán theo tên field)
    document.getElementById('word')?.focus()
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? `Sửa “${card.word}”` : 'Thêm từ mới'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Tiến độ học của từ được giữ nguyên.'
              : 'Chỉ cần Từ và Nghĩa. Nhấn Enter để lưu rồi nhập tiếp từ sau.'}
          </DialogDescription>
        </DialogHeader>
        <form method="post" noValidate onSubmit={onSubmit}>
          <FieldGroup>
            <FormAlert message={form.formError} />
            <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
              <TextField
                label="Từ"
                labelAside={
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    className="text-primary"
                    onClick={fillWithAi}
                    disabled={filling}
                  >
                    {filling ? <Spinner /> : <Sparkles />} Điền bằng AI
                  </Button>
                }
                placeholder="serendipity"
                autoFocus
                autoComplete="off"
                error={form.errors.word}
                {...form.field('word')}
              />
              <Field data-invalid={form.errors.partOfSpeech ? true : undefined}>
                <FieldLabel htmlFor="partOfSpeech">Loại từ</FieldLabel>
                <SelectField
                  field={form.field('partOfSpeech')}
                  emptyLabel="Không chọn"
                  options={[
                    ...PARTS_OF_SPEECH.map(({ value, label }) => ({
                      value,
                      label: `${value} · ${label}`,
                    })),
                    // Giá trị cũ ngoài danh sách (nhập từ CSV) vẫn giữ được khi sửa
                    ...(customPartOfSpeech
                      ? [{ value: customPartOfSpeech, label: customPartOfSpeech }]
                      : []),
                  ]}
                />
                <FieldError>{form.errors.partOfSpeech}</FieldError>
              </Field>
            </div>
            <TextField
              label="Nghĩa"
              placeholder="sự tình cờ may mắn"
              autoComplete="off"
              error={form.errors.meaning}
              {...form.field('meaning')}
            />
            <TextField
              label="Phiên âm"
              placeholder="/ˌserənˈdɪpəti/"
              autoComplete="off"
              error={form.errors.ipa}
              {...form.field('ipa')}
            />
            <TextField
              label="Ví dụ"
              placeholder="It was pure serendipity that we met."
              autoComplete="off"
              error={form.errors.example}
              {...form.field('example')}
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                {isEdit ? 'Hủy' : 'Xong'}
              </Button>
              <SubmitButton submitting={form.submitting}>
                {isEdit ? 'Lưu thay đổi' : 'Thêm từ'}
              </SubmitButton>
            </DialogFooter>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  )
}
