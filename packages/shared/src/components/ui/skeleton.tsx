'use client'

import { cn } from '@house-of-wizard/shared/lib/utils'
import * as React from 'react'

function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="skeleton"
      className={cn('bg-skeleton animate-pulse rounded-md', className)}
      {...props}
    />
  )
}

export { Skeleton }
