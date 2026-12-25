import type { Icon } from '@tabler/icons-react'

import { Card, CardContent } from '@house-of-wizard/shared/components/ui/card'
import { Skeleton } from '@house-of-wizard/shared/components/ui/skeleton'

interface StatCardProps {
  label: string
  value: number | undefined
  loading: boolean
  description?: string
  icon?: Icon
}

export default function StatCard({
  label,
  value,
  loading,
  description,
  icon: IconComp,
}: StatCardProps) {
  return (
    <Card>
      <CardContent className="flex items-start justify-between gap-4 p-5">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-muted-foreground text-sm font-medium">{label}</span>
          {loading ? (
            <Skeleton className="h-8 w-20" />
          ) : (
            <span className="text-2xl font-semibold tabular-nums">
              {value?.toLocaleString('id-ID') ?? '-'}
            </span>
          )}
          {description && <span className="text-muted-foreground text-xs">{description}</span>}
        </div>
        {IconComp && (
          <div className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg">
            <IconComp className="size-5" aria-hidden="true" />
          </div>
        )}
      </CardContent>
    </Card>
  )
}
