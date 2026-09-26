import { LogOut } from 'lucide-react'
import { useState, type ComponentProps } from 'react'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { api } from '@/lib/api'

export default function LogoutButton(props: ComponentProps<typeof Button>) {
  const [pending, setPending] = useState(false)

  const logout = async () => {
    setPending(true)
    // Dù API lỗi, cookie vẫn có thể còn: vẫn chuyển về trang đăng nhập, middleware xử lý tiếp.
    await api('/v1/auth/logout', { method: 'POST' }).catch(() => {})
    // replace: không để trang cũ nằm trong lịch sử Back.
    window.location.replace('/login')
  }

  return (
    <Button type="button" onClick={logout} disabled={pending} {...props}>
      {pending ? <Spinner /> : <LogOut />}
      Đăng xuất
    </Button>
  )
}
