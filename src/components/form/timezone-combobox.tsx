import { cn } from 'cn'
import { CheckIcon, ChevronsUpDownIcon } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

type FormFieldBinding = {
  id: string
  value: string
  'aria-invalid'?: boolean
  onChange: (e: { target: { value: string } }) => void
}

/**
 * Chọn múi giờ có ô tìm kiếm (khoảng 400 múi giờ, Select thường phải cuộn quá dài).
 * Gõ "ho chi" hay "tokyo" đều tìm được vì dấu "_" và "/" được coi như khoảng trắng.
 */
export function TimezoneCombobox({
  field,
  timezones,
}: {
  field: FormFieldBinding
  timezones: string[]
}) {
  const [open, setOpen] = useState(false)
  const select = (tz: string) => {
    field.onChange({ target: { value: tz } })
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={field.id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-invalid={field['aria-invalid']}
          className="w-full min-w-0 flex-1 justify-between font-normal"
        >
          <span className="truncate">{field.value || 'Chọn múi giờ'}</span>
          <ChevronsUpDownIcon className="text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) min-w-64 p-0" align="start">
        <Command
          filter={(value, search) =>
            value.toLowerCase().replace(/[_/]/g, ' ').includes(search.toLowerCase().trim()) ? 1 : 0
          }
        >
          <CommandInput placeholder="Tìm múi giờ, vd Ho Chi Minh…" />
          <CommandList>
            <CommandEmpty>Không tìm thấy múi giờ.</CommandEmpty>
            {timezones.map((tz) => (
              <CommandItem key={tz} value={tz} onSelect={() => select(tz)}>
                {tz}
                <CheckIcon
                  className={cn('ml-auto', tz === field.value ? 'opacity-100' : 'opacity-0')}
                />
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
