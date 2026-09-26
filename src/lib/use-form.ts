import { useState, type SyntheticEvent } from 'react'
import type { z } from 'zod'
import { ApiError } from './api'
import { errorMessage } from './errors'

type Values = Record<string, string>

/**
 * State tối giản cho form: validate bằng zod khi submit, hiện lỗi theo field
 * (cả lỗi từ API), lỗi chung của form và trạng thái đang gửi.
 */
export function useForm<Schema extends z.ZodType>(schema: Schema, initial: Values) {
  const [values, setValues] = useState<Values>(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const field = (name: string) => ({
    name,
    id: name,
    value: values[name] ?? '',
    'aria-invalid': errors[name] ? true : undefined,
    onChange: (e: { target: { value: string } }) => {
      const value = e.target.value
      setValues((v) => ({ ...v, [name]: value }))
      if (errors[name]) setErrors(({ [name]: _, ...rest }) => rest)
    },
  })

  const handleSubmit =
    (onValid: (data: z.output<Schema>) => Promise<void>) =>
    async (e: SyntheticEvent<HTMLFormElement>) => {
      e.preventDefault()
      setFormError(null)

      const parsed = schema.safeParse(values)
      if (!parsed.success) {
        const next: Record<string, string> = {}
        for (const issue of parsed.error.issues) next[issue.path.join('.')] ??= issue.message
        setErrors(next)
        return
      }

      setErrors({})
      setSubmitting(true)
      try {
        await onValid(parsed.data)
      } catch (err) {
        if (err instanceof ApiError && Object.keys(err.fields).length > 0) {
          setErrors(
            Object.fromEntries(Object.keys(err.fields).map((k) => [k, 'Giá trị không hợp lệ'])),
          )
        }
        setFormError(errorMessage(err))
        setSubmitting(false)
        return
      }
      setSubmitting(false)
    }

  const reset = (next: Values = initial) => {
    setValues(next)
    setErrors({})
    setFormError(null)
  }

  return { values, errors, formError, submitting, field, handleSubmit, reset }
}
