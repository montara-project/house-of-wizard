import type { AppColumnDef } from '@house-of-wizard/shared/types/column'
import type { RowData } from '@tanstack/react-table'

import CellItem from '@house-of-wizard/shared/components/block/common/cell-item'
import ExternalLink from '@house-of-wizard/shared/components/block/common/external-link'
import { formatCurrency } from '@house-of-wizard/shared/lib/currency'
import { formatDate } from '@house-of-wizard/shared/lib/date'

interface ColumnOptions<T> {
  id: string
  header: string
  size?: number
  /** Content of the cell; empty content is shown as a dash. */
  render: (record: T) => React.ReactNode
}

/** Column builders for one table: every cell is a skeleton while `loading`. */
export function columnBuilder<T extends RowData>(loading: boolean) {
  const custom = ({ id, header, size, render }: ColumnOptions<T>): AppColumnDef<T> => ({
    id,
    header,
    size,
    enableSorting: false,
    cell: ({ row }) => <CellItem loading={loading}>{render(row.original) || '-'}</CellItem>,
  })

  type ValueColumn<TValue> = Omit<ColumnOptions<T>, 'render'> & { value: (record: T) => TValue }

  return {
    custom,
    text: ({ value, ...column }: ValueColumn<string | number | null | undefined>) =>
      custom({ ...column, render: (record) => <span>{value(record) ?? '-'}</span> }),
    date: ({ value, ...column }: ValueColumn<string | null>) =>
      custom({
        ...column,
        render: (record) => <span>{formatDate(value(record), 'dd MMM yyyy')}</span>,
      }),
    dateTime: ({ value, ...column }: ValueColumn<string | null>) =>
      custom({
        ...column,
        render: (record) => <span>{formatDate(value(record), 'dd MMM yyyy HH:mm')}</span>,
      }),
    money: ({ value, ...column }: ValueColumn<number>) =>
      custom({
        ...column,
        render: (record) => <span className="tabular-nums">{formatCurrency(value(record))}</span>,
      }),
    yesNo: ({ value, ...column }: ValueColumn<boolean>) =>
      custom({ ...column, render: (record) => <span>{value(record) ? 'Yes' : 'No'}</span> }),
    link: ({ value, ...column }: ValueColumn<string | null>) =>
      custom({ ...column, render: (record) => <ExternalLink link={value(record)} /> }),
  }
}

/**
 * Column holding the row's actions. Unlike the others it is never swapped for
 * a skeleton: the cell owns the row's open dialogs, so remounting it on a
 * background refetch would discard them. For the same reason, call this once,
 * outside of any component.
 */
export function actionColumn<T extends RowData>(
  Actions: React.ComponentType<{ record: T }>
): AppColumnDef<T> {
  return {
    id: 'actions',
    header: 'Actions',
    size: 160,
    enableSorting: false,
    cell: ({ row }) => <Actions record={row.original} />,
  }
}
