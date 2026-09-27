import { MailCheck } from 'lucide-react'
import { useEffect, useState, type MouseEvent, type ReactNode } from 'react'
import { toast } from 'sonner'
import { Button, buttonVariants } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { api } from '@/lib/api'
import { errorMessage } from '@/lib/errors'

/**
 * Link điều hướng thật tới `/api/v1/auth/google/start` (API redirect sang Google).
 * Khi bấm thì gắn thêm múi giờ của thiết bị để dùng cho tài khoản mới.
 */
export function GoogleButton({
  next,
  label = 'Tiếp tục với Google',
}: {
  next: string
  label?: string
}) {
  const href = `/api/v1/auth/google/start?next=${encodeURIComponent(next)}`
  const addTimezone = (e: MouseEvent<HTMLAnchorElement>) => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
    e.currentTarget.href = `${href}&tz=${encodeURIComponent(tz)}`
  }
  return (
    <a
      href={href}
      onClick={addTimezone}
      // Điều hướng thật (API redirect sang Google), không qua ClientRouter; không tải sẵn vì
      // mỗi lần gọi /start đều tạo state OAuth mới.
      data-astro-reload
      data-astro-prefetch="false"
      className={buttonVariants({
        variant: 'outline',
        size: 'lg',
        className: 'w-full bg-background text-sm shadow-xs',
      })}
    >
      <GoogleLogo />
      {label}
    </a>
  )
}

/** Tiêu đề trang auth (form nằm thẳng trên nền, không bọc Card). */
export function AuthHeader({ title, description }: { title: string; description: ReactNode }) {
  return (
    <div className="mb-8 space-y-2">
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      <p className="text-pretty text-muted-foreground">{description}</p>
    </div>
  )
}

/** Màn hình trạng thái (đã gửi email, đang xác thực…): icon lớn ở giữa. */
export function AuthStatus({
  icon,
  tone = 'primary',
  title,
  description,
  children,
}: {
  icon: ReactNode
  tone?: 'primary' | 'success' | 'destructive'
  title: string
  description: ReactNode
  children?: ReactNode
}) {
  const toneClass = {
    primary: 'bg-primary/10 text-primary',
    success: 'bg-success/15 text-success',
    destructive: 'bg-destructive/10 text-destructive',
  }[tone]
  return (
    <div className="text-center">
      <div
        className={`mx-auto mb-6 grid size-16 place-items-center rounded-2xl [&_svg]:size-8 ${toneClass}`}
      >
        {icon}
      </div>
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      <p className="mt-3 text-pretty text-muted-foreground">{description}</p>
      {children && <div className="mt-8 flex flex-col gap-3">{children}</div>}
    </div>
  )
}

function GoogleLogo() {
  // Logo "G" chính thức — màu thương hiệu của Google, không theo theme.
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className="size-4">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
      />
    </svg>
  )
}

export function OrDivider() {
  return (
    <div className="flex items-center gap-3 text-xs text-muted-foreground uppercase">
      <span className="h-px flex-1 bg-border" />
      hoặc
      <span className="h-px flex-1 bg-border" />
    </div>
  )
}

/** Cùng thời gian cooldown với API (EMAIL_COOLDOWN_MS). */
const COOLDOWN_SECONDS = 60

/** Nút gửi lại email xác thực, có đếm ngược để tránh bấm liên tục. */
export function ResendVerificationButton({
  email,
  startWithCooldown = false,
}: {
  email: string
  startWithCooldown?: boolean
}) {
  const [secondsLeft, setSecondsLeft] = useState(startWithCooldown ? COOLDOWN_SECONDS : 0)
  const [pending, setPending] = useState(false)

  useEffect(() => {
    if (secondsLeft <= 0) return
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000)
    return () => clearTimeout(timer)
  }, [secondsLeft])

  const resend = async () => {
    setPending(true)
    try {
      await api('/v1/auth/resend-verification', { method: 'POST', body: { email } })
      toast.success('Đã gửi lại email xác thực', { description: `Kiểm tra hộp thư ${email}.` })
      setSecondsLeft(COOLDOWN_SECONDS)
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setPending(false)
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      className="w-full text-sm"
      onClick={resend}
      disabled={pending || secondsLeft > 0}
    >
      {pending ? <Spinner /> : <MailCheck />}
      {secondsLeft > 0 ? `Gửi lại sau ${secondsLeft}s` : 'Gửi lại email xác thực'}
    </Button>
  )
}
