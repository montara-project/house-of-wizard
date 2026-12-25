import type { AppColumnDef } from '@house-of-wizard/shared/types/column'

import type { Models } from '@/lib/api/models'

import { queries } from '@/lib/api/queries'
import { batchLabel } from '@/lib/labels'

import { actionColumn, columnBuilder } from '../../common/columns'
import RecordActions from '../../common/record-actions'
import ResourceTable from '../../common/resource-table'
import WebinarPlanForm from './form'

const actions = actionColumn<Models.WebinarPlan>(({ record }) => (
  <RecordActions
    record={record}
    name="plan"
    deleteOptions={queries.webinarPlans.delete()}
    form={WebinarPlanForm}
  />
))

const columns = (loading: boolean): AppColumnDef<Models.WebinarPlan>[] => {
  const col = columnBuilder<Models.WebinarPlan>(loading)

  return [
    col.text({ id: 'batch', header: 'Batch', value: (r) => batchLabel(r.webinar_batch) }),
    col.text({ id: 'title', header: 'Title', value: (r) => r.title }),
    col.money({ id: 'base_price', header: 'Base Price', value: (r) => r.base_price }),
    col.text({ id: 'discount', header: 'Discount', value: (r) => `${r.discount}%` }),
    col.money({ id: 'selling_price', header: 'Selling Price', value: (r) => r.selling_price }),
    col.yesNo({ id: 'is_active', header: 'Active', value: (r) => r.is_active }),
    actions,
  ]
}

export default function WebinarPlanTable() {
  return (
    <ResourceTable
      title="Webinar Plans"
      name="Plan"
      columns={columns}
      query={queries.webinarPlans.list}
      form={WebinarPlanForm}
    />
  )
}
