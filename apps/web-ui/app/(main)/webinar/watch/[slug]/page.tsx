import type { Metadata } from 'next'

import WebinarWatchContent from '@/components/block/webinar/watch/content'
import { requireSession } from '@/lib/auth/handler'

export const metadata: Metadata = { title: 'Webinar Watch' }

interface WebinarWatchPageProps {
  params: Promise<{ slug: string }>
}

export default async function WebinarWatchPage({ params }: WebinarWatchPageProps) {
  const { slug } = await params
  await requireSession(`/webinar/watch/${slug}`)

  return <WebinarWatchContent slug={slug} />
}
