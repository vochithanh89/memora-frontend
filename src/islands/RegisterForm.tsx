import { MailCheck } from 'lucide-react'
import { useState } from 'react'
import {
  AuthHeader,
  AuthStatus,
  GoogleButton,
  OrDivider,
  ResendVerificationButton,
} from '@/components/form/auth-parts'
import { FormAlert, PasswordField, SubmitButton, TextField } from '@/components/form/form-parts'
import { FieldGroup } from '@/components/ui/field'
import { api } from '@/lib/api'
import { useForm } from '@/lib/use-form'
import { registerSchema } from '@/lib/validation'

export default function RegisterForm({ next }: { next: string }) {
  const form = useForm(registerSchema, { name: '', email: '', password: '' })
  // Đăng ký xong chưa đăng nhập: chờ người dùng bấm link trong email.
  const [sentTo, setSentTo] = useState<string | null>(null)

  const onSubmit = form.handleSubmit(async (data) => {
    await api('/v1/auth/register', {
      method: 'POST',
      // Múi giờ của thiết bị làm mặc định; đổi được ở trang Hồ sơ.
      body: { ...data, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone },
    })
    setSentTo(data.email)
  })

  const loginHref = next === '/dashboard' ? '/login' : `/login?next=${encodeURIComponent(next)}`

  if (sentTo) {
    return (
      <AuthStatus
        icon={<MailCheck />}
        title="Kiểm tra hộp thư của bạn"
        description={
          <>
            Chúng tôi đã gửi link xác thực tới <b className="text-foreground">{sentTo}</b>. Bấm vào
            link để kích hoạt tài khoản — link có hiệu lực trong 24 giờ.
          </>
        }
      >
        <ResendVerificationButton email={sentTo} startWithCooldown />
        <p className="text-sm text-muted-foreground">
          Không thấy email? Kiểm tra mục Spam, hoặc{' '}
          <button
            type="button"
            className="font-medium text-primary hover:underline"
            onClick={() => setSentTo(null)}
          >
            đăng ký bằng email khác
          </button>
          .
        </p>
      </AuthStatus>
    )
  }

  return (
    <div>
      <AuthHeader
        title="Tạo tài khoản"
        description="Miễn phí. Tạo bộ từ vựng đầu tiên chỉ sau vài giây."
      />

      <FieldGroup className="gap-5">
        <GoogleButton next={next} label="Đăng ký với Google" />
        <OrDivider />

        <form method="post" noValidate onSubmit={onSubmit}>
          <FieldGroup className="gap-5">
            <FormAlert message={form.formError} />
            <TextField
              label="Tên hiển thị"
              autoComplete="name"
              placeholder="Nguyễn Văn A"
              error={form.errors.name}
              {...form.field('name')}
            />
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
              autoComplete="new-password"
              placeholder="Ít nhất 8 ký tự"
              error={form.errors.password}
              {...form.field('password')}
            />
            <SubmitButton size="lg" submitting={form.submitting} className="w-full">
              Tạo tài khoản
            </SubmitButton>
          </FieldGroup>
        </form>

        <p className="text-center text-sm text-muted-foreground">
          Đã có tài khoản?{' '}
          <a href={loginHref} className="font-semibold text-primary hover:underline">
            Đăng nhập
          </a>
        </p>
      </FieldGroup>
    </div>
  )
}
