'use client'

import EmptyState from '@house-of-wizard/shared/components/block/common/empty-state'
import { Button } from '@house-of-wizard/shared/components/ui/button'
import { Container } from '@house-of-wizard/shared/components/ui/container'
import { Separator } from '@house-of-wizard/shared/components/ui/separator'
import { Skeleton } from '@house-of-wizard/shared/components/ui/skeleton'
import { axiosErrorMessage } from '@house-of-wizard/shared/lib/axios-error'
import { IconAlertTriangle, IconArrowLeft, IconVideoOff } from '@tabler/icons-react'
import { useQuery } from '@tanstack/react-query'
import dynamic from 'next/dynamic'
import Link from 'next/link'

import { queries } from '@/lib/api/queries'

import WebinarGrid from '../webinar-grid'

// The player reads `document` as soon as it is imported.
const YoutubeVideoPlayer = dynamic(
  () => import('@house-of-wizard/shared/components/block/common/video-player'),
  {
    ssr: false,
    loading: () => <Skeleton className="h-full w-full" />,
  }
)

const RELATED_COUNT = 3

export default function WebinarWatchContent({ slug }: { slug: string }) {
  return (
    <section className="mx-auto w-full max-w-7xl px-4 pt-10 pb-20 sm:px-6 lg:px-8">
      <Recording slug={slug} />
      <RelatedWebinars slug={slug} />
    </section>
  )
}

function Recording({ slug }: { slug: string }) {
  const { data, isLoading, error, refetch } = useQuery(queries.webinars.slug(slug))
  const webinar = data?.data

  if (isLoading) {
    return (
      <Container className="grid gap-7.5 pb-4 lg:pb-6">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="aspect-video w-full rounded-lg" />
      </Container>
    )
  }

  if (error) {
    return (
      <EmptyState
        icon={IconAlertTriangle}
        title="Webinar could not be loaded"
        description={axiosErrorMessage(error)}
        action={<Button onClick={() => refetch()}>Try again</Button>}
      />
    )
  }

  if (!webinar?.recording_url) {
    return (
      <EmptyState
        icon={IconVideoOff}
        title="No Recording Available"
        description="The webinar you are looking for does not have a recording yet."
        action={
          <Button asChild>
            <Link href="/webinar">
              <IconArrowLeft />
              <span>Back</span>
            </Link>
          </Button>
        }
      />
    )
  }

  return (
    <Container className="grid gap-7.5 pb-4 lg:pb-6">
      <h1 className="font-serif text-4xl font-semibold tracking-wide">{webinar.title}</h1>
      <p className="text-base text-muted-foreground sm:text-lg">{webinar.description}</p>
      <div className="aspect-video w-full overflow-hidden rounded-lg bg-muted">
        <YoutubeVideoPlayer src={webinar.recording_url} />
      </div>
    </Container>
  )
}

function RelatedWebinars({ slug }: { slug: string }) {
  // One more than shown, since the webinar being watched may be among them.
  const { data, isLoading } = useQuery(
    queries.webinars.list({ offset: 0, limit: RELATED_COUNT + 1 })
  )
  const related = (data?.data ?? [])
    .filter((webinar) => webinar.slug !== slug)
    .slice(0, RELATED_COUNT)

  return (
    <div className="mt-8 flex flex-col gap-4">
      <div className="flex flex-col gap-1 lg:items-center">
        <h2 className="font-serif text-2xl font-semibold tracking-wide">More Webinars</h2>
        <p className="text-base text-muted-foreground sm:text-lg">
          To become a greater wizard, learn how to analyze Web3 data and start your career in the
          decentralized future.
        </p>
      </div>

      <Separator className="my-2" />

      <WebinarGrid
        webinars={related}
        isLoading={isLoading}
        isSignedIn
        empty={<p className="text-center text-muted-foreground">No other webinars yet.</p>}
      />
    </div>
  )
}
