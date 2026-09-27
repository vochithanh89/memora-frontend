import { navigate } from 'astro:transitions/client'
import { Plus } from 'lucide-react'
import { useState, type ComponentProps } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { api } from '@/lib/api'
import { errorMessage } from '@/lib/errors'
import type { Deck } from '@/lib/types'

type Props = Omit<ComponentProps<typeof Button>, 'onClick'> & {
  libraryDeckId: string
  title: string
}

/** Sao chép bộ từ thư viện vào bộ từ của người dùng rồi mở deck vừa tạo. */
export default function AddLibraryDeckButton({ libraryDeckId, title, children, ...props }: Props) {
  const [pending, setPending] = useState(false)

  const add = async () => {
    setPending(true)
    try {
      const { deck } = await api<{ deck: Deck; alreadyAdded: boolean }>(
        `/v1/library/${libraryDeckId}/add`,
        { method: 'POST' },
      )
      toast.success(`Đã thêm “${title}”`, { description: `${deck.cardCount} từ sẵn sàng để học.` })
      await navigate(`/decks/${deck.id}`)
    } catch (err) {
      toast.error(errorMessage(err))
      setPending(false)
    }
  }

  return (
    <Button onClick={add} disabled={pending} {...props}>
      {pending ? <Spinner /> : <Plus />}
      {children ?? 'Thêm vào bộ từ của tôi'}
    </Button>
  )
}
