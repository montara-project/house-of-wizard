'use client'

import {
  NumberInput,
  type NumberInputProps,
} from '@house-of-wizard/shared/components/block/common/number-input'
import { Field, FieldError, FieldLabel } from '@house-of-wizard/shared/components/ui/field'
import { useFieldContext } from '@house-of-wizard/shared/hooks/form-context'
import { useSelector } from '@tanstack/react-form'

interface NumberFieldProps extends NumberInputProps {
  label?: string
  placeholder?: string
  asterisk?: boolean
}

export default function NumberField({ label, placeholder, asterisk, ...props }: NumberFieldProps) {
  const field = useFieldContext<string>()
  const errors = useSelector(field.store, (state) => state.meta.errors)

  const isInvalid = !!errors?.length

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={field.name} className="gap-1">
        {label}
        {asterisk && <span className="text-destructive">*</span>}
      </FieldLabel>
      <NumberInput
        id={field.name}
        name={field.name}
        value={field.state.value}
        onBlur={field.handleBlur}
        onValueChange={(value: string) => field.handleChange(value)}
        aria-invalid={isInvalid}
        placeholder={placeholder}
        {...props}
      />
      {isInvalid && <FieldError errors={field.state.meta.errors} />}
    </Field>
  )
}
