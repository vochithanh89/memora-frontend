import { cn } from 'cn'
import { CircleAlert, CircleCheck, Eye, EyeOff } from 'lucide-react'
import { useState, type ComponentProps, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { useHydrated } from '@/lib/use-hydrated'

type TextFieldProps = ComponentProps<typeof Input> & {
  label: string
  description?: ReactNode
  error?: string
  /** Nội dung canh phải cùng hàng với label (vd link "Quên mật khẩu?") */
  labelAside?: ReactNode
  /** Nút / icon nằm trong input, sát mép phải (vd nút hiện mật khẩu) */
  trailing?: ReactNode
}

export function TextField({
  label,
  description,
  error,
  labelAside,
  trailing,
  className,
  ...inputProps
}: TextFieldProps) {
  return (
    <Field data-invalid={error ? true : undefined}>
      <div className="flex items-center justify-between gap-2">
        <FieldLabel htmlFor={inputProps.id}>{label}</FieldLabel>
        {labelAside && <span className="text-sm">{labelAside}</span>}
      </div>
      <div className="relative">
        <Input className={cn(trailing && 'pr-9', className)} {...inputProps} />
        {trailing && (
          <div className="absolute inset-y-0 right-0.5 flex items-center">{trailing}</div>
        )}
      </div>
      {description && !error && <FieldDescription>{description}</FieldDescription>}
      <FieldError>{error}</FieldError>
    </Field>
  )
}

/** Ô mật khẩu có nút ẩn / hiện. */
export function PasswordField(props: Omit<TextFieldProps, 'type' | 'trailing'>) {
  const [visible, setVisible] = useState(false)
  return (
    <TextField
      {...props}
      type={visible ? 'text' : 'password'}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          aria-pressed={visible}
          className="grid size-7 place-items-center rounded-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      }
    />
  )
}

export function FormAlert({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
    >
      <CircleAlert className="mt-0.5 size-4 shrink-0" />
      {message}
    </div>
  )
}

export function FormNotice({ message }: { message: string }) {
  return (
    <div
      role="status"
      className="flex items-start gap-2 rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-sm text-foreground"
    >
      <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" />
      {message}
    </div>
  )
}

/**
 * Nút submit bị khóa cho tới khi island hydrate xong. Nếu không, bấm trước khi JS chạy sẽ
 * submit form HTML thật (lộ mật khẩu lên URL với method GET).
 */
export function SubmitButton({
  submitting,
  children,
  ...props
}: ComponentProps<typeof Button> & { submitting: boolean }) {
  const hydrated = useHydrated()
  return (
    <Button type="submit" disabled={!hydrated || submitting} {...props}>
      {submitting && <Spinner />}
      {children}
    </Button>
  )
}
