import { toast } from 'sonner'
import { FormAlert, PasswordField, SubmitButton } from '@/components/form/form-parts'
import { FieldGroup } from '@/components/ui/field'
import { api } from '@/lib/api'
import { useForm } from '@/lib/use-form'
import { passwordChangeSchema, passwordSetSchema } from '@/lib/validation'

/** `hasPassword = false`: tài khoản tạo bằng Google, đặt mật khẩu lần đầu (không cần mật khẩu cũ). */
export default function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  return hasPassword ? <ChangePassword /> : <SetFirstPassword />
}

const CHANGE_EMPTY = { currentPassword: '', newPassword: '', confirmPassword: '' }

function ChangePassword() {
  const form = useForm(passwordChangeSchema, CHANGE_EMPTY)

  const onSubmit = form.handleSubmit(async ({ currentPassword, newPassword }) => {
    await api('/v1/me/password', { method: 'POST', body: { currentPassword, newPassword } })
    form.reset(CHANGE_EMPTY)
    toast.success('Đã đổi mật khẩu', { description: 'Các thiết bị khác đã được đăng xuất.' })
  })

  return (
    <form method="post" noValidate onSubmit={onSubmit}>
      <FieldGroup>
        <FormAlert message={form.formError} />
        <PasswordField
          label="Mật khẩu hiện tại"
          autoComplete="current-password"
          error={form.errors.currentPassword}
          description={
            <a href="/forgot-password" className="text-primary hover:underline">
              Quên mật khẩu hiện tại?
            </a>
          }
          {...form.field('currentPassword')}
        />
        <NewPasswordFields form={form} />
        <div>
          <SubmitButton submitting={form.submitting}>Đổi mật khẩu</SubmitButton>
        </div>
      </FieldGroup>
    </form>
  )
}

function SetFirstPassword() {
  const form = useForm(passwordSetSchema, { newPassword: '', confirmPassword: '' })

  const onSubmit = form.handleSubmit(async ({ newPassword }) => {
    await api('/v1/me/password', { method: 'POST', body: { newPassword } })
    toast.success('Đã đặt mật khẩu', {
      description: 'Từ giờ bạn có thể đăng nhập bằng email và mật khẩu.',
    })
    // Tải lại để trang chuyển sang form "Đổi mật khẩu"
    setTimeout(() => window.location.reload(), 1200)
  })

  return (
    <form method="post" noValidate onSubmit={onSubmit}>
      <FieldGroup>
        <p className="text-sm text-muted-foreground">
          Tài khoản của bạn đang đăng nhập bằng Google. Đặt mật khẩu để có thể đăng nhập bằng email.
        </p>
        <FormAlert message={form.formError} />
        <NewPasswordFields form={form} />
        <div>
          <SubmitButton submitting={form.submitting}>Đặt mật khẩu</SubmitButton>
        </div>
      </FieldGroup>
    </form>
  )
}

type PasswordForm = {
  errors: Record<string, string>
  field: ReturnType<typeof useForm>['field']
}

function NewPasswordFields({ form }: { form: PasswordForm }) {
  return (
    <>
      <PasswordField
        label="Mật khẩu mới"
        autoComplete="new-password"
        description="Ít nhất 8 ký tự."
        error={form.errors.newPassword}
        {...form.field('newPassword')}
      />
      <PasswordField
        label="Nhập lại mật khẩu mới"
        autoComplete="new-password"
        error={form.errors.confirmPassword}
        {...form.field('confirmPassword')}
      />
    </>
  )
}
