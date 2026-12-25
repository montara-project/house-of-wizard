import type { DateRange } from 'react-day-picker'

import DateRangePickerInput from '@house-of-wizard/shared/components/block/common/date-range-picker-input'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '@house-of-wizard/shared/components/ui/field'
import { useFieldContext } from '@house-of-wizard/shared/hooks/form-context'
import { useSelector } from '@tanstack/react-form'

interface DateRangePickerFieldProps {
  label?: string
  placeholder?: string
  defaultValue?: DateRange
  onDateChange?: (date: DateRange | undefined) => void
  note?: string
  asterisk?: boolean
  disabledPast?: boolean
}

export default function DateRangePickerField({
  label,
  placeholder,
  defaultValue,
  onDateChange,
  note,
  asterisk = false,
  disabledPast = false,
}: DateRangePickerFieldProps) {
  const field = useFieldContext<DateRange | undefined>()
  const errors = useSelector(field.store, (state) => state.meta.errors)

  const isInvalid = !!errors?.length

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={field.name} className="gap-1">
        {label}
        {asterisk && <span className="text-destructive">*</span>}
      </FieldLabel>
      <DateRangePickerInput
        id={field.name}
        date={field.state.value || defaultValue}
        onDateChange={(date) => {
          field.handleChange(date)
          onDateChange?.(date)
        }}
        placeholder={placeholder}
        disabledPast={disabledPast}
      />
      {note && <FieldDescription>{note}</FieldDescription>}
      {isInvalid && <FieldError errors={field.state.meta.errors} />}
    </Field>
  )
}
