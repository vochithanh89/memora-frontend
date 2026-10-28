import { CreditCard } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { api } from '@/lib/api'
import { notifyError } from '@/lib/errors'

type Props = { label: string; disabled?: boolean }

/**
 * Tạo đơn rồi chuyển sang trang thanh toán của VNPay (F16). VNPay đưa người dùng quay về
 * `/billing/return` sau khi thanh toán xong hoặc hủy.
 */
export default function CheckoutButton({ label, disabled }: Props) {
  const [loading, setLoading] = useState(false)

  const checkout = async () => {
    setLoading(true)
    try {
      const { paymentUrl } = await api<{ paymentUrl: string }>('/v1/billing/checkout', {
        method: 'POST',
      })
      // Rời app sang cổng thanh toán: điều hướng thật, giữ trạng thái loading tới khi trang đổi
      window.location.assign(paymentUrl)
    } catch (err) {
      notifyError(err)
      setLoading(false)
    }
  }

  return (
    <Button size="lg" className="w-full" onClick={checkout} disabled={disabled || loading}>
      {loading ? <Spinner /> : <CreditCard />} {label}
    </Button>
  )
}
