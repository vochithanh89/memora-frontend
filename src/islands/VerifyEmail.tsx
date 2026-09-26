import { CircleCheck, CircleX } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { AuthStatus } from '@/components/form/auth-parts'
import { buttonVariants } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { api } from '@/lib/api'
import { errorMessage } from '@/lib/errors'

type Status = { state: 'verifying' } | { state: 'success' } | { state: 'error'; message: string }

/**
 * Gọi API xác thực bằng POST sau khi trang tải xong (không xác thực ngay khi GET trang), để
 * trình quét link của hộp thư không vô tình dùng mất token.
 */
export default function VerifyEmail({ token }: { token: string | null }) {
  const [status, setStatus] = useState<Status>(
    token ? { state: 'verifying' } : { state: 'error', message: 'Liên kết xác thực không hợp lệ.' },
  )
  const started = useRef(false)

  useEffect(() => {
    // StrictMode chạy effect hai lần khi dev; token chỉ dùng được một lần.
    if (!token || started.current) return
    started.current = true
    api('/v1/auth/verify-email', { method: 'POST', body: { token } })
      .then(() => {
        setStatus({ state: 'success' })
        setTimeout(() => window.location.replace('/dashboard'), 1500)
      })
      .catch((err: unknown) => setStatus({ state: 'error', message: errorMessage(err) }))
  }, [token])

  if (status.state === 'verifying') {
    return (
      <AuthStatus
        icon={<Spinner />}
        title="Đang xác thực email…"
        description="Vui lòng đợi trong giây lát."
      />
    )
  }

  if (status.state === 'success') {
    return (
      <AuthStatus
        icon={<CircleCheck />}
        tone="success"
        title="Email đã được xác thực!"
        description="Tài khoản của bạn đã sẵn sàng. Đang chuyển tới trang tổng quan…"
      />
    )
  }

  return (
    <AuthStatus
      icon={<CircleX />}
      tone="destructive"
      title="Không xác thực được email"
      description={`${status.message} Hãy đăng nhập để nhận link xác thực mới.`}
    >
      <a href="/login" className={buttonVariants({ size: 'lg', className: 'w-full' })}>
        Về trang đăng nhập
      </a>
    </AuthStatus>
  )
}
