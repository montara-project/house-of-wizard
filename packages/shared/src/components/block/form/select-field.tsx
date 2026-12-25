'use client'

import type { Option } from '@house-of-wizard/shared/types/select'

import { Field, FieldError, FieldLabel } from '@house-of-wizard/shared/components/ui/field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@house-of-wizard/shared/components/ui/select'
import { useFieldContext } from '@house-of-wizard/shared/hooks/form-context'
import { cn } from '@house-of-wizard/shared/lib/utils'
import { useSelector } from '@tanstack/react-form'

interface SelectFieldProps<TData> {
  label?: string
  placeholder?: string
  defaultValue?: string
  options: Option<TData>[]
  onSelect?: (value: string) => void
  itemRender?: (option: Option<TData>) => React.ReactNode
  className?: string
  loading?: boolean
  asterisk?: boolean
  disabled?: boolean
}

export default function SelectField<TData>({
  label,
  placeholder,
  defaultValue,
  options,
  onSelect,
  itemRender,
  className,
  loading = false,
  asterisk = false,
  disabled = false,
}: SelectFieldProps<TData>) {
  const field = useFieldContext<string>()
  const errors = useSelector(field.store, (state) => state.meta.errors)

  const isInvalid = !!errors?.length

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={field.name} className="gap-1">
        {label}
        {asterisk && <span className="text-destructive">*</span>}
      </FieldLabel>
      <Select
        name={field.name}
        value={field.state.value || defaultValue}
        onValueChange={(value) => {
          field.handleChange(value)
          onSelect?.(value)
        }}
        indicatorPosition="right"
      >
        <SelectTrigger
          id={field.name}
          aria-invalid={isInvalid}
          className={cn('h-10 min-w-30', className)}
          disabled={disabled}
        >
          <SelectValue placeholder={loading ? 'Loading...' : placeholder} />
        </SelectTrigger>
        <SelectContent position="popper">
          {options.length === 0 && (
            <SelectItem disabled value="-">
              {loading ? 'Loading...' : 'No options available'}
            </SelectItem>
          )}
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {itemRender ? itemRender(option) : option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {isInvalid && <FieldError errors={field.state.meta.errors} />}
    </Field>
  )
}
