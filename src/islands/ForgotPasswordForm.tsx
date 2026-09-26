import { ArrowLeft, MailCheck } from 'lucide-react'
import { useState } from 'react'
import { AuthHeader, AuthStatus } from '@/components/form/auth-parts'
import { FormAlert, SubmitButton, TextField } from '@/components/form/form-parts'
import { buttonVariants } from '@/components/ui/button'
import { FieldGroup } from '@/components/ui/field'
import { api } from '@/lib/api'
import { useForm } from '@/lib/use-form'
import { forgotPasswordSchema } from '@/lib/validation'

const backToLogin = (
  <a
    href="/login"
    className={buttonVariants({ variant: 'ghost', className: 'mx-auto text-muted-foreground' })}
  >
    <ArrowLeft /> Quay lại đăng nhập
  </a>
)

export default function ForgotPasswordForm() {
  const form = useForm(forgotPasswordSchema, { email: '' })
  const [sentTo, setSentTo] = useState<string | null>(null)

  const onSubmit = form.handleSubmit(async ({ email }) => {
    await api('/v1/auth/forgot-password', { method: 'POST', body: { email } })
    setSentTo(email)
  })

  if (sentTo) {
    return (
      <AuthStatus
        icon={<MailCheck />}
        title="Kiểm tra hộp thư của bạn"
        // API không cho biết email có tồn tại hay không, giao diện cũng vậy.
        description={
          <>
            Nếu <b className="text-foreground">{sentTo}</b> đã đăng ký Memora, bạn sẽ nhận được link
            đặt lại mật khẩu trong vài phút. Link có hiệu lực trong 1 giờ.
          </>
        }
      >
        {backToLogin}
      </AuthStatus>
    )
  }

  return (
    <div>
      <AuthHeader
        title="Quên mật khẩu?"
        description="Đừng lo. Nhập email đã đăng ký, chúng tôi sẽ gửi link để bạn đặt mật khẩu mới."
      />
      <form method="post" noValidate onSubmit={onSubmit}>
        <FieldGroup className="gap-5">
          <FormAlert message={form.formError} />
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="ban@example.com"
            error={form.errors.email}
            {...form.field('email')}
          />
          <SubmitButton size="lg" submitting={form.submitting} className="w-full">
            Gửi link đặt lại mật khẩu
          </SubmitButton>
          {backToLogin}
        </FieldGroup>
      </form>
    </div>
  )
}
