'use client'

import type { Option } from '@house-of-wizard/shared/types/select'

import ComboboxInput from '@house-of-wizard/shared/components/block/common/combobox-input'
import { Field, FieldError, FieldLabel } from '@house-of-wizard/shared/components/ui/field'
import { useFieldContext } from '@house-of-wizard/shared/hooks/form-context'
import { useSelector } from '@tanstack/react-form'

interface ComboboxFieldProps<TData> {
  label: string
  options: Option<TData>[]
  onSelect?: (values: string[]) => void
  asterisk?: boolean
}

export default function ComboboxField<TData>({
  label,
  options,
  onSelect,
  asterisk = false,
}: ComboboxFieldProps<TData>) {
  const field = useFieldContext<string[]>()
  const errors = useSelector(field.store, (state) => state.meta.errors)

  const isInvalid = !!errors?.length

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={field.name} className="gap-1">
        {label}
        {asterisk && <span className="text-destructive">*</span>}
      </FieldLabel>
      <ComboboxInput
        label={label}
        id={field.name}
        values={field.state.value ?? []}
        options={options}
        onBlur={field.handleBlur}
        onSelect={(values) => {
          field.handleChange(values)
          onSelect?.(values)
        }}
      />
      {isInvalid && <FieldError errors={field.state.meta.errors} />}
    </Field>
  )
}
