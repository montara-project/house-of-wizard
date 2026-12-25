import { createFileRoute } from '@tanstack/react-router'

import WebinarMembershipTable from '@/components/block/webinars/memberships/table'
import { pageHead } from '@/lib/page-head'

export const Route = createFileRoute('/(app)/webinars/memberships/')({
  head: () => pageHead('Webinar Memberships'),
  component: WebinarMembershipTable,
})
