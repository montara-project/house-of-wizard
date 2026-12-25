import { createFileRoute } from '@tanstack/react-router'

import WebinarPlanTable from '@/components/block/webinars/plans/table'
import { pageHead } from '@/lib/page-head'

export const Route = createFileRoute('/(app)/webinars/plans/')({
  head: () => pageHead('Webinar Plans'),
  component: WebinarPlanTable,
})
