'use client'

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '@house-of-wizard/shared/components/ui/field'
import { Textarea } from '@house-of-wizard/shared/components/ui/textarea'
import { useFieldContext } from '@house-of-wizard/shared/hooks/form-context'
import { useSelector } from '@tanstack/react-form'

interface TextareaFieldProps {
  label?: string
  placeholder?: string
  note?: string
  asterisk?: boolean
  rows?: number
}

export default function TextareaField({
  label,
  placeholder,
  note,
  asterisk = false,
  rows,
}: TextareaFieldProps) {
  const field = useFieldContext<string>()
  const errors = useSelector(field.store, (state) => state.meta.errors)

  const isInvalid = !!errors?.length

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={field.name} className="gap-1">
        {label}
        {asterisk && <span className="text-destructive">*</span>}
      </FieldLabel>
      <Textarea
        id={field.name}
        name={field.name}
        value={field.state.value}
        onBlur={field.handleBlur}
        onChange={(e) => field.handleChange(e.target.value)}
        aria-invalid={isInvalid}
        placeholder={placeholder}
        className="min-h-[120px]"
        rows={rows}
      />
      {note && <FieldDescription>{note}</FieldDescription>}
      {isInvalid && <FieldError errors={field.state.meta.errors} />}
    </Field>
  )
}
