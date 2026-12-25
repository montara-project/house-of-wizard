import { createFileRoute } from '@tanstack/react-router'

import UserTable from '@/components/block/users/table'
import { pageHead } from '@/lib/page-head'

export const Route = createFileRoute('/(app)/users/all/')({
  head: () => pageHead('Users'),
  component: UserTable,
})
