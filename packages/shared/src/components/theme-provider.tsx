'use client'

import { ThemeProvider as NextThemesProvider } from 'next-themes'
import React from 'react'

interface ThemeProviderProps {
  children: React.ReactNode
  /** Theme shown until the user picks one. */
  defaultTheme?: 'light' | 'dark' | 'system'
}

/** Theme provider (light / dark / system) */
export default function ThemeProvider({ children, defaultTheme = 'dark' }: ThemeProviderProps) {
  return (
    <NextThemesProvider
      storageKey="house-of-wizard-theme"
      defaultTheme={defaultTheme}
      attribute="class"
      disableTransitionOnChange
      enableColorScheme
      enableSystem
    >
      {children}
    </NextThemesProvider>
  )
}
