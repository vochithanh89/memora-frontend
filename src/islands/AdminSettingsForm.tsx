import { navigate } from 'astro:transitions/client'
import { useState, type FormEvent, type ReactNode } from 'react'
import { toast } from 'sonner'
import { FormAlert, SubmitButton, TextField } from '@/components/form/form-parts'
import { SelectField } from '@/components/form/select-field'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { AdminSettings } from '@/lib/admin-types'
import { api, ApiError } from '@/lib/api'
import { errorMessage } from '@/lib/errors'

type Props = { initial: AdminSettings }

// Các ô số: hiển thị dạng chuỗi trong form, đổi lại thành số khi gửi
const NUMBER_KEYS = [
  'premiumPriceVnd',
  'premiumDays',
  'trialMinutes',
  'freeDeckLimit',
  'aiDailyLimit',
  'aiInputPricePerMillion',
  'aiOutputPricePerMillion',
] as const
type NumberKey = (typeof NUMBER_KEYS)[number]

const toForm = (s: AdminSettings) => ({
  ...(Object.fromEntries(NUMBER_KEYS.map((k) => [k, String(s[k])])) as Record<NumberKey, string>),
  aiEnabled: s.aiEnabled,
  announcement: s.announcement,
})

/**
 * Cấu hình runtime (F18, đợt 3). Chỉ gửi các giá trị đã đổi; API kiểm tra giới hạn từng ô và ghi
 * nhật ký quản trị (trước / sau).
 */
export default function AdminSettingsForm({ initial }: Props) {
  const [values, setValues] = useState(() => toForm(initial))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const setNumber = (key: NumberKey, value: string) => setValues((v) => ({ ...v, [key]: value }))
  const setAnnouncement = (patch: Partial<AdminSettings['announcement']>) =>
    setValues((v) => ({ ...v, announcement: { ...v.announcement, ...patch } }))

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const patch: Partial<AdminSettings> = {}
    for (const key of NUMBER_KEYS) {
      const n = Number(values[key])
      if (values[key].trim() === '' || Number.isNaN(n)) {
        setErrors({ [key]: 'Vui lòng nhập một số' })
        return
      }
      if (n !== initial[key]) patch[key] = n
    }
    if (values.aiEnabled !== initial.aiEnabled) patch.aiEnabled = values.aiEnabled
    if (JSON.stringify(values.announcement) !== JSON.stringify(initial.announcement)) {
      patch.announcement = { ...values.announcement, message: values.announcement.message.trim() }
    }
    if (Object.keys(patch).length === 0) {
      toast.info('Không có thay đổi nào')
      return
    }

    setSubmitting(true)
    setErrors({})
    setFormError(null)
    try {
      await api('/v1/admin/settings', { method: 'PATCH', body: patch })
      toast.success('Đã lưu cấu hình')
      await navigate(location.pathname, { history: 'replace' })
    } catch (err) {
      if (err instanceof ApiError && err.code === 'validation_error') setErrors(err.fields)
      setFormError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const number = (key: NumberKey, label: string, description: ReactNode, step = '1') => (
    <TextField
      id={`setting-${key}`}
      label={label}
      type="number"
      inputMode="decimal"
      step={step}
      value={values[key]}
      onChange={(e) => setNumber(key, e.target.value)}
      error={errors[key]}
      description={description}
    />
  )

  return (
    <form method="post" onSubmit={onSubmit} className="grid gap-6">
      <Section
        title="Gói Premium"
        description="Giá và số ngày áp dụng cho đơn tạo sau khi lưu; đơn cũ giữ nguyên."
      >
        {number('premiumPriceVnd', 'Giá mỗi lần mua (VND)', '1.000 – 10.000.000')}
        {number('premiumDays', 'Số ngày Premium mỗi lần mua', '1 – 365 ngày')}
      </Section>

      <Section title="Dùng thử và gói miễn phí">
        {number(
          'trialMinutes',
          'Thời gian dùng thử (phút sử dụng)',
          'Áp dụng cho mọi tài khoản chưa mua, kể cả tài khoản cũ (thời gian đã dùng giữ nguyên). 0 = tắt dùng thử.',
        )}
        {number('freeDeckLimit', 'Số bộ từ tối đa của gói miễn phí', '0 – 1.000')}
      </Section>

      <Section title="AI (Gemini)">
        <Label className="font-normal sm:col-span-2">
          <Checkbox
            checked={values.aiEnabled}
            onCheckedChange={(checked) => setValues((v) => ({ ...v, aiEnabled: checked === true }))}
          />
          Bật tính năng AI (điền thẻ, tạo bộ từ, chấm độ khó). Tắt thì người dùng thấy "AI chưa được
          bật".
        </Label>
        {number(
          'aiDailyLimit',
          'Lượt AI mỗi người mỗi ngày',
          'Chỉ tính lượt gọi thành công, không tính kết quả có sẵn',
        )}
        <div className="hidden sm:block" />
        {number(
          'aiInputPricePerMillion',
          'Đơn giá token vào (USD / 1 triệu)',
          'Chỉ để ước tính chi phí ở trang Log AI. 0 = chưa đặt.',
          '0.001',
        )}
        {number(
          'aiOutputPricePerMillion',
          'Đơn giá token ra (USD / 1 triệu)',
          'Xem bảng giá của Google AI.',
          '0.001',
        )}
      </Section>

      <Section
        title="Thông báo cho người dùng"
        description="Hiện ở đầu mọi trang của app và trên trang chủ."
      >
        <Label className="font-normal sm:col-span-2">
          <Checkbox
            checked={values.announcement.active}
            onCheckedChange={(checked) => setAnnouncement({ active: checked === true })}
          />
          Hiện thông báo
        </Label>
        <Field data-invalid={errors.announcement ? true : undefined} className="sm:col-span-2">
          <FieldLabel htmlFor="setting-announcement">Nội dung</FieldLabel>
          <Textarea
            id="setting-announcement"
            value={values.announcement.message}
            onChange={(e) => setAnnouncement({ message: e.target.value })}
            maxLength={300}
            rows={2}
            placeholder="Vd: Memora bảo trì từ 22:00 đến 23:00 hôm nay."
          />
          <FieldDescription>{values.announcement.message.length}/300 ký tự</FieldDescription>
          <FieldError>{errors.announcement}</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="setting-tone">Kiểu</FieldLabel>
          <SelectField
            id="setting-tone"
            value={values.announcement.tone}
            onValueChange={(tone) => setAnnouncement({ tone: tone as 'info' | 'warning' })}
            options={[
              { value: 'info', label: 'Thông tin (xanh)' },
              { value: 'warning', label: 'Cảnh báo (cam)' },
            ]}
          />
        </Field>
      </Section>

      <FormAlert message={formError} />
      <div>
        <SubmitButton submitting={submitting}>Lưu cấu hình</SubmitButton>
      </div>
    </form>
  )
}

function Section({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <fieldset className="grid gap-4 rounded-xl border bg-card p-5 sm:grid-cols-2">
      <legend className="sr-only">{title}</legend>
      <div className="sm:col-span-2">
        <h2 className="font-semibold">{title}</h2>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </fieldset>
  )
}
