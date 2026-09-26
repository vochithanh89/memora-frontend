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
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { api } from '@/lib/api'
import { errorMessage } from '@/lib/errors'

export default function DeleteDeckButton({
  deckId,
  title,
  cardCount,
}: {
  deckId: string
  title: string
  cardCount: number
}) {
  const [pending, setPending] = useState(false)

  const remove = async (e: React.MouseEvent) => {
    // Giữ dialog mở cho tới khi xóa xong
    e.preventDefault()
    setPending(true)
    try {
      await api(`/v1/decks/${deckId}`, { method: 'DELETE' })
      window.location.replace('/decks')
    } catch (err) {
      toast.error(errorMessage(err))
      setPending(false)
    }
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" className="text-destructive hover:text-destructive">
          <Trash2 /> Xóa
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Xóa “{title}”?</AlertDialogTitle>
          <AlertDialogDescription>
            {cardCount} từ vựng và toàn bộ tiến độ học của bộ này sẽ bị xóa vĩnh viễn. Không thể
            hoàn tác.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Hủy</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={remove} disabled={pending}>
            {pending && <Spinner />} Xóa bộ từ
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
