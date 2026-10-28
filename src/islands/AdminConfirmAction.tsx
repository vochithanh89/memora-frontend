import { navigate } from 'astro:transitions/client'
import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { notifyError } from '@/lib/errors'

type Props = {
  /** Đường dẫn API, vd `/v1/admin/ai-cache/<hash>` */
  path: string
  method?: 'DELETE' | 'POST'
  /** Nhãn cho trình đọc màn hình của nút (nút chỉ có icon thùng rác) */
  label: string
  title: string
  description: string
  confirm?: string
  done: string
}

/** Nút thao tác của admin có hộp xác nhận (F18): gọi API rồi tải lại phần SSR của trang */
export default function AdminConfirmAction({
  path,
  method = 'DELETE',
  label,
  title,
  description,
  confirm = 'Xóa',
  done,
}: Props) {
  const [open, setOpen] = useState(false)

  const run = async (e: React.MouseEvent) => {
    e.preventDefault()
    try {
      await api(path, { method })
      toast.success(done)
      setOpen(false)
      await navigate(location.pathname + location.search, { history: 'replace' })
    } catch (err) {
      notifyError(err)
    }
  }

  return (
    <>
      <Button
        size="icon-sm"
        variant="ghost"
        className="text-muted-foreground hover:text-destructive"
        aria-label={label}
        onClick={() => setOpen(true)}
      >
        <Trash2 />
      </Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>{description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={run}>
              {confirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
