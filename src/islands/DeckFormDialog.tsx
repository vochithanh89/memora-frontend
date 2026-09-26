import { Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { FormAlert, SubmitButton, TextField } from '@/components/form/form-parts'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import { api } from '@/lib/api'
import type { Deck } from '@/lib/types'
import { useForm } from '@/lib/use-form'
import { DECK_LANGUAGES, deckSchema } from '@/lib/validation'

type Props = {
  /** Có `deck` là sửa, không có là tạo mới */
  deck?: Pick<Deck, 'id' | 'title' | 'description' | 'language'>
}

export default function DeckFormDialog({ deck }: Props) {
  const [open, setOpen] = useState(false)
  const isEdit = !!deck
  const initial = {
    title: deck?.title ?? '',
    description: deck?.description ?? '',
    language: deck?.language ?? 'en',
  }
  const form = useForm(deckSchema, initial)

  const onSubmit = form.handleSubmit(async (data) => {
    if (isEdit) {
      await api(`/v1/decks/${deck.id}`, { method: 'PATCH', body: data })
      toast.success('Đã lưu bộ từ vựng')
      window.location.reload()
    } else {
      const res = await api<{ deck: Deck }>('/v1/decks', { method: 'POST', body: data })
      window.location.assign(`/decks/${res.deck.id}`)
    }
  })

  const changeOpen = (next: boolean) => {
    setOpen(next)
    if (next) form.reset(initial)
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger asChild>
        {isEdit ? (
          <Button variant="outline">
            <Pencil /> Sửa
          </Button>
        ) : (
          <Button>
            <Plus /> Tạo bộ từ
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Sửa bộ từ vựng' : 'Tạo bộ từ vựng'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Đổi tên, mô tả hoặc ngôn ngữ phát âm.'
              : 'Gom các từ theo chủ đề, giáo trình hoặc kỳ thi.'}
          </DialogDescription>
        </DialogHeader>
        <form method="post" noValidate onSubmit={onSubmit}>
          <FieldGroup>
            <FormAlert message={form.formError} />
            <TextField
              label="Tên bộ từ"
              placeholder="Ví dụ: IELTS Writing Task 2"
              autoFocus
              error={form.errors.title}
              {...form.field('title')}
            />
            <Field data-invalid={form.errors.description ? true : undefined}>
              <FieldLabel htmlFor="description">Mô tả (không bắt buộc)</FieldLabel>
              <Textarea rows={3} placeholder="Bộ từ này dùng để…" {...form.field('description')} />
              <FieldError>{form.errors.description}</FieldError>
            </Field>
            <Field>
              <FieldLabel htmlFor="language">Giọng phát âm</FieldLabel>
              <NativeSelect className="w-full" {...form.field('language')}>
                {DECK_LANGUAGES.map((l) => (
                  <NativeSelectOption key={l.value} value={l.value}>
                    {l.label}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Hủy
              </Button>
              <SubmitButton submitting={form.submitting}>
                {isEdit ? 'Lưu thay đổi' : 'Tạo bộ từ'}
              </SubmitButton>
            </DialogFooter>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  )
}
