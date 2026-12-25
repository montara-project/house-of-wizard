'use client'

import { Field, FieldError, FieldLabel } from '@house-of-wizard/shared/components/ui/field'
import { Skeleton } from '@house-of-wizard/shared/components/ui/skeleton'
import { useFieldContext } from '@house-of-wizard/shared/hooks/form-context'
import { useSelector } from '@tanstack/react-form'
import { lazy, Suspense } from 'react'

// Lexical is large, so it loads only when a form renders this field.
const RichTextEditor = lazy(
  () => import('@house-of-wizard/shared/components/block/editor/rich-text-editor')
)

interface RichTextEditorFieldProps {
  label: string
  placeholder?: string
  asterisk?: boolean
}

export default function RichTextEditorField({
  label,
  placeholder,
  asterisk = false,
}: RichTextEditorFieldProps) {
  const field = useFieldContext<string>()
  const errors = useSelector(field.store, (state) => state.meta.errors)

  const isInvalid = !!errors?.length

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={field.name} className="gap-1">
        {label}
        {asterisk && <span className="text-destructive">*</span>}
      </FieldLabel>
      <Suspense fallback={<Skeleton className="h-60 w-full" />}>
        <RichTextEditor
          editorKey={field.name}
          initialHtml={field.state.value}
          hasError={isInvalid}
          onChange={(html) => {
            field.handleChange(html)
            field.handleBlur()
          }}
          placeholder={placeholder}
        />
      </Suspense>
      {isInvalid && <FieldError errors={field.state.meta.errors} />}
    </Field>
  )
}
