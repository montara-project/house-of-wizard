import type { Metadata } from 'next'

import WebinarContent from '@/components/block/webinar/content'
import { hasSession } from '@/lib/auth/handler'

export const metadata: Metadata = { title: 'Webinar' }

export default async function WebinarPage() {
  return <WebinarContent isSignedIn={await hasSession()} />
}
