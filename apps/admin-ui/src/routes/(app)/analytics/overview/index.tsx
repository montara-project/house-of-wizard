import { createFileRoute } from '@tanstack/react-router'

import AnalyticsOverview from '@/components/block/analytics/analytics-overview'
import { pageHead } from '@/lib/page-head'

export const Route = createFileRoute('/(app)/analytics/overview/')({
  head: () => pageHead('Analytics Overview'),
  component: AnalyticsOverview,
})
