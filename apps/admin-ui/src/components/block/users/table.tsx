import type { AppColumnDef } from '@house-of-wizard/shared/types/column'

import CopyableButton from '@house-of-wizard/shared/components/block/common/copyable-button'

import type { Models } from '@/lib/api/models'

import { queries } from '@/lib/api/queries'

import { columnBuilder } from '../common/columns'
import ResourceTable from '../common/resource-table'

const columns = (loading: boolean): AppColumnDef<Models.User>[] => {
  const col = columnBuilder<Models.User>(loading)

  return [
    col.text({ id: 'fullname', header: 'Full Name', value: (r) => r.fullname }),
    col.text({ id: 'email', header: 'Email', value: (r) => r.email }),
    col.text({ id: 'role', header: 'Role', value: (r) => r.role?.name }),
    col.yesNo({ id: 'is_active', header: 'Active', value: (r) => r.is_active }),
    col.yesNo({ id: 'is_blocked', header: 'Blocked', value: (r) => r.is_blocked }),
    col.custom({
      id: 'wallet_address',
      header: 'Wallet Address',
      render: (r) => r.wallet_address && <CopyableButton value={r.wallet_address} />,
    }),
    col.date({ id: 'created_at', header: 'Registered At', value: (r) => r.created_at }),
  ]
}

export default function UserTable() {
  return <ResourceTable title="Users" name="User" columns={columns} query={queries.users.list} />
}
