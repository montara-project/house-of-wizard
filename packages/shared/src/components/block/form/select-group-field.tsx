'use client'

import type { Option } from '@house-of-wizard/shared/types/select'

import { Field, FieldError, FieldLabel } from '@house-of-wizard/shared/components/ui/field'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@house-of-wizard/shared/components/ui/select'
import { Separator } from '@house-of-wizard/shared/components/ui/separator'
import { useFieldContext } from '@house-of-wizard/shared/hooks/form-context'
import { useSelector } from '@tanstack/react-form'
import { Fragment } from 'react'

interface SelectGroupFieldProps<T extends Record<string, unknown>> {
  label?: string
  placeholder?: string
  defaultValue?: string
  options: Option<T>[]
  childLabel: keyof T
  childValue: keyof T
  asterisk?: boolean
}

export default function SelectGroupField<T extends Record<string, any>>({
  label,
  placeholder,
  defaultValue,
  options,
  childLabel,
  childValue,
  asterisk = false,
}: SelectGroupFieldProps<T>) {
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
        onValueChange={field.handleChange}
      >
        <SelectTrigger id={field.name} aria-invalid={isInvalid} className="h-10 min-w-30">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent position="popper">
          {options.length === 0 && (
            <SelectItem disabled value="-">
              No options available
            </SelectItem>
          )}
          {options.map((item, index) => (
            <Fragment key={item.value}>
              {index > 0 && <Separator className="my-1" />}
              <SelectGroup>
                <SelectLabel>{item.label}</SelectLabel>
                {(item.original?.children ?? []).map((child: T) => (
                  <SelectItem key={String(child[childValue])} value={String(child[childValue])}>
                    {String(child[childLabel])}
                  </SelectItem>
                ))}
              </SelectGroup>
            </Fragment>
          ))}
        </SelectContent>
      </Select>
      {isInvalid && <FieldError errors={field.state.meta.errors} />}
    </Field>
  )
}
