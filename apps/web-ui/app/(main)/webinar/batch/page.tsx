import type { Metadata } from 'next'

import WebinarBatchContent from '@/components/block/webinar/batch/content'
import { hasSession } from '@/lib/auth/handler'

export const metadata: Metadata = { title: 'Webinar Batch' }

export default async function WebinarBatchPage() {
  return <WebinarBatchContent isSignedIn={await hasSession()} />
}
