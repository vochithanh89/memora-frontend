import { useState } from 'react'
import {
  AuthHeader,
  GoogleButton,
  OrDivider,
  ResendVerificationButton,
} from '@/components/form/auth-parts'
import {
  FormAlert,
  FormNotice,
  PasswordField,
  SubmitButton,
  TextField,
} from '@/components/form/form-parts'
import { FieldGroup } from '@/components/ui/field'
import { api, ApiError } from '@/lib/api'
import { useForm } from '@/lib/use-form'
import { loginSchema } from '@/lib/validation'

type Props = {
  next: string
  /** Lỗi truyền qua URL (vd `/login?error=google_failed`), đã đổi sang tiếng Việt */
  initialError?: string
  /** Thông báo thành công (vd sau khi đặt lại mật khẩu) */
  notice?: string
}

export default function LoginForm({ next, initialError, notice }: Props) {
  const form = useForm(loginSchema, { email: '', password: '' })
  const [redirecting, setRedirecting] = useState(false)
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null)

  const onSubmit = form.handleSubmit(async (data) => {
    setUnverifiedEmail(null)
    try {
      await api('/v1/auth/login', { method: 'POST', body: data })
    } catch (err) {
      if (err instanceof ApiError && err.code === 'email_not_verified') {
        setUnverifiedEmail(data.email)
      }
      throw err
    }
    setRedirecting(true)
    // Điều hướng thật (không phải client-side) để middleware SSR đọc cookie mới.
    window.location.assign(next)
  })

  const withNext = (path: string) =>
    next === '/dashboard' ? path : `${path}?next=${encodeURIComponent(next)}`

  return (
    <div>
      <AuthHeader
        title="Chào mừng trở lại 👋"
        description="Đăng nhập để tiếp tục ôn tập từ vựng."
      />

      <FieldGroup className="gap-5">
        {notice && <FormNotice message={notice} />}
        <FormAlert message={form.formError ?? initialError ?? null} />
        {unverifiedEmail && (
          <div className="flex flex-col gap-3 rounded-xl bg-muted/60 p-4 text-sm">
            <p className="text-muted-foreground">
              Chúng tôi đã gửi link xác thực tới{' '}
              <b className="text-foreground">{unverifiedEmail}</b>. Không thấy email? Kiểm tra mục
              Spam hoặc gửi lại.
            </p>
            <ResendVerificationButton email={unverifiedEmail} />
          </div>
        )}

        <GoogleButton next={next} />
        <OrDivider />

        <form method="post" noValidate onSubmit={onSubmit}>
          <FieldGroup className="gap-5">
            <TextField
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="ban@example.com"
              error={form.errors.email}
              {...form.field('email')}
            />
            <PasswordField
              label="Mật khẩu"
              autoComplete="current-password"
              placeholder="••••••••"
              error={form.errors.password}
              labelAside={
                <a href="/forgot-password" className="font-medium text-primary hover:underline">
                  Quên mật khẩu?
                </a>
              }
              {...form.field('password')}
            />
            <SubmitButton size="lg" submitting={form.submitting || redirecting} className="w-full">
              Đăng nhập
            </SubmitButton>
          </FieldGroup>
        </form>

        <p className="text-center text-sm text-muted-foreground">
          Chưa có tài khoản?{' '}
          <a href={withNext('/register')} className="font-semibold text-primary hover:underline">
            Đăng ký miễn phí
          </a>
        </p>
      </FieldGroup>
    </div>
  )
}
