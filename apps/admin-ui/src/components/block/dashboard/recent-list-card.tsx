import type { ApiListResponse } from '@house-of-wizard/shared/types/api'
import type { UseQueryResult } from '@tanstack/react-query'

import { Button } from '@house-of-wizard/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardHeading,
  CardTitle,
  CardToolbar,
} from '@house-of-wizard/shared/components/ui/card'
import { Skeleton } from '@house-of-wizard/shared/components/ui/skeleton'
import { IconArrowRight } from '@tabler/icons-react'
import { Link, type LinkProps } from '@tanstack/react-router'

import { DASHBOARD_PARAMS } from './params'

interface RecentListCardProps<T> {
  title: string
  to: LinkProps['to']
  query: UseQueryResult<ApiListResponse<T>>
  emptyText: string
  /** The two lines describing a record. */
  heading: (record: T) => React.ReactNode
  detail: (record: T) => React.ReactNode
  badges?: (record: T) => React.ReactNode
}

function ListSkeleton() {
  return (
    <ul className="divide-border divide-y">
      {Array.from({ length: DASHBOARD_PARAMS.limit }, (_, i) => (
        <li key={i} className="flex flex-col gap-2 px-5 py-3">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3 w-1/3" />
        </li>
      ))}
    </ul>
  )
}

export default function RecentListCard<T extends { id: string }>({
  title,
  to,
  query,
  emptyText,
  heading,
  detail,
  badges,
}: RecentListCardProps<T>) {
  const records = query.data?.data ?? []

  const renderContent = () => {
    if (query.isLoading) return <ListSkeleton />

    if (records.length === 0) {
      return (
        <p className="text-muted-foreground px-5 py-8 text-center text-sm">
          {query.isError ? 'This list could not be loaded.' : emptyText}
        </p>
      )
    }

    return (
      <ul className="divide-border divide-y">
        {records.map((record) => (
          <li key={record.id} className="flex items-center justify-between gap-3 px-5 py-3">
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-medium">{heading(record)}</span>
              <span className="text-muted-foreground truncate text-xs">{detail(record)}</span>
            </div>
            <div className="flex shrink-0 gap-1.5">{badges?.(record)}</div>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <CardHeading>
          <CardTitle className="text-base">{title}</CardTitle>
        </CardHeading>
        <CardToolbar>
          <Button mode="link" underline="solid" asChild>
            <Link to={to}>
              View all
              <IconArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </CardToolbar>
      </CardHeader>
      <CardContent className="p-0">{renderContent()}</CardContent>
    </Card>
  )
}
