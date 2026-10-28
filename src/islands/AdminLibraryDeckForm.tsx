import { navigate } from 'astro:transitions/client'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { FormAlert, SubmitButton, TextField } from '@/components/form/form-parts'
import { SelectField } from '@/components/form/select-field'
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
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { AdminLibraryDeck } from '@/lib/admin-types'
import { api, ApiError } from '@/lib/api'
import { errorMessage, notifyError } from '@/lib/errors'
import { LEVEL_NAMES } from '@/lib/levels'
import { AGE_GROUP_LABELS, INTERESTS } from '@/lib/onboarding'
import { AGE_GROUPS, LEVELS, type AgeGroup, type Level } from '@/lib/types'
import { DECK_LANGUAGES } from '@/lib/validation'

type Props = {
  /** Có `deck`: nút Sửa + Xóa; không có: nút Tạo bộ từ */
  deck?: AdminLibraryDeck
}

type Values = {
  title: string
  slug: string
  description: string
  level: Level
  topic: string
  interests: string[]
  ageGroups: AgeGroup[]
  language: string
  isPublished: boolean
}

const EMPTY: Values = {
  title: '',
  slug: '',
  description: '',
  level: 'A1',
  topic: '',
  interests: [],
  ageGroups: ['adults'],
  language: 'en',
  // Bộ mới mặc định ẩn: thêm từ xong mới xuất bản
  isPublished: false,
}

/** "Đồ ăn & Thức uống" → "do-an-thuc-uong" */
const toSlug = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)

/**
 * Tạo / sửa / xóa bộ từ thư viện (F18, trang quản trị). Thêm xong thì mở trang chi tiết để thêm
 * từ; sửa xong thì tải lại phần SSR.
 */
export default function AdminLibraryDeckForm({ deck }: Props) {
  const isEdit = !!deck
  const initial: Values = deck
    ? {
        title: deck.title,
        slug: deck.slug,
        description: deck.description,
        level: deck.level,
        topic: deck.topic,
        interests: deck.interests,
        ageGroups: deck.ageGroups,
        language: deck.language,
        isPublished: deck.isPublished,
      }
    : EMPTY
  const [open, setOpen] = useState(false)
  const [values, setValues] = useState<Values>(initial)
  // Slug tự sinh từ tên cho tới khi người dùng sửa tay
  const [slugEdited, setSlugEdited] = useState(isEdit)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const set = <K extends keyof Values>(key: K, value: Values[K]) =>
    setValues((v) => ({ ...v, [key]: value }))
  const toggle = <T extends string>(list: T[], value: T) =>
    list.includes(value) ? list.filter((v) => v !== value) : [...list, value]

  const show = () => {
    setValues(initial)
    setSlugEdited(isEdit)
    setErrors({})
    setFormError(null)
    setOpen(true)
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setErrors({})
    setFormError(null)
    try {
      if (isEdit) {
        await api(`/v1/admin/library/${deck.id}`, { method: 'PATCH', body: values })
        toast.success('Đã lưu bộ từ')
        setOpen(false)
        await navigate(location.pathname, { history: 'replace' })
      } else {
        const res = await api<{ deck: AdminLibraryDeck }>('/v1/admin/library', {
          method: 'POST',
          body: values,
        })
        toast.success('Đã tạo bộ từ, thêm từ rồi xuất bản')
        await navigate(`/admin/library/${res.deck.id}`)
      }
    } catch (err) {
      if (err instanceof ApiError && err.code === 'validation_error') setErrors(err.fields)
      if (err instanceof ApiError && err.code === 'slug_taken') {
        setErrors({ slug: 'Slug này đã được dùng' })
      } else setFormError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const remove = async () => {
    try {
      await api(`/v1/admin/library/${deck!.id}`, { method: 'DELETE' })
      toast.success('Đã xóa bộ từ khỏi thư viện')
      await navigate('/admin/library')
    } catch (err) {
      notifyError(err)
    }
  }

  return (
    <>
      {isEdit ? (
        <div className="flex gap-2">
          <Button variant="outline" onClick={show}>
            <Pencil /> Sửa
          </Button>
          <Button
            variant="outline"
            className="text-destructive hover:text-destructive"
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 /> Xóa
          </Button>
        </div>
      ) : (
        <Button onClick={show}>
          <Plus /> Tạo bộ từ
        </Button>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
          <form method="post" onSubmit={onSubmit} className="grid gap-4">
            <DialogHeader>
              <DialogTitle>{isEdit ? 'Sửa bộ từ thư viện' : 'Tạo bộ từ thư viện'}</DialogTitle>
              <DialogDescription>
                Bộ ẩn không hiện với người học. Người đã thêm bộ này giữ nguyên bản sao của họ.
              </DialogDescription>
            </DialogHeader>

            <TextField
              id="lib-title"
              label="Tên bộ từ"
              value={values.title}
              onChange={(e) => {
                set('title', e.target.value)
                if (!slugEdited) set('slug', toSlug(e.target.value))
              }}
              error={errors.title}
              maxLength={120}
            />
            <TextField
              id="lib-slug"
              label="Slug"
              value={values.slug}
              onChange={(e) => {
                setSlugEdited(true)
                set('slug', e.target.value)
              }}
              error={errors.slug}
              description="Khóa ổn định: chữ thường, số và dấu gạch ngang."
              className="font-mono"
            />
            <Field data-invalid={errors.description ? true : undefined}>
              <FieldLabel htmlFor="lib-description">Mô tả</FieldLabel>
              <Textarea
                id="lib-description"
                value={values.description}
                onChange={(e) => set('description', e.target.value)}
                maxLength={500}
                rows={2}
              />
              <FieldError>{errors.description}</FieldError>
            </Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field>
                <FieldLabel htmlFor="lib-level">Trình độ</FieldLabel>
                <SelectField
                  id="lib-level"
                  value={values.level}
                  onValueChange={(v) => set('level', v as Level)}
                  options={LEVELS.map((l) => ({ value: l, label: `${l} · ${LEVEL_NAMES[l]}` }))}
                />
              </Field>
              <TextField
                id="lib-topic"
                label="Chủ đề"
                value={values.topic}
                onChange={(e) => set('topic', e.target.value)}
                error={errors.topic}
                maxLength={80}
              />
              <Field>
                <FieldLabel htmlFor="lib-language">Giọng</FieldLabel>
                <SelectField
                  id="lib-language"
                  value={values.language}
                  onValueChange={(v) => set('language', v)}
                  options={DECK_LANGUAGES}
                />
              </Field>
            </div>

            <fieldset className="grid gap-2">
              <legend className="mb-1 text-sm font-medium">Nhóm tuổi</legend>
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                {AGE_GROUPS.map((group) => (
                  <Label key={group} className="font-normal">
                    <Checkbox
                      checked={values.ageGroups.includes(group)}
                      onCheckedChange={() => set('ageGroups', toggle(values.ageGroups, group))}
                    />
                    {AGE_GROUP_LABELS[group].label}
                  </Label>
                ))}
              </div>
              {errors.ageGroups && <p className="text-sm text-destructive">{errors.ageGroups}</p>}
            </fieldset>

            <fieldset className="grid gap-2">
              <legend className="mb-1 text-sm font-medium">Chủ đề quan tâm (để gợi ý)</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {Object.entries(INTERESTS).map(([code, label]) => (
                  <Label key={code} className="font-normal">
                    <Checkbox
                      checked={values.interests.includes(code)}
                      onCheckedChange={() => set('interests', toggle(values.interests, code))}
                    />
                    {label}
                  </Label>
                ))}
              </div>
              {errors.interests && <p className="text-sm text-destructive">{errors.interests}</p>}
            </fieldset>

            <Label className="font-normal">
              <Checkbox
                checked={values.isPublished}
                onCheckedChange={(checked) => set('isPublished', checked === true)}
              />
              Xuất bản (hiện trong thư viện của người học)
            </Label>

            <FormAlert message={formError} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Hủy
              </Button>
              <SubmitButton submitting={submitting}>{isEdit ? 'Lưu' : 'Tạo bộ từ'}</SubmitButton>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {isEdit && (
        <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
          <AlertDialogContent size="sm">
            <AlertDialogHeader>
              <AlertDialogTitle>Xóa “{deck.title}” khỏi thư viện?</AlertDialogTitle>
              <AlertDialogDescription>
                {deck.addCount > 0
                  ? `${deck.addCount} người đã thêm bộ này vẫn giữ bản sao của họ.`
                  : 'Chưa ai thêm bộ này.'}{' '}
                Muốn tạm ẩn thì bỏ chọn "Xuất bản" thay vì xóa.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Hủy</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={remove}>
                Xóa
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </>
  )
}
