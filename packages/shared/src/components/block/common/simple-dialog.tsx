'use client'

import type { ReactNode } from 'react'

import DialogContent, {
  Dialog,
  DialogBody,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@house-of-wizard/shared/components/ui/dialog'
import { cn } from '@house-of-wizard/shared/lib/utils'

const DIALOG_SIZES = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
} as const

interface SimpleDialogProps {
  title: string
  description?: string
  open: boolean
  onOpenChange: (open: boolean) => void
  children: ReactNode
  size?: keyof typeof DIALOG_SIZES
}

export default function SimpleDialog({
  title,
  description,
  open,
  onOpenChange,
  children,
  size = 'md',
}: SimpleDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn('p-0', DIALOG_SIZES[size])}>
        <DialogHeader className="border-border m-0 border-b pt-5 pb-3">
          <DialogTitle className="px-6 text-base">{title}</DialogTitle>
          <DialogDescription className={cn('px-6', !description && 'sr-only')}>
            {description}
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="px-6 py-4 text-sm">{children}</DialogBody>
      </DialogContent>
    </Dialog>
  )
}
