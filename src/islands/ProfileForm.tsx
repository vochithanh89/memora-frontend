import { useMemo } from 'react'
import { toast } from 'sonner'
import { FormAlert, SubmitButton, TextField } from '@/components/form/form-parts'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { api } from '@/lib/api'
import { LEVELS, type User } from '@/lib/types'
import { useForm } from '@/lib/use-form'
import { useHydrated } from '@/lib/use-hydrated'
import { profileSchema } from '@/lib/validation'

const LEVEL_LABELS: Record<(typeof LEVELS)[number], string> = {
  A1: 'A1 — Mới bắt đầu',
  A2: 'A2 — Sơ cấp',
  B1: 'B1 — Trung cấp',
  B2: 'B2 — Trung cao cấp',
  C1: 'C1 — Cao cấp',
  C2: 'C2 — Thành thạo',
}

export default function ProfileForm({ user }: { user: User }) {
  const form = useForm(profileSchema, {
    name: user.name,
    timezone: user.timezone,
    level: user.level ?? '',
    dailyNewLimit: String(user.dailyNewLimit),
  })
  const timezones = useTimezones(user.timezone)
  const timezoneField = form.field('timezone')

  const onSubmit = form.handleSubmit(async (data) => {
    await api('/v1/me', { method: 'PATCH', body: data })
    toast.success('Đã lưu thay đổi')
  })

  const useDeviceTimezone = () =>
    timezoneField.onChange({ target: { value: Intl.DateTimeFormat().resolvedOptions().timeZone } })

  return (
    <form method="post" noValidate onSubmit={onSubmit}>
      <FieldGroup>
        <FormAlert message={form.formError} />
        <Field>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input id="email" value={user.email} disabled />
        </Field>
        <TextField
          label="Tên hiển thị"
          autoComplete="name"
          error={form.errors.name}
          {...form.field('name')}
        />
        <Field data-invalid={form.errors.level ? true : undefined}>
          <FieldLabel htmlFor="level">Trình độ</FieldLabel>
          <NativeSelect className="w-full" {...form.field('level')}>
            <NativeSelectOption value="">Chưa chọn</NativeSelectOption>
            {LEVELS.map((level) => (
              <NativeSelectOption key={level} value={level}>
                {LEVEL_LABELS[level]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <FieldDescription>Dùng để AI chọn từ vựng phù hợp khi tạo bộ thẻ.</FieldDescription>
        </Field>
        <TextField
          label="Số thẻ mới mỗi ngày"
          type="number"
          inputMode="numeric"
          min={1}
          max={200}
          description="Số thẻ chưa học được đưa vào mỗi phiên học trong ngày (1–200)."
          error={form.errors.dailyNewLimit}
          {...form.field('dailyNewLimit')}
        />
        <Field data-invalid={form.errors.timezone ? true : undefined}>
          <FieldLabel htmlFor="timezone">Múi giờ</FieldLabel>
          <div className="flex flex-col gap-2 sm:flex-row">
            <NativeSelect className="w-full" {...timezoneField}>
              {timezones.map((tz) => (
                <NativeSelectOption key={tz} value={tz}>
                  {tz}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <Button type="button" variant="outline" onClick={useDeviceTimezone}>
              Dùng múi giờ thiết bị
            </Button>
          </div>
          <FieldDescription>
            Quyết định khi nào một ngày học mới bắt đầu (tính streak).
          </FieldDescription>
          <FieldError>{form.errors.timezone}</FieldError>
        </Field>
        <div>
          <SubmitButton submitting={form.submitting}>Lưu thay đổi</SubmitButton>
        </div>
      </FieldGroup>
    </form>
  )
}

/**
 * Danh sách múi giờ chỉ nạp sau khi hydrate: danh sách trên server (workerd) và trình duyệt
 * có thể khác nhau, render thẳng sẽ lệch hydration.
 */
function useTimezones(current: string) {
  const hydrated = useHydrated()
  return useMemo(() => {
    if (!hydrated) return [current]
    const all = Intl.supportedValuesOf('timeZone')
    return all.includes(current) ? all : [current, ...all]
  }, [hydrated, current])
}
