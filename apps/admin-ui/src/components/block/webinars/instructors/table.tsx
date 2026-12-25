import type { AppColumnDef } from '@house-of-wizard/shared/types/column'

import type { Models } from '@/lib/api/models'

import { queries } from '@/lib/api/queries'

import { actionColumn, columnBuilder } from '../../common/columns'
import RecordActions from '../../common/record-actions'
import ResourceTable from '../../common/resource-table'
import InstructorForm from './form'

const actions = actionColumn<Models.Instructor>(({ record }) => (
  <RecordActions
    record={record}
    name="instructor"
    deleteOptions={queries.instructors.delete()}
    form={InstructorForm}
  />
))

const columns = (loading: boolean): AppColumnDef<Models.Instructor>[] => {
  const col = columnBuilder<Models.Instructor>(loading)

  return [
    col.text({ id: 'fullname', header: 'Instructor', value: (r) => r.user?.fullname }),
    col.text({ id: 'email', header: 'Email', value: (r) => r.user?.email }),
    col.text({ id: 'status', header: 'Status', value: (r) => r.status }),
    col.money({ id: 'balance', header: 'Balance', value: (r) => r.balance }),
    col.money({
      id: 'total_withdraw',
      header: 'Total Withdrawal',
      value: (r) => r.total_withdraw,
    }),
    col.money({
      id: 'total_withdraw_fee',
      header: 'Total Withdraw Fee',
      value: (r) => r.total_withdraw_fee,
    }),
    col.yesNo({ id: 'is_active', header: 'Active', value: (r) => r.is_active }),
    col.yesNo({ id: 'is_verified', header: 'Verified', value: (r) => r.is_verified }),
    actions,
  ]
}

export default function InstructorTable() {
  return (
    <ResourceTable
      title="Instructors"
      name="Instructor"
      columns={columns}
      query={queries.instructors.list}
      form={InstructorForm}
    />
  )
}
