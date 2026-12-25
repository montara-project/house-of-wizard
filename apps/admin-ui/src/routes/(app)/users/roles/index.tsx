import { createFileRoute } from '@tanstack/react-router'

import RoleTable from '@/components/block/users/role-table'
import { pageHead } from '@/lib/page-head'

export const Route = createFileRoute('/(app)/users/roles/')({
  head: () => pageHead('Roles'),
  component: RoleTable,
})
