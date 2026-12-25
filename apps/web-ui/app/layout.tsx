import type { Metadata } from 'next'

import { Toaster } from '@house-of-wizard/shared/components/ui/sonner'
import { Faculty_Glyphic, Outfit } from 'next/font/google'

import { META } from '@/lib/constants/meta'
import DecorationProvider from '@/lib/providers/decoration'
import ReactQueryProvider from '@/lib/providers/react-query'

import './globals.css'

const outfit = Outfit({ subsets: ['latin'], variable: '--font-outfit' })

const facultyGlyphic = Faculty_Glyphic({
  subsets: ['latin'],
  variable: '--font-faculty-glyphic',
  weight: '400',
})

export const metadata: Metadata = META

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // next-themes sets the theme class before hydration.
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* data-domains keeps local and preview visits out of the statistics. */}
        <script
          defer
          src="https://analytics.masb0ymas.com/script.js"
          data-website-id="be0953cb-3806-488a-95cc-eecd8e812228"
          data-domains="house-of-wizard.xyz"
        />
      </head>
      <body className={`${outfit.variable} ${facultyGlyphic.variable} antialiased`}>
        <ReactQueryProvider>
          <DecorationProvider>
            {children}
            <Toaster position="bottom-right" richColors closeButton />
          </DecorationProvider>
        </ReactQueryProvider>
      </body>
    </html>
  )
}
