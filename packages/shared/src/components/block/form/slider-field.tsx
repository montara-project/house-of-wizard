'use client'

import { Field, FieldError, FieldLabel } from '@house-of-wizard/shared/components/ui/field'
import { Slider as SliderComponent } from '@house-of-wizard/shared/components/ui/slider'
import { useFieldContext } from '@house-of-wizard/shared/hooks/form-context'
import { useSelector } from '@tanstack/react-form'

interface SliderFieldProps {
  label?: string
  asterisk?: boolean
}

export default function SliderField({ label, asterisk = false }: SliderFieldProps) {
  const field = useFieldContext<number>()
  const errors = useSelector(field.store, (state) => state.meta.errors)

  const isInvalid = !!errors?.length

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={field.name} className="gap-1">
        {label}
        {asterisk && <span className="text-destructive">*</span>}
      </FieldLabel>
      <SliderComponent
        id={field.name}
        onBlur={field.handleBlur}
        value={[field.state.value]}
        onValueChange={(value) => field.handleChange(value[0])}
      />
      {isInvalid && <FieldError errors={field.state.meta.errors} />}
    </Field>
  )
}
