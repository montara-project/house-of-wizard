import type { Metadata } from 'next'

import {
  META_DESCRIPTION,
  META_KEYWORDS,
  META_TITLE,
  SITE_NAME,
} from '@house-of-wizard/shared/constants/meta'

import { ASSETS } from './assets'

const SITE_URL = 'https://house-of-wizard.xyz'

/** Site-wide metadata. Pages only set their own `title`. */
export const META: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: META_TITLE, template: `%s | ${SITE_NAME}` },
  description: META_DESCRIPTION,
  keywords: META_KEYWORDS,
  openGraph: {
    title: META_TITLE,
    description: META_DESCRIPTION,
    url: SITE_URL,
    siteName: SITE_NAME,
    images: [{ url: ASSETS.LOGIN_IMAGE, alt: META_TITLE }],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: META_TITLE,
    description: META_DESCRIPTION,
    images: [ASSETS.LOGIN_IMAGE],
  },
  manifest: '/favicon/site.webmanifest',
  icons: {
    icon: '/favicon/favicon.ico',
    shortcut: '/favicon/favicon.ico',
    apple: '/favicon/apple-touch-icon.png',
  },
}
