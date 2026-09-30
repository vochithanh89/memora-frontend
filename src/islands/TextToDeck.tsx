import { ArrowLeft, Sparkles } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { FormAlert, SubmitButton, TextField } from '@/components/form/form-parts'
import { SelectField } from '@/components/form/select-field'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { api } from '@/lib/api'
import { errorMessage } from '@/lib/errors'
import { LEVEL_NAMES } from '@/lib/levels'
import { PARTS_OF_SPEECH } from '@/lib/part-of-speech'
import { LEVELS, type AiCard, type AiQuota, type Deck, type Level } from '@/lib/types'
import { cardSchema } from '@/lib/validation'

const MAX_CHARS = 5000
const MIN_CHARS = 20

type Item = AiCard & { selected: boolean }

const POS_OPTIONS = PARTS_OF_SPEECH.map(({ value, label }) => ({
  value,
  label: `${value} · ${label}`,
}))

/**
 * Tạo bộ từ từ một đoạn văn bản bằng AI (F6): dán văn bản → AI chọn từ đáng học theo trình độ →
 * xem trước, sửa, bỏ chọn → lưu thành bộ từ mới.
 */
export default function TextToDeck({ defaultLevel }: { defaultLevel: Level }) {
  const [text, setText] = useState('')
  const [level, setLevel] = useState<Level>(defaultLevel)
  const [quota, setQuota] = useState<AiQuota | null>(null)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [items, setItems] = useState<Item[] | null>(null)

  useEffect(() => {
    api<AiQuota>('/v1/ai/quota')
      .then(setQuota)
      .catch(() => setQuota(null))
  }, [])

  const tooShort = text.trim().length < MIN_CHARS

  const extract = async (e: FormEvent) => {
    e.preventDefault()
    if (tooShort || text.length > MAX_CHARS) return
    setError(null)
    setLoading(true)
    try {
      const res = await api<{ title: string; cards: AiCard[]; quota: AiQuota }>(
        '/v1/ai/text-to-deck',
        { method: 'POST', body: { text, level } },
      )
      setQuota(res.quota)
      if (res.cards.length === 0) {
        setError(
          'AI không tìm thấy từ nào đáng học trong đoạn này. Thử đoạn dài hơn hoặc đổi trình độ.',
        )
        return
      }
      setTitle(res.title)
      setItems(res.cards.map((card) => ({ ...card, selected: true })))
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const update = (index: number, patch: Partial<Item>) =>
    setItems((prev) => prev && prev.map((item, i) => (i === index ? { ...item, ...patch } : item)))

  const selected = items?.filter((i) => i.selected) ?? []

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!title.trim()) return setError('Vui lòng nhập tên bộ từ.')
    if (selected.length === 0) return setError('Chọn ít nhất một từ.')

    const cards = []
    for (const item of selected) {
      const parsed = cardSchema.safeParse(item)
      if (!parsed.success) {
        return setError(
          `Từ “${item.word || '(trống)'}”: ${parsed.error.issues[0]?.message ?? 'chưa hợp lệ'}`,
        )
      }
      cards.push(parsed.data)
    }

    setSaving(true)
    try {
      const { deck } = await api<{ deck: Deck }>('/v1/decks', {
        method: 'POST',
        body: { title: title.trim(), description: 'Tạo bằng AI từ văn bản' },
      })
      await api(`/v1/decks/${deck.id}/cards`, { method: 'POST', body: { cards } })
      window.location.assign(`/decks/${deck.id}`)
    } catch (err) {
      setError(errorMessage(err))
      setSaving(false)
    }
  }

  const quotaNote = quota && (
    <span className={quota.remaining === 0 ? 'text-destructive' : undefined}>
      Còn {quota.remaining}/{quota.limit} lượt AI hôm nay.
    </span>
  )

  // --- Bước 1: dán văn bản ---
  if (!items) {
    return (
      <form method="post" noValidate onSubmit={extract} className="max-w-3xl">
        <FieldGroup>
          <FormAlert message={error} />
          <Field>
            <div className="flex items-center justify-between gap-2">
              <FieldLabel htmlFor="text">Đoạn văn bản tiếng Anh</FieldLabel>
              <span
                className={`text-xs tabular-nums ${text.length > MAX_CHARS ? 'text-destructive' : 'text-muted-foreground'}`}
              >
                {text.length.toLocaleString('vi-VN')}/{MAX_CHARS.toLocaleString('vi-VN')}
              </span>
            </div>
            <Textarea
              id="text"
              rows={10}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Dán một bài báo, đoạn hội thoại, lời bài hát… AI sẽ chọn các từ đáng học."
              aria-invalid={text.length > MAX_CHARS || undefined}
            />
            <FieldDescription>
              Tối đa {MAX_CHARS.toLocaleString('vi-VN')} ký tự. AI chọn tối đa 30 từ, bạn xem lại và
              sửa trước khi lưu.
            </FieldDescription>
          </Field>
          <Field className="sm:max-w-xs">
            <FieldLabel htmlFor="level">Trình độ của bạn</FieldLabel>
            <SelectField
              id="level"
              value={level}
              onValueChange={(v) => setLevel(v as Level)}
              options={LEVELS.map((l) => ({ value: l, label: `${l} — ${LEVEL_NAMES[l]}` }))}
            />
            <FieldDescription>Chọn từ ở mức này hoặc cao hơn một chút.</FieldDescription>
          </Field>
          <div className="flex flex-wrap items-center gap-3">
            <SubmitButton submitting={loading} disabled={tooShort || text.length > MAX_CHARS}>
              {!loading && <Sparkles />}
              {loading ? 'AI đang đọc văn bản…' : 'Tìm từ vựng bằng AI'}
            </SubmitButton>
            <span className="text-sm text-muted-foreground">
              {loading ? 'Thường mất 5–10 giây, văn bản dài có thể lâu hơn.' : quotaNote}
            </span>
          </div>
        </FieldGroup>
      </form>
    )
  }

  // --- Bước 2: xem trước, sửa, chọn từ ---
  return (
    <form method="post" noValidate onSubmit={save} className="max-w-4xl">
      <FieldGroup>
        <FormAlert message={error} />
        <TextField
          label="Tên bộ từ"
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="sm:max-w-md"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm">
            Đã chọn <strong>{selected.length}</strong>/{items.length} từ
          </p>
          <div className="flex gap-1">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setItems(items.map((i) => ({ ...i, selected: true })))}
            >
              Chọn tất cả
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setItems(items.map((i) => ({ ...i, selected: false })))}
            >
              Bỏ chọn tất cả
            </Button>
          </div>
        </div>

        <ul className="grid gap-3">
          {items.map((item, index) => (
            <li
              key={index}
              className={`grid gap-2 rounded-xl border bg-card p-3 transition-opacity sm:p-4 ${item.selected ? '' : 'opacity-50'}`}
            >
              <div className="flex items-center gap-3">
                <Checkbox
                  checked={item.selected}
                  onCheckedChange={(checked) => update(index, { selected: checked === true })}
                  aria-label={`Chọn từ ${item.word}`}
                />
                <Input
                  value={item.word}
                  onChange={(e) => update(index, { word: e.target.value })}
                  aria-label="Từ"
                  className="font-semibold"
                />
                <div className="w-44 shrink-0">
                  <SelectField
                    value={item.partOfSpeech}
                    onValueChange={(v) => update(index, { partOfSpeech: v })}
                    emptyLabel="Không chọn"
                    options={POS_OPTIONS}
                  />
                </div>
              </div>
              <div className="grid gap-2 sm:grid-cols-[2fr_1fr] sm:pl-7">
                <Input
                  value={item.meaning}
                  onChange={(e) => update(index, { meaning: e.target.value })}
                  aria-label={`Nghĩa của ${item.word}`}
                  placeholder="Nghĩa"
                />
                <Input
                  value={item.ipa}
                  onChange={(e) => update(index, { ipa: e.target.value })}
                  aria-label={`Phiên âm của ${item.word}`}
                  placeholder="Phiên âm"
                />
                <Input
                  value={item.example}
                  onChange={(e) => update(index, { example: e.target.value })}
                  aria-label={`Ví dụ của ${item.word}`}
                  placeholder="Ví dụ"
                  className="italic sm:col-span-2"
                />
              </div>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" variant="outline" onClick={() => setItems(null)}>
            <ArrowLeft /> Sửa văn bản
          </Button>
          <SubmitButton submitting={saving} disabled={selected.length === 0}>
            Tạo bộ từ ({selected.length} từ)
          </SubmitButton>
        </div>
      </FieldGroup>
    </form>
  )
}
