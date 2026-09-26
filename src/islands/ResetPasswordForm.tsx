import { LinkIcon } from 'lucide-react'
import { AuthHeader, AuthStatus } from '@/components/form/auth-parts'
import { FormAlert, PasswordField, SubmitButton } from '@/components/form/form-parts'
import { buttonVariants } from '@/components/ui/button'
import { FieldGroup } from '@/components/ui/field'
import { api } from '@/lib/api'
import { useForm } from '@/lib/use-form'
import { resetPasswordSchema } from '@/lib/validation'

export default function ResetPasswordForm({ token }: { token: string | null }) {
  const form = useForm(resetPasswordSchema, { newPassword: '', confirmPassword: '' })

  const onSubmit = form.handleSubmit(async ({ newPassword }) => {
    await api('/v1/auth/reset-password', { method: 'POST', body: { token, password: newPassword } })
    window.location.replace('/login?reset=1')
  })

  if (!token) {
    return (
      <AuthStatus
        icon={<LinkIcon />}
        tone="destructive"
        title="Liên kết không hợp lệ"
        description="Liên kết đặt lại mật khẩu bị thiếu hoặc sai. Hãy yêu cầu một link mới."
      >
        <a href="/forgot-password" className={buttonVariants({ size: 'lg', className: 'w-full' })}>
          Gửi lại link
        </a>
      </AuthStatus>
    )
  }

  return (
    <div>
      <AuthHeader
        title="Đặt mật khẩu mới"
        description="Sau khi đổi, bạn sẽ bị đăng xuất khỏi mọi thiết bị và cần đăng nhập lại."
      />
      <form method="post" noValidate onSubmit={onSubmit}>
        <FieldGroup className="gap-5">
          <FormAlert message={form.formError} />
          {form.formError && (
            <a href="/forgot-password" className="-mt-2 text-sm text-primary hover:underline">
              Yêu cầu link mới
            </a>
          )}
          <PasswordField
            label="Mật khẩu mới"
            autoComplete="new-password"
            placeholder="Ít nhất 8 ký tự"
            error={form.errors.newPassword}
            {...form.field('newPassword')}
          />
          <PasswordField
            label="Nhập lại mật khẩu mới"
            autoComplete="new-password"
            error={form.errors.confirmPassword}
            {...form.field('confirmPassword')}
          />
          <SubmitButton size="lg" submitting={form.submitting} className="w-full">
            Đặt mật khẩu mới
          </SubmitButton>
        </FieldGroup>
      </form>
    </div>
  )
}
