import { createFileRoute } from '@tanstack/react-router'

import TransactionTable from '@/components/block/transactions/table'
import { pageHead } from '@/lib/page-head'

export const Route = createFileRoute('/(app)/transactions/all/')({
  head: () => pageHead('Transactions'),
  component: TransactionTable,
})
