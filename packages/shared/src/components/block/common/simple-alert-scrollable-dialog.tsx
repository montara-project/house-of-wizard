'use client'

import { AlertDescription } from '@house-of-wizard/shared/components/ui/alert'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@house-of-wizard/shared/components/ui/alert-dialog'
import { Button } from '@house-of-wizard/shared/components/ui/button'
import { Separator } from '@house-of-wizard/shared/components/ui/separator'
import { cn } from '@house-of-wizard/shared/lib/utils'
import React from 'react'

const DIALOG_SIZES = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
} as const

interface SimpleAlertScrollableDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children: React.ReactNode
  cancelText?: string
  confirmText?: string
  disabled?: boolean
  size?: keyof typeof DIALOG_SIZES
}

export default function SimpleAlertScrollableDialog({
  open,
  onOpenChange,
  title,
  description = 'No Description',
  children,
  cancelText = 'Cancel',
  confirmText = 'Okay',
  disabled = false,
  size = 'xl',
}: SimpleAlertScrollableDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent
        className={cn('flex max-h-[90vh] flex-col overflow-hidden p-0', DIALOG_SIZES[size])}
      >
        <div className="flex min-h-0 flex-1 flex-col">
          <AlertDialogHeader className="px-6 pt-6 pb-4">
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDescription className={cn('text-muted-foreground', !description && 'sr-only')}>
              {description}
            </AlertDescription>
          </AlertDialogHeader>

          <Separator />

          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6 pt-4">
            <div className="space-y-4 pr-1">{children}</div>
          </div>

          <Separator />

          <AlertDialogFooter className="p-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {cancelText}
            </Button>
            <Button
              type="button"
              variant="primary"
              disabled={disabled}
              onClick={() => onOpenChange(false)}
            >
              {confirmText}
            </Button>
          </AlertDialogFooter>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  )
}
