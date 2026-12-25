import { createFileRoute } from '@tanstack/react-router'

import WebinarBatchTable from '@/components/block/webinars/batches/table'
import { pageHead } from '@/lib/page-head'

export const Route = createFileRoute('/(app)/webinars/batches/')({
  head: () => pageHead('Webinar Batches'),
  component: WebinarBatchTable,
})
