import { createFileRoute } from '@tanstack/react-router'

import Dashboard from '@/components/block/dashboard/dashboard'
import { pageHead } from '@/lib/page-head'

export const Route = createFileRoute('/(app)/dashboard/')({
  head: () => pageHead('Dashboard'),
  component: Dashboard,
})
