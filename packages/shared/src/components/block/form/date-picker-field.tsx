'use client'

import DatePickerInput from '@house-of-wizard/shared/components/block/common/date-picker-input'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '@house-of-wizard/shared/components/ui/field'
import { useFieldContext } from '@house-of-wizard/shared/hooks/form-context'
import { useSelector } from '@tanstack/react-form'

interface DatePickerFieldProps {
  label?: string
  placeholder?: string
  defaultValue?: Date
  onDateChange?: (date: Date | undefined) => void
  note?: string
  asterisk?: boolean
  minDate?: Date
}

export default function DatePickerField({
  label,
  placeholder,
  defaultValue,
  onDateChange,
  note,
  asterisk,
  minDate,
}: DatePickerFieldProps) {
  const field = useFieldContext<Date | undefined>()
  const errors = useSelector(field.store, (state) => state.meta.errors)

  const isInvalid = !!errors?.length

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={field.name} className="gap-1">
        {label}
        {asterisk && <span className="text-destructive">*</span>}
      </FieldLabel>
      <DatePickerInput
        id={field.name}
        date={field.state.value || defaultValue}
        onDateChange={(date) => {
          field.handleChange(date)
          onDateChange?.(date)
        }}
        placeholder={placeholder}
        minDate={minDate}
      />
      {note && <FieldDescription>{note}</FieldDescription>}
      {isInvalid && <FieldError errors={field.state.meta.errors} />}
    </Field>
  )
}
