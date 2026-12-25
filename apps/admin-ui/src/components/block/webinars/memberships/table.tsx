import type { AppColumnDef } from '@house-of-wizard/shared/types/column'

import ExternalLink from '@house-of-wizard/shared/components/block/common/external-link'

import type { Models } from '@/lib/api/models'

import { queries } from '@/lib/api/queries'
import { batchLabel } from '@/lib/labels'

import { actionColumn, columnBuilder } from '../../common/columns'
import RecordActions from '../../common/record-actions'
import ResourceTable from '../../common/resource-table'

const actions = actionColumn<Models.WebinarMember>(({ record }) => (
  <RecordActions
    record={record}
    name="membership"
    deleteOptions={queries.webinarMembers.delete()}
  />
))

const columns = (loading: boolean): AppColumnDef<Models.WebinarMember>[] => {
  const col = columnBuilder<Models.WebinarMember>(loading)

  return [
    col.text({ id: 'fullname', header: 'Full Name', value: (r) => r.user?.fullname }),
    col.text({ id: 'email', header: 'Email', value: (r) => r.user?.email }),
    col.text({ id: 'batch', header: 'Webinar Batch', value: (r) => batchLabel(r.webinar_batch) }),
    col.date({ id: 'start_date', header: 'Start Date', value: (r) => r.start_date }),
    col.date({ id: 'end_date', header: 'End Date', value: (r) => r.end_date }),
    col.custom({
      id: 'certificate_url',
      header: 'Certificate',
      render: (r) => <ExternalLink label="View" link={r.certificate_url} />,
    }),
    col.yesNo({ id: 'is_alumni', header: 'Alumni', value: (r) => r.is_alumni }),
    actions,
  ]
}

export default function WebinarMembershipTable() {
  return (
    <ResourceTable
      title="Webinar Memberships"
      name="Membership"
      columns={columns}
      query={queries.webinarMembers.list}
    />
  )
}
