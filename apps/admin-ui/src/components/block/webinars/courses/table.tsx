import type { AppColumnDef } from '@house-of-wizard/shared/types/column'

import type { Models } from '@/lib/api/models'

import { queries } from '@/lib/api/queries'
import { batchLabel } from '@/lib/labels'

import { actionColumn, columnBuilder } from '../../common/columns'
import RecordActions from '../../common/record-actions'
import ResourceTable from '../../common/resource-table'
import WebinarCourseForm from './form'

const actions = actionColumn<Models.WebinarPrivate>(({ record }) => (
  <RecordActions
    record={record}
    name="course"
    deleteOptions={queries.webinarPrivates.delete()}
    form={WebinarCourseForm}
  />
))

const columns = (loading: boolean): AppColumnDef<Models.WebinarPrivate>[] => {
  const col = columnBuilder<Models.WebinarPrivate>(loading)

  return [
    col.text({ id: 'batch', header: 'Batch', value: (r) => batchLabel(r.webinar_batch) }),
    col.text({ id: 'title', header: 'Title', value: (r) => r.title }),
    col.text({
      id: 'instructor',
      header: 'Instructor',
      value: (r) => r.instructor?.user?.fullname,
    }),
    col.text({ id: 'category', header: 'Category', value: (r) => r.category?.name }),
    col.date({ id: 'start_date', header: 'Start Date', value: (r) => r.start_date }),
    col.date({ id: 'end_date', header: 'End Date', value: (r) => r.end_date }),
    col.link({ id: 'webinar_url', header: 'Webinar URL', value: (r) => r.webinar_url }),
    col.link({ id: 'recording_url', header: 'Recording URL', value: (r) => r.recording_url }),
    col.money({
      id: 'recording_price',
      header: 'Recording Price',
      value: (r) => r.recording_price,
    }),
    col.yesNo({ id: 'is_practice', header: 'Practice', value: (r) => r.is_practice }),
    col.yesNo({ id: 'is_active', header: 'Active', value: (r) => r.is_active }),
    actions,
  ]
}

export default function WebinarCourseTable() {
  return (
    <ResourceTable
      title="Webinar Private Courses"
      name="Course"
      columns={columns}
      query={queries.webinarPrivates.list}
      form={WebinarCourseForm}
    />
  )
}
