import type { Metadata } from 'next'

import PrivacyContent from '@/components/block/site/privacy-content'

export const metadata: Metadata = { title: 'Privacy Policy' }

export default function PrivacyPage() {
  return <PrivacyContent />
}
