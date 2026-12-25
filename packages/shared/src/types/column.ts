import type { features } from '@house-of-wizard/shared/components/block/common/react-table'
import type { ColumnDef, RowData } from '@tanstack/react-table'

export type BaseColumnProps = {
  loading: boolean
}

/** Column definition bound to the shared table features. */
export type AppColumnDef<T extends RowData> = ColumnDef<typeof features, T, unknown>
