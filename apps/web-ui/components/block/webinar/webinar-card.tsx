import { Badge } from '@house-of-wizard/shared/components/ui/badge'
import { Button } from '@house-of-wizard/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardHeading,
  CardTitle,
  CardToolbar,
} from '@house-of-wizard/shared/components/ui/card'
import { Skeleton } from '@house-of-wizard/shared/components/ui/skeleton'
import { IconArrowRight, IconUsers } from '@tabler/icons-react'
import Link from 'next/link'

import type { Models } from '@/lib/api/models'

import { signInPath } from '@/lib/auth/return-path'
import { formatSchedule } from '@/lib/schedule'

interface WebinarCardProps {
  webinar: Models.Webinar
  isSignedIn: boolean
}

export function WebinarCard({ webinar, isSignedIn }: WebinarCardProps) {
  const participants = webinar.total_participant ?? 0

  return (
    <Card className="h-full w-full" variant="accent">
      <CardHeader>
        <CardHeading>
          <CardTitle className="inline-flex w-fit items-center rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold tracking-wide text-primary">
            {webinar.speakers}
          </CardTitle>
        </CardHeading>
        <CardToolbar>
          <Badge variant="outline" aria-label={`${participants} participants`}>
            <IconUsers aria-hidden="true" className="text-primary" />
            <span>{participants}</span>
          </Badge>
        </CardToolbar>
      </CardHeader>
      <CardContent className="mt-auto flex flex-col py-4">
        <div className="min-h-24 flex-1 space-y-2">
          <h3 className="line-clamp-2 text-base leading-snug font-semibold text-foreground">
            {webinar.title}
          </h3>
          <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
            {webinar.description}
          </p>
        </div>
        <div className="mt-6 flex items-center justify-between text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          <span>Schedule</span>
          <span className="text-sm font-medium text-foreground normal-case">
            {formatSchedule(webinar.start_date)}
          </span>
        </div>
      </CardContent>
      <CardFooter className="justify-center">
        <WatchButton webinar={webinar} isSignedIn={isSignedIn} />
      </CardFooter>
    </Card>
  )
}

function WatchButton({ webinar, isSignedIn }: WebinarCardProps) {
  const watchPath = `/webinar/watch/${webinar.slug}`

  if (!webinar.recording_url) {
    return (
      <Button className="h-10 w-full" variant="secondary" disabled>
        <span className="font-medium tracking-wide">No Recording</span>
      </Button>
    )
  }

  if (!isSignedIn) {
    return (
      <Button className="h-10 w-full rounded-xl" asChild>
        <Link href={signInPath(watchPath)}>
          <span className="font-serif font-semibold tracking-wider">Sign In to Watch</span>
          <IconArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
        </Link>
      </Button>
    )
  }

  return (
    <Button className="h-10 w-full" asChild>
      <Link href={watchPath}>
        <span className="font-medium tracking-wide">Watch Recording</span>
      </Link>
    </Button>
  )
}

export function WebinarCardSkeleton() {
  return (
    <div className="h-full w-full rounded-2xl border border-border/70 bg-card p-5 shadow-xs">
      <div className="flex h-full flex-col gap-3">
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-30 rounded-full" />
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
        <Skeleton className="h-6 w-56 max-w-full" />
        <Skeleton className="h-4 w-64 max-w-full" />
        <Skeleton className="h-4 w-60 max-w-full" />

        <div className="mt-4 flex flex-row justify-between">
          <Skeleton className="h-4 w-30" />
          <Skeleton className="h-4 w-20" />
        </div>

        <Skeleton className="mt-3 h-10 w-full" />
      </div>
    </div>
  )
}
