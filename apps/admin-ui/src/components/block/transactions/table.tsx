import type { AppColumnDef } from '@house-of-wizard/shared/types/column'

import type { Models } from '@/lib/api/models'

import { queries } from '@/lib/api/queries'

import { columnBuilder } from '../common/columns'
import PaymentStatusBadge from '../common/payment-status-badge'
import ResourceTable from '../common/resource-table'

const planTitles = (transaction: Models.Transaction) =>
  transaction.details
    ?.map((detail) => detail.plan_title)
    .filter(Boolean)
    .join(', ')

const columns = (loading: boolean): AppColumnDef<Models.Transaction>[] => {
  const col = columnBuilder<Models.Transaction>(loading)

  return [
    col.dateTime({ id: 'created_at', header: 'Date', value: (r) => r.created_at }),
    col.text({ id: 'user', header: 'User', value: (r) => r.user?.fullname ?? r.user_id }),
    col.custom({ id: 'plans', header: 'Plan', render: planTitles }),
    col.text({ id: 'provider', header: 'Provider', value: (r) => r.provider }),
    col.text({ id: 'payment_method', header: 'Payment Method', value: (r) => r.payment_method }),
    col.money({ id: 'total', header: 'Total', value: (r) => r.total }),
    col.custom({
      id: 'payment_status',
      header: 'Status',
      render: (r) => <PaymentStatusBadge status={r.payment_status} />,
    }),
    col.dateTime({ id: 'payment_date', header: 'Payment Date', value: (r) => r.payment_date }),
  ]
}

export default function TransactionTable() {
  return (
    <ResourceTable
      title="Transactions"
      name="Transaction"
      columns={columns}
      query={queries.transactions.list}
    />
  )
}
