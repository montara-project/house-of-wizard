import type { AppColumnDef } from '@house-of-wizard/shared/types/column'

import type { Models } from '@/lib/api/models'

import { queries } from '@/lib/api/queries'

import { actionColumn, columnBuilder } from '../../common/columns'
import RecordActions from '../../common/record-actions'
import ResourceTable from '../../common/resource-table'
import WebinarBatchForm from './form'

const actions = actionColumn<Models.WebinarBatch>(({ record }) => (
  <RecordActions
    record={record}
    name="batch"
    deleteOptions={queries.webinarBatches.delete()}
    form={WebinarBatchForm}
  />
))

const columns = (loading: boolean): AppColumnDef<Models.WebinarBatch>[] => {
  const col = columnBuilder<Models.WebinarBatch>(loading)

  return [
    col.text({
      id: 'instructor',
      header: 'Instructor',
      value: (r) => r.instructor?.user?.fullname,
    }),
    col.text({ id: 'assistant', header: 'Assistant', value: (r) => r.assistant?.user?.fullname }),
    col.text({ id: 'name', header: 'Name', value: (r) => r.name }),
    col.text({ id: 'batch', header: 'Batch', value: (r) => r.batch }),
    col.text({ id: 'type', header: 'Type', value: (r) => r.type }),
    col.text({ id: 'duration', header: 'Duration', value: (r) => r.duration }),
    col.date({ id: 'start_date', header: 'Start Date', value: (r) => r.start_date }),
    col.date({ id: 'end_date', header: 'End Date', value: (r) => r.end_date }),
    col.yesNo({ id: 'is_active', header: 'Active', value: (r) => r.is_active }),
    actions,
  ]
}

export default function WebinarBatchTable() {
  return (
    <ResourceTable
      title="Webinar Batches"
      name="Batch"
      columns={columns}
      query={queries.webinarBatches.list}
      form={WebinarBatchForm}
    />
  )
}
