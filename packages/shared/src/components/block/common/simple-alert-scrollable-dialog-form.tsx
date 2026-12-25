'use client'

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@house-of-wizard/shared/components/ui/alert-dialog'
import { Button } from '@house-of-wizard/shared/components/ui/button'
import { Separator } from '@house-of-wizard/shared/components/ui/separator'
import { cn } from '@house-of-wizard/shared/lib/utils'
import { IconLoader2 } from '@tabler/icons-react'
import React from 'react'

const DIALOG_SIZES = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
} as const

interface SimpleAlertScrollableDialogFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  onSubmit: React.SubmitEventHandler<HTMLFormElement> | undefined
  children: React.ReactNode
  cancelText?: string
  confirmText?: string
  loading?: boolean
  disabled?: boolean
  size?: keyof typeof DIALOG_SIZES
}

export default function SimpleAlertScrollableDialogForm({
  open,
  onOpenChange,
  title,
  description,
  onSubmit,
  children,
  cancelText = 'Cancel',
  confirmText = 'Save',
  loading = false,
  disabled = false,
  size = 'xl',
}: SimpleAlertScrollableDialogFormProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent
        className={cn('flex max-h-[90vh] flex-col overflow-hidden p-0', DIALOG_SIZES[size])}
      >
        <form className="flex min-h-0 flex-1 flex-col" onSubmit={onSubmit}>
          <AlertDialogHeader className="px-6 pt-6 pb-4">
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription className={cn(!description && 'sr-only')}>
              {description}
            </AlertDialogDescription>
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
            <Button type="submit" variant="primary" disabled={loading || disabled}>
              {loading && <IconLoader2 className="animate-spin" />}
              {loading ? 'Loading...' : confirmText}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  )
}
