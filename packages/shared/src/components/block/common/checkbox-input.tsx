'use client'

import { Checkbox } from '@house-of-wizard/shared/components/ui/checkbox'
import { Label } from '@house-of-wizard/shared/components/ui/label'

type CheckboxProps = React.ComponentProps<typeof Checkbox>

type CheckboxInputProps = {
  id: string
  label: string
} & CheckboxProps

export default function CheckboxInput({ id, label, ...props }: CheckboxInputProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Checkbox id={id} {...props} />
      <Label htmlFor={id}>{label}</Label>
    </div>
  )
}
