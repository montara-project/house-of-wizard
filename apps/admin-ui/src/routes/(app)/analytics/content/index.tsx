import { createFileRoute } from '@tanstack/react-router'

import AnalyticsOverview from '@/components/block/analytics/analytics-overview'
import { pageHead } from '@/lib/page-head'

export const Route = createFileRoute('/(app)/analytics/content/')({
  head: () => pageHead('Analytics Content Performance'),
  component: AnalyticsOverview,
})
