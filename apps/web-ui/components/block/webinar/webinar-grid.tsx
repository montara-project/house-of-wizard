import type { Models } from '@/lib/api/models'

import { WebinarCard, WebinarCardSkeleton } from './webinar-card'

interface WebinarGridProps {
  webinars: Models.Webinar[]
  isLoading: boolean
  isSignedIn: boolean
  /** Shown when there is no webinar to list. */
  empty: React.ReactNode
}

/** Webinar cards, with their loading and empty states. */
export default function WebinarGrid({ webinars, isLoading, isSignedIn, empty }: WebinarGridProps) {
  if (!isLoading && webinars.length === 0) return empty

  return (
    <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {isLoading && Array.from({ length: 3 }, (_, index) => <WebinarCardSkeleton key={index} />)}
      {webinars.map((webinar) => (
        <WebinarCard key={webinar.id} webinar={webinar} isSignedIn={isSignedIn} />
      ))}
    </div>
  )
}
