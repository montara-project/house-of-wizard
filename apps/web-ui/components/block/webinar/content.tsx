'use client'

import EmptyState from '@house-of-wizard/shared/components/block/common/empty-state'
import { Button } from '@house-of-wizard/shared/components/ui/button'
import { Input, InputWrapper } from '@house-of-wizard/shared/components/ui/input'
import { useDebounce } from '@house-of-wizard/shared/hooks/use-debounce'
import { axiosErrorMessage } from '@house-of-wizard/shared/lib/axios-error'
import {
  IconAlertTriangle,
  IconArrowLeft,
  IconArrowRight,
  IconSearch,
  IconVideoOff,
} from '@tabler/icons-react'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { parseAsInteger, useQueryState } from 'nuqs'

import { queries } from '@/lib/api/queries'

import WebinarGrid from './webinar-grid'

const PAGE_SIZE = 9

export default function WebinarContent({ isSignedIn }: { isSignedIn: boolean }) {
  const [search, setSearch] = useQueryState('search', { defaultValue: '' })
  const [queryPage, setPage] = useQueryState('page', parseAsInteger.withDefault(1))
  const page = Math.max(queryPage, 1)
  const term = useDebounce({ value: search.trim(), delay: 300 })

  const { data, isLoading, error, refetch } = useQuery(
    queries.webinars.list({
      offset: (page - 1) * PAGE_SIZE,
      limit: PAGE_SIZE,
      search: term || undefined,
    })
  )

  const pageCount = Math.ceil((data?.metadata.total ?? 0) / PAGE_SIZE)

  const changeSearch = (value: string) => {
    setSearch(value)
    setPage(null)
  }

  return (
    <section className="mx-auto w-full max-w-7xl px-4 pt-10 pb-20 sm:px-6 lg:px-8">
      <div className="flex flex-col">
        <p className="text-center text-xs font-semibold tracking-[0.3em] text-gold uppercase">
          Live Sessions
        </p>
        <h1 className="mt-3 text-center font-serif text-4xl font-bold tracking-wide text-foreground sm:text-5xl">
          Webinar
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-center text-lg text-muted-foreground">
          To become a greater wizard, learn how to analyze Web3 data and start your career in the
          decentralized future.
        </p>
      </div>

      <div className="mx-auto mt-8 max-w-sm">
        <InputWrapper className="h-10">
          <IconSearch aria-hidden="true" />
          <Input
            type="search"
            aria-label="Search webinars"
            placeholder="Search..."
            value={search}
            onChange={(e) => changeSearch(e.target.value)}
          />
        </InputWrapper>
      </div>

      <div className="mt-8">
        <WebinarGrid
          webinars={data?.data ?? []}
          isLoading={isLoading}
          isSignedIn={isSignedIn}
          empty={
            error ? (
              <LoadError message={axiosErrorMessage(error)} onRetry={refetch} />
            ) : (
              <NoWebinars />
            )
          }
        />
      </div>

      {pageCount > 1 && (
        <nav aria-label="Webinar pages" className="mt-8 flex items-center justify-center gap-4">
          <Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            <IconArrowLeft />
            <span>Previous</span>
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {page} of {pageCount}
          </span>
          <Button variant="outline" disabled={page >= pageCount} onClick={() => setPage(page + 1)}>
            <span>Next</span>
            <IconArrowRight />
          </Button>
        </nav>
      )}
    </section>
  )
}

function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <EmptyState
      icon={IconAlertTriangle}
      title="Webinars could not be loaded"
      description={message}
      action={<Button onClick={onRetry}>Try again</Button>}
    />
  )
}

function NoWebinars() {
  return (
    <EmptyState
      icon={IconVideoOff}
      title="No webinars found"
      description="New sessions are announced soon — explore the private cohort in the meantime."
      action={
        <Button variant="outline" asChild>
          <Link href="/webinar/batch">
            <span>View the Private Cohort</span>
            <IconArrowRight />
          </Link>
        </Button>
      }
    />
  )
}
