import { Crown, Timer } from 'lucide-react'
import { useEffect, useState } from 'react'
import { buttonVariants } from '@/components/ui/button'
import { api } from '@/lib/api'
import { formatCountdown } from '@/lib/plan'

type Props = { initialSeconds: number }

/** Server chỉ tính khoảng giữa hai nhịp gần nhau (≤ 2 phút), tối đa 60 giây mỗi nhịp */
const HEARTBEAT_MS = 30_000

/**
 * Thời gian dùng thử Premium còn lại (F16). Đồng hồ chỉ chạy khi tab đang hiện; mỗi 30 giây gửi
 * heartbeat để server cộng thời gian đã dùng, và lấy số giây còn lại từ server làm chuẩn.
 */
export default function TrialBanner({ initialSeconds }: Props) {
  const [seconds, setSeconds] = useState(initialSeconds)

  useEffect(() => {
    let tick: number | undefined
    let beat: number | undefined

    const heartbeat = () =>
      api<{ trialSecondsLeft: number; isPremium: boolean }>('/v1/me/trial/heartbeat', {
        method: 'POST',
      })
        .then((r) => setSeconds(r.isPremium ? 0 : r.trialSecondsLeft))
        .catch(() => {})

    const start = () => {
      void heartbeat()
      tick = window.setInterval(() => setSeconds((s) => Math.max(0, s - 1)), 1000)
      beat = window.setInterval(heartbeat, HEARTBEAT_MS)
    }
    const stop = () => {
      window.clearInterval(tick)
      window.clearInterval(beat)
    }
    const onVisibility = () => {
      stop()
      if (document.visibilityState === 'visible') start()
    }

    if (document.visibilityState === 'visible') start()
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  const ended = seconds <= 0
  return (
    <div
      role="status"
      className={
        ended
          ? 'mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-warning/30 bg-warning/10 px-4 py-2.5 text-sm'
          : 'mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-primary/20 bg-primary/5 px-4 py-2.5 text-sm'
      }
    >
      {ended ? (
        <Crown className="size-4 shrink-0 text-warning" />
      ) : (
        <Timer className="size-4 shrink-0 text-primary" />
      )}
      <p className="min-w-0 flex-1">
        {ended ? (
          'Đã hết thời gian dùng thử Premium. Bạn vẫn học và ôn flashcard miễn phí.'
        ) : (
          <>
            Bạn đang dùng thử Premium · còn{' '}
            <span className="font-semibold tabular-nums">{formatCountdown(seconds)}</span>
          </>
        )}
      </p>
      <a
        href="/pricing"
        className={buttonVariants({ size: 'sm', variant: ended ? 'default' : 'outline' })}
      >
        Nâng cấp
      </a>
    </div>
  )
}
