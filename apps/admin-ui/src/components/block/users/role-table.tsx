import type { AppColumnDef } from '@house-of-wizard/shared/types/column'

import CopyableButton from '@house-of-wizard/shared/components/block/common/copyable-button'

import type { Models } from '@/lib/api/models'

import { queries } from '@/lib/api/queries'

import { columnBuilder } from '../common/columns'
import ResourceTable from '../common/resource-table'

const columns = (loading: boolean): AppColumnDef<Models.Role>[] => {
  const col = columnBuilder<Models.Role>(loading)

  return [
    col.custom({ id: 'id', header: 'ID', render: (r) => <CopyableButton value={r.id} /> }),
    col.text({ id: 'name', header: 'Name', value: (r) => r.name }),
  ]
}

export default function RoleTable() {
  return <ResourceTable title="Roles" name="Role" columns={columns} query={queries.roles.list} />
}
