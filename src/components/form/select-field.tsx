import { cn } from 'cn'
import type { ReactNode } from 'react'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

// Radix Select không cho item có value "" (dành cho trạng thái chưa chọn), nên lựa chọn "trống"
// (vd "Không chọn", "Tự động") dùng giá trị thay thế này rồi đổi lại thành "" khi báo ra ngoài.
const EMPTY = '__empty__'

export type SelectOption = { value: string; label: ReactNode }
export type SelectOptionGroup = { label: string; options: readonly SelectOption[] }

/** Giá trị trả về từ `useForm().field(name)` */
type FormFieldBinding = {
  id: string
  name: string
  value: string
  'aria-invalid'?: boolean
  onChange: (e: { target: { value: string } }) => void
}

type Props = {
  /** Gắn thẳng vào `useForm`: `field={form.field('level')}` */
  field?: FormFieldBinding
  id?: string
  value?: string
  onValueChange?: (value: string) => void
  options?: readonly SelectOption[]
  groups?: SelectOptionGroup[]
  /** Nhãn của lựa chọn giá trị rỗng (vd "Không chọn"); bỏ trống thì không có lựa chọn này */
  emptyLabel?: string
  placeholder?: string
  /** Ô chọn không có `<label>` đi kèm (vd bộ lọc) */
  'aria-label'?: string
  className?: string
}

/**
 * Select của shadcn (Radix) dùng cho form. `id` gắn vào nút mở danh sách nên `<FieldLabel
 * htmlFor={id}>` hoạt động như với input thường.
 */
export function SelectField({
  field,
  id = field?.id,
  value = field?.value ?? '',
  onValueChange,
  options = [],
  groups = [],
  emptyLabel,
  placeholder,
  'aria-label': ariaLabel,
  className,
}: Props) {
  const change = (next: string) => {
    const v = next === EMPTY ? '' : next
    if (field) field.onChange({ target: { value: v } })
    onValueChange?.(v)
  }
  const item = (o: SelectOption) => (
    <SelectItem key={o.value} value={o.value}>
      {o.label}
    </SelectItem>
  )

  return (
    <Select
      name={field?.name}
      value={value === '' && emptyLabel ? EMPTY : value}
      onValueChange={change}
    >
      <SelectTrigger
        id={id}
        aria-invalid={field?.['aria-invalid']}
        aria-label={ariaLabel}
        className={cn('w-full', className)}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent position="popper" className="max-h-80">
        {emptyLabel && <SelectItem value={EMPTY}>{emptyLabel}</SelectItem>}
        {options.map(item)}
        {groups.map((group) => (
          <SelectGroup key={group.label}>
            <SelectLabel>{group.label}</SelectLabel>
            {group.options.map(item)}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  )
}
