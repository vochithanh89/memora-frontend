import { navigate } from 'astro:transitions/client'
import {
  BadgeCheck,
  Crown,
  KeyRound,
  Lock,
  LockOpen,
  LogOut,
  ShieldCheck,
  ShieldOff,
  Timer,
  Trash2,
  type LucideIcon,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { FormAlert, SubmitButton, TextField } from '@/components/form/form-parts'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'
import type { AdminUser } from '@/lib/admin-types'
import { api } from '@/lib/api'
import { errorMessage } from '@/lib/errors'

type Props = {
  user: Pick<AdminUser, 'id' | 'email' | 'name' | 'role' | 'plan' | 'lockedAt' | 'emailVerified'>
  /** Trang của chính admin đang xem: ẩn các thao tác không được làm trên mình */
  isSelf: boolean
}

type ActionKey =
  | 'premium'
  | 'revokePremium'
  | 'trial'
  | 'lock'
  | 'unlock'
  | 'logoutAll'
  | 'verifyEmail'
  | 'makeAdmin'
  | 'removeAdmin'
  | 'delete'

type ActionSpec = {
  label: string
  icon: LucideIcon
  title: string
  description: string
  confirm: string
  destructive?: boolean
  /** Ô nhập số (ngày / phút) */
  amount?: { label: string; min: number; max: number; initial: number; hint: string }
  reason?: boolean
  /** Gõ lại email để xác nhận */
  confirmEmail?: boolean
  request: (input: { amount: number; reason: string; confirmEmail: string }) => {
    path: string
    method: 'POST' | 'PATCH' | 'DELETE'
    body?: unknown
  }
  done: string
}

/**
 * Các thao tác của admin trên một người dùng (F18). Mỗi thao tác mở một dialog, gửi API rồi tải
 * lại phần SSR của trang. API ghi nhật ký quản trị cho mọi thao tác.
 */
export default function AdminUserActions({ user, isSelf }: Props) {
  const [open, setOpen] = useState<ActionKey | null>(null)
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  const [confirmEmail, setConfirmEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const base = `/v1/admin/users/${user.id}`
  const ACTIONS: Record<ActionKey, ActionSpec> = {
    premium: {
      label: user.plan === 'premium' ? 'Gia hạn Premium' : 'Cấp Premium',
      icon: Crown,
      title: user.plan === 'premium' ? 'Gia hạn Premium' : 'Cấp Premium',
      description:
        'Còn hạn thì cộng nối tiếp, đã hết hạn thì tính từ bây giờ. Không tạo giao dịch.',
      confirm: 'Cấp Premium',
      amount: { label: 'Số ngày', min: 1, max: 3650, initial: 30, hint: 'Từ 1 đến 3.650 ngày' },
      reason: true,
      request: ({ amount, reason }) => ({
        path: `${base}/premium`,
        method: 'POST',
        body: { days: amount, reason },
      }),
      done: 'Đã cấp Premium',
    },
    revokePremium: {
      label: 'Thu hồi Premium',
      icon: Crown,
      title: 'Thu hồi Premium',
      description: 'Premium hết hạn ngay. Dùng khi hoàn tiền thủ công hoặc cấp nhầm.',
      confirm: 'Thu hồi',
      destructive: true,
      reason: true,
      request: ({ reason }) => ({
        path: `${base}/premium/revoke`,
        method: 'POST',
        body: { reason },
      }),
      done: 'Đã thu hồi Premium',
    },
    trial: {
      label: 'Đặt thời gian dùng thử',
      icon: Timer,
      title: 'Đặt thời gian dùng thử',
      description: 'Thời gian dùng thử còn lại được đặt đúng bằng số phút này (0 = kết thúc).',
      confirm: 'Lưu',
      amount: { label: 'Số phút', min: 0, max: 1440, initial: 10, hint: 'Từ 0 đến 1.440 phút' },
      reason: true,
      request: ({ amount, reason }) => ({
        path: `${base}/trial`,
        method: 'POST',
        body: { minutes: amount, reason },
      }),
      done: 'Đã cập nhật thời gian dùng thử',
    },
    lock: {
      label: 'Khóa tài khoản',
      icon: Lock,
      title: `Khóa tài khoản ${user.email}?`,
      description: 'Người dùng bị đăng xuất ngay trên mọi thiết bị và không đăng nhập lại được.',
      confirm: 'Khóa',
      destructive: true,
      reason: true,
      request: ({ reason }) => ({ path: `${base}/lock`, method: 'POST', body: { reason } }),
      done: 'Đã khóa tài khoản',
    },
    unlock: {
      label: 'Mở khóa',
      icon: LockOpen,
      title: 'Mở khóa tài khoản?',
      description: 'Người dùng đăng nhập lại được bình thường.',
      confirm: 'Mở khóa',
      request: () => ({ path: `${base}/unlock`, method: 'POST' }),
      done: 'Đã mở khóa tài khoản',
    },
    logoutAll: {
      label: 'Đăng xuất mọi thiết bị',
      icon: LogOut,
      title: 'Đăng xuất khỏi mọi thiết bị?',
      description: 'Thu hồi mọi phiên đăng nhập. Người dùng phải đăng nhập lại sau tối đa 15 phút.',
      confirm: 'Đăng xuất',
      request: () => ({ path: `${base}/logout-all`, method: 'POST' }),
      done: 'Đã thu hồi mọi phiên đăng nhập',
    },
    verifyEmail: {
      label: 'Xác thực email',
      icon: BadgeCheck,
      title: 'Đánh dấu email đã xác thực?',
      description: 'Người dùng đăng nhập được mà không cần bấm link trong email.',
      confirm: 'Xác thực',
      request: () => ({ path: `${base}/verify-email`, method: 'POST' }),
      done: 'Đã xác thực email',
    },
    makeAdmin: {
      label: 'Cấp quyền quản trị',
      icon: ShieldCheck,
      title: `Cấp quyền quản trị cho ${user.email}?`,
      description: 'Người này sẽ xem và thao tác được trên toàn bộ trang quản trị.',
      confirm: 'Cấp quyền',
      request: () => ({ path: `${base}/role`, method: 'PATCH', body: { role: 'admin' } }),
      done: 'Đã cấp quyền quản trị',
    },
    removeAdmin: {
      label: 'Gỡ quyền quản trị',
      icon: ShieldOff,
      title: 'Gỡ quyền quản trị?',
      description: 'Người này không vào được trang quản trị nữa.',
      confirm: 'Gỡ quyền',
      destructive: true,
      request: () => ({ path: `${base}/role`, method: 'PATCH', body: { role: 'user' } }),
      done: 'Đã gỡ quyền quản trị',
    },
    delete: {
      label: 'Xóa tài khoản',
      icon: Trash2,
      title: 'Xóa tài khoản vĩnh viễn?',
      description:
        'Bộ từ, tiến độ và lịch sử học bị xóa, không khôi phục được. Giao dịch thanh toán được giữ lại để đối soát.',
      confirm: 'Xóa vĩnh viễn',
      destructive: true,
      confirmEmail: true,
      request: ({ confirmEmail }) => ({ path: base, method: 'DELETE', body: { confirmEmail } }),
      done: 'Đã xóa tài khoản',
    },
  }

  // Thao tác hiển thị theo trạng thái hiện tại của user
  const available: ActionKey[] = [
    'premium',
    ...(user.plan === 'premium' ? (['revokePremium'] as const) : []),
    'trial',
    ...(user.emailVerified ? [] : (['verifyEmail'] as const)),
    'logoutAll',
    ...(isSelf
      ? []
      : ([
          user.lockedAt ? 'unlock' : 'lock',
          user.role === 'admin' ? 'removeAdmin' : 'makeAdmin',
          'delete',
        ] as const)),
  ]

  const show = (key: ActionKey) => {
    setAmount(String(ACTIONS[key].amount?.initial ?? ''))
    setReason('')
    setConfirmEmail('')
    setError(null)
    setOpen(key)
  }

  const spec = open ? ACTIONS[open] : null

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!spec) return
    setSubmitting(true)
    setError(null)
    try {
      const { path, method, body } = spec.request({
        amount: Number(amount),
        reason: reason.trim(),
        confirmEmail,
      })
      await api(path, { method, body })
      toast.success(spec.done)
      setOpen(null)
      await navigate(open === 'delete' ? '/admin/users' : location.pathname, { history: 'replace' })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const amountValid =
    !spec?.amount ||
    (amount !== '' &&
      Number.isInteger(Number(amount)) &&
      Number(amount) >= spec.amount.min &&
      Number(amount) <= spec.amount.max)
  const valid =
    amountValid &&
    (!spec?.reason || reason.trim().length >= 3) &&
    (!spec?.confirmEmail || confirmEmail.trim().toLowerCase() === user.email)

  return (
    <>
      <div className="grid gap-1.5">
        {available.map((key) => {
          const { label, icon: Icon, destructive } = ACTIONS[key]
          return (
            <Button
              key={key}
              variant="ghost"
              className={
                destructive
                  ? 'justify-start text-destructive hover:bg-destructive/10 hover:text-destructive'
                  : 'justify-start'
              }
              onClick={() => show(key)}
            >
              <Icon /> {label}
            </Button>
          )
        })}
        {isSelf && (
          <p className="flex items-start gap-1.5 px-2.5 pt-1 text-xs text-muted-foreground">
            <KeyRound className="mt-0.5 size-3.5 shrink-0" />
            Không khóa, gỡ quyền hay xóa được chính tài khoản của bạn.
          </p>
        )}
      </div>

      <Dialog open={open !== null} onOpenChange={(next) => !next && setOpen(null)}>
        <DialogContent className="sm:max-w-md">
          {spec && (
            <form method="post" onSubmit={onSubmit} className="grid gap-4">
              <DialogHeader>
                <DialogTitle>{spec.title}</DialogTitle>
                <DialogDescription>{spec.description}</DialogDescription>
              </DialogHeader>

              {spec.amount && (
                <TextField
                  id="admin-action-amount"
                  label={spec.amount.label}
                  type="number"
                  inputMode="numeric"
                  min={spec.amount.min}
                  max={spec.amount.max}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  description={spec.amount.hint}
                />
              )}
              {spec.reason && (
                <Field>
                  <FieldLabel htmlFor="admin-action-reason">Lý do</FieldLabel>
                  <Textarea
                    id="admin-action-reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    maxLength={500}
                    rows={3}
                    placeholder="Ghi vào nhật ký quản trị"
                  />
                  <FieldDescription>Bắt buộc, ít nhất 3 ký tự.</FieldDescription>
                </Field>
              )}
              {spec.confirmEmail && (
                <TextField
                  id="admin-action-confirm"
                  label={`Gõ lại email ${user.email} để xác nhận`}
                  value={confirmEmail}
                  onChange={(e) => setConfirmEmail(e.target.value)}
                  autoComplete="off"
                />
              )}

              <FormAlert message={error} />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setOpen(null)}>
                  Hủy
                </Button>
                <SubmitButton
                  submitting={submitting}
                  disabled={!valid || submitting}
                  variant={spec.destructive ? 'destructive' : 'default'}
                >
                  {spec.confirm}
                </SubmitButton>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
