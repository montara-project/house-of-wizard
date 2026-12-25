'use client'

import type { AttendanceType } from '@house-of-wizard/shared/types/webinar'

import EmptyState from '@house-of-wizard/shared/components/block/common/empty-state'
import { Badge } from '@house-of-wizard/shared/components/ui/badge'
import { Skeleton } from '@house-of-wizard/shared/components/ui/skeleton'
import { axiosErrorMessage } from '@house-of-wizard/shared/lib/axios-error'
import { formatDate } from '@house-of-wizard/shared/lib/date'
import { capitalizeFirstLetter } from '@house-of-wizard/shared/lib/string'
import { IconAlertTriangle, IconCalendarCheck } from '@tabler/icons-react'
import { useQuery } from '@tanstack/react-query'

import type { Models } from '@/lib/api/models'

import { queries } from '@/lib/api/queries'

const TYPE_VARIANT: Record<AttendanceType, 'secondary' | 'info'> = {
  MINI_COURSE: 'secondary',
  PRIVATE: 'info',
}

// ponytail: shows the latest 100, the API's cap; add paging if anyone attends more.
const LATEST = { offset: 0, limit: 100 }

export default function AttendanceContent() {
  const { data, error, isLoading } = useQuery(queries.webinars.myAttendances(LATEST))
  const attendances = data?.data ?? []

  if (error) {
    return (
      <EmptyState
        icon={IconAlertTriangle}
        title="Attendances could not be loaded"
        description={axiosErrorMessage(error)}
      />
    )
  }

  if (!isLoading && attendances.length === 0) {
    return (
      <EmptyState
        icon={IconCalendarCheck}
        title="No Attendances Yet"
        description="Your webinar attendance history will appear here once you join a webinar session."
      />
    )
  }

  return (
    <ul className="flex flex-col gap-3">
      {isLoading &&
        Array.from({ length: 3 }, (_, index) => <Skeleton key={index} className="h-16 w-full" />)}
      {attendances.map((attendance) => (
        <AttendanceItem key={attendance.id} attendance={attendance} />
      ))}
    </ul>
  )
}

function AttendanceItem({ attendance }: { attendance: Models.WebinarAttendanceLog }) {
  return (
    <li className="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3">
      <div className="flex min-w-0 flex-col gap-1">
        <p className="truncate text-sm font-medium text-foreground">{attendance.webinar.title}</p>
        <p className="text-xs text-muted-foreground">{formatDate(attendance.attendance_at)}</p>
      </div>
      <Badge
        variant={TYPE_VARIANT[attendance.type]}
        appearance="outline"
        className="ml-3 shrink-0 tracking-wide"
      >
        {capitalizeFirstLetter(attendance.type)}
      </Badge>
    </li>
  )
}
