'use client'

import CheckboxInput from '@house-of-wizard/shared/components/block/common/checkbox-input'
import { Field, FieldError } from '@house-of-wizard/shared/components/ui/field'
import { useFieldContext } from '@house-of-wizard/shared/hooks/form-context'
import { useSelector } from '@tanstack/react-form'

interface CheckboxFieldProps {
  label?: string
  onCheckedChange?: (checked: boolean) => void
  disabled?: boolean
}

export default function CheckboxField({ label, onCheckedChange, disabled }: CheckboxFieldProps) {
  const field = useFieldContext<boolean>()
  const errors = useSelector(field.store, (state) => state.meta.errors)

  const isInvalid = !!errors?.length

  return (
    <Field data-invalid={isInvalid}>
      <CheckboxInput
        id={field.name}
        label={label || ''}
        onBlur={field.handleBlur}
        checked={field.state.value}
        disabled={disabled}
        onCheckedChange={(checked) => {
          const isChecked = checked === true
          field.handleChange(isChecked)
          onCheckedChange?.(isChecked)
        }}
      />
      {isInvalid && <FieldError errors={field.state.meta.errors} />}
    </Field>
  )
}
