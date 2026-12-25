'use client'

import ThemeProvider from '@house-of-wizard/shared/components/theme-provider'
import { NuqsAdapter } from 'nuqs/adapters/next/app'

export default function DecorationProvider({ children }: { children: React.ReactNode }) {
  return (
    <NuqsAdapter>
      <ThemeProvider defaultTheme="light">{children}</ThemeProvider>
    </NuqsAdapter>
  )
}
