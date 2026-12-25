import ThemeProvider from '@house-of-wizard/shared/components/theme-provider'
import { NuqsAdapter } from 'nuqs/adapters/tanstack-router'

export default function DecorationProvider({ children }: { children: React.ReactNode }) {
  return (
    <NuqsAdapter>
      <ThemeProvider>{children}</ThemeProvider>
    </NuqsAdapter>
  )
}
