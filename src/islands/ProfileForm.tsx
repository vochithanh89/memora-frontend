import { useMemo } from 'react'
import { toast } from 'sonner'
import { FormAlert, SubmitButton, TextField } from '@/components/form/form-parts'
import { SelectField } from '@/components/form/select-field'
import { TimezoneCombobox } from '@/components/form/timezone-combobox'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { api } from '@/lib/api'
import { LEVELS, type User } from '@/lib/types'
import { LEVEL_NAMES } from '@/lib/levels'
import { useForm } from '@/lib/use-form'
import { useHydrated } from '@/lib/use-hydrated'
import { profileSchema } from '@/lib/validation'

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
        <TextField
          label="Tên hiển thị"
          autoComplete="name"
          error={form.errors.name}
          {...form.field('name')}
        />
        <div className="grid gap-6 sm:grid-cols-2">
          <Field data-invalid={form.errors.level ? true : undefined}>
            <FieldLabel htmlFor="level">Trình độ</FieldLabel>
            <SelectField
              field={form.field('level')}
              emptyLabel="Chưa chọn"
              options={LEVELS.map((level) => ({
                value: level,
                label: `${level} — ${LEVEL_NAMES[level]}`,
              }))}
            />
            <FieldDescription>Dùng để gợi ý bộ từ và chọn từ vựng khi AI tạo thẻ.</FieldDescription>
          </Field>
          <TextField
            label="Số thẻ mới mỗi ngày"
            type="number"
            inputMode="numeric"
            min={1}
            max={200}
            description="Số từ chưa học được đưa vào phiên học mỗi ngày (1–200)."
            error={form.errors.dailyNewLimit}
            {...form.field('dailyNewLimit')}
          />
        </div>
        <Field data-invalid={form.errors.timezone ? true : undefined}>
          <FieldLabel htmlFor="timezone">Múi giờ</FieldLabel>
          <div className="flex flex-col gap-2 sm:flex-row">
            <TimezoneCombobox field={timezoneField} timezones={timezones} />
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
