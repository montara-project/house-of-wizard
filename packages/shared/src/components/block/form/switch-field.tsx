'use client'

import { Field, FieldError, FieldLabel } from '@house-of-wizard/shared/components/ui/field'
import { Switch as SwitchComponent } from '@house-of-wizard/shared/components/ui/switch'
import { useFieldContext } from '@house-of-wizard/shared/hooks/form-context'
import { useSelector } from '@tanstack/react-form'

interface SwitchFieldProps {
  label?: string
  onCheckedChange?: (checked: boolean) => void
  asterisk?: boolean
}

export default function SwitchField({
  label,
  onCheckedChange,
  asterisk = false,
}: SwitchFieldProps) {
  const field = useFieldContext<boolean>()
  const errors = useSelector(field.store, (state) => state.meta.errors)

  const isInvalid = !!errors?.length

  return (
    <Field data-invalid={isInvalid}>
      {label && (
        <FieldLabel htmlFor={field.name} className="gap-1">
          {label}
          {asterisk && <span className="text-destructive">*</span>}
        </FieldLabel>
      )}
      <SwitchComponent
        id={field.name}
        onBlur={field.handleBlur}
        checked={field.state.value}
        onCheckedChange={(checked) => {
          field.handleChange(checked)
          onCheckedChange?.(checked)
        }}
      />
      {isInvalid && <FieldError errors={field.state.meta.errors} />}
    </Field>
  )
}
