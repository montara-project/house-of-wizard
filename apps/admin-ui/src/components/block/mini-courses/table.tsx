import type { AppColumnDef } from '@house-of-wizard/shared/types/column'

import type { Models } from '@/lib/api/models'

import { queries } from '@/lib/api/queries'

import { actionColumn, columnBuilder } from '../common/columns'
import RecordActions from '../common/record-actions'
import ResourceTable from '../common/resource-table'
import MiniCourseForm from './form'

const actions = actionColumn<Models.Webinar>(({ record }) => (
  <RecordActions
    record={record}
    name="mini course"
    deleteOptions={queries.webinars.delete()}
    form={MiniCourseForm}
  />
))

const columns = (loading: boolean): AppColumnDef<Models.Webinar>[] => {
  const col = columnBuilder<Models.Webinar>(loading)

  return [
    col.text({ id: 'title', header: 'Title', value: (r) => r.title }),
    col.text({ id: 'speakers', header: 'Speakers', value: (r) => r.speakers }),
    col.text({ id: 'category', header: 'Category', value: (r) => r.category?.name }),
    col.date({ id: 'start_date', header: 'Start Date', value: (r) => r.start_date }),
    col.date({ id: 'end_date', header: 'End Date', value: (r) => r.end_date }),
    col.link({ id: 'webinar_url', header: 'Webinar URL', value: (r) => r.webinar_url }),
    col.link({ id: 'recording_url', header: 'Recording URL', value: (r) => r.recording_url }),
    col.yesNo({ id: 'is_active', header: 'Active', value: (r) => r.is_active }),
    col.yesNo({ id: 'is_premium', header: 'Premium', value: (r) => r.is_premium }),
    col.text({ id: 'chain_id', header: 'Chain ID', value: (r) => r.chain_id }),
    actions,
  ]
}

export default function MiniCourseTable() {
  return (
    <ResourceTable
      title="Mini Courses"
      name="Mini Course"
      columns={columns}
      query={queries.webinars.list}
      form={MiniCourseForm}
    />
  )
}
