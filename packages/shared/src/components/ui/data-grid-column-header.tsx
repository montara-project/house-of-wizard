'use client'

import { Button } from '@house-of-wizard/shared/components/ui/button'
import { useDataGrid } from '@house-of-wizard/shared/components/ui/data-grid'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@house-of-wizard/shared/components/ui/dropdown-menu'
import { cn } from '@house-of-wizard/shared/lib/utils'
import { type Column, type RowData } from '@tanstack/react-table'
import {
  ArrowDown,
  ArrowLeft,
  ArrowLeftToLine,
  ArrowRight,
  ArrowRightToLine,
  ArrowUp,
  Check,
  ChevronsUpDown,
  PinOff,
  Settings2,
} from 'lucide-react'
import { type HTMLAttributes, type ReactNode } from 'react'

const SORT_ICONS = { asc: ArrowUp, desc: ArrowDown, none: ChevronsUpDown } as const

interface DataGridColumnHeaderProps<TData extends RowData> extends HTMLAttributes<HTMLDivElement> {
  column: Column<any, TData>
  title?: string
  icon?: ReactNode
  pinnable?: boolean
  filter?: ReactNode
  visibility?: boolean
}

function DataGridColumnHeader<TData extends RowData>({
  column,
  title = '',
  icon,
  className,
  filter,
  visibility = false,
}: DataGridColumnHeaderProps<TData>) {
  const { isLoading, table, props, recordCount } = useDataGrid()

  const sorted = column.getIsSorted()
  const SortIcon = SORT_ICONS[sorted || 'none']

  // The order state stays empty until the first move, so start from the rendered order.
  const columnOrder = table.getAllLeafColumns().map((item) => item.id)
  const orderedIds = table.state.columnOrder?.length ? table.state.columnOrder : columnOrder
  const columnIndex = orderedIds.indexOf(column.id)
  const targetIndex = { left: columnIndex - 1, right: columnIndex + 1 }

  const canMove = (direction: 'left' | 'right') => targetIndex[direction] in orderedIds

  const moveColumn = (direction: 'left' | 'right') => {
    if (!canMove(direction)) return

    const newOrder = orderedIds.filter((id: string) => id !== column.id)
    newOrder.splice(targetIndex[direction], 0, column.id)
    table.setColumnOrder(newOrder)
  }

  /** Unsorted, ascending, descending, then unsorted again. */
  const cycleSorting = () => {
    if (sorted === 'desc') {
      column.clearSorting()
      return
    }
    column.toggleSorting(sorted === 'asc')
  }

  /** Sort in this direction, or clear the sort when it is already active. */
  const toggleDirection = (direction: 'asc' | 'desc') => {
    if (sorted === direction) {
      column.clearSorting()
      return
    }
    column.toggleSorting(direction === 'desc')
  }

  const headerLabel = () => {
    return (
      <div
        className={cn(
          'text-secondary-foreground/80 inline-flex h-full items-center gap-1.5 text-[0.8125rem] leading-[calc(1.125/0.8125)] font-normal [&_svg]:size-3.5 [&_svg]:opacity-60',
          className
        )}
      >
        {icon}
        {title}
      </div>
    )
  }

  const headerButton = () => {
    return (
      <Button
        variant="ghost"
        className={cn(
          'text-secondary-foreground/80 hover:bg-secondary data-[state=open]:bg-secondary hover:text-foreground data-[state=open]:text-foreground -ms-2 h-7 rounded-md px-2 font-normal',
          className
        )}
        disabled={isLoading || recordCount === 0}
        onClick={cycleSorting}
      >
        {icon}
        {title}

        {column.getCanSort() && <SortIcon className="mt-px size-[0.7rem]!" />}
      </Button>
    )
  }

  const headerPin = () => {
    return (
      <Button
        mode="icon"
        size="sm"
        variant="ghost"
        className="-me-1 size-7 rounded-md"
        onClick={() => column.pin(false)}
        aria-label={`Unpin ${title} column`}
        title={`Unpin ${title} column`}
      >
        <PinOff className="size-3.5! opacity-50!" aria-hidden="true" />
      </Button>
    )
  }

  const headerControls = () => {
    return (
      <div className="flex h-full items-center justify-between gap-1.5">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>{headerButton()}</DropdownMenuTrigger>
          <DropdownMenuContent className="w-40" align="start">
            {filter && <DropdownMenuLabel>{filter}</DropdownMenuLabel>}

            {filter && (column.getCanSort() || column.getCanPin() || visibility) && (
              <DropdownMenuSeparator />
            )}

            {column.getCanSort() && (
              <>
                <DropdownMenuItem
                  onClick={() => toggleDirection('asc')}
                  disabled={!column.getCanSort()}
                >
                  <ArrowUp className="size-3.5!" />
                  <span className="grow">Asc</span>
                  {sorted === 'asc' && <Check className="text-primary size-4 opacity-100!" />}
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => toggleDirection('desc')}
                  disabled={!column.getCanSort()}
                >
                  <ArrowDown className="size-3.5!" />
                  <span className="grow">Desc</span>
                  {sorted === 'desc' && <Check className="text-primary size-4 opacity-100!" />}
                </DropdownMenuItem>
              </>
            )}

            {(filter || column.getCanSort()) &&
              (column.getCanSort() || column.getCanPin() || visibility) && (
                <DropdownMenuSeparator />
              )}

            {props.tableLayout?.columnsPinnable && column.getCanPin() && (
              <>
                <DropdownMenuItem
                  onClick={() => column.pin(column.getIsPinned() === 'start' ? false : 'start')}
                >
                  <ArrowLeftToLine className="size-3.5!" aria-hidden="true" />
                  <span className="grow">Pin to left</span>
                  {column.getIsPinned() === 'start' && (
                    <Check className="text-primary size-4 opacity-100!" />
                  )}
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => column.pin(column.getIsPinned() === 'end' ? false : 'end')}
                >
                  <ArrowRightToLine className="size-3.5!" aria-hidden="true" />
                  <span className="grow">Pin to right</span>
                  {column.getIsPinned() === 'end' && (
                    <Check className="text-primary size-4 opacity-100!" />
                  )}
                </DropdownMenuItem>
              </>
            )}

            {props.tableLayout?.columnsMovable && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => moveColumn('left')}
                  disabled={!canMove('left') || column.getIsPinned() !== false}
                >
                  <ArrowLeft className="size-3.5!" aria-hidden="true" />
                  <span>Move to Left</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => moveColumn('right')}
                  disabled={!canMove('right') || column.getIsPinned() !== false}
                >
                  <ArrowRight className="size-3.5!" aria-hidden="true" />
                  <span>Move to Right</span>
                </DropdownMenuItem>
              </>
            )}

            {props.tableLayout?.columnsVisibility &&
              visibility &&
              (column.getCanSort() || column.getCanPin() || filter) && <DropdownMenuSeparator />}

            {props.tableLayout?.columnsVisibility && visibility && (
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <Settings2 className="size-3.5!" />
                  <span>Columns</span>
                </DropdownMenuSubTrigger>
                <DropdownMenuPortal>
                  <DropdownMenuSubContent>
                    {table
                      .getAllColumns()
                      .filter((col) => typeof col.accessorFn !== 'undefined' && col.getCanHide())
                      .map((col) => {
                        return (
                          <DropdownMenuCheckboxItem
                            key={col.id}
                            checked={col.getIsVisible()}
                            onSelect={(event) => event.preventDefault()}
                            onCheckedChange={(value) => col.toggleVisibility(!!value)}
                            className="capitalize"
                          >
                            {col.columnDef.meta?.headerTitle || col.id}
                          </DropdownMenuCheckboxItem>
                        )
                      })}
                  </DropdownMenuSubContent>
                </DropdownMenuPortal>
              </DropdownMenuSub>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
        {props.tableLayout?.columnsPinnable &&
          column.getCanPin() &&
          column.getIsPinned() &&
          headerPin()}
      </div>
    )
  }

  if (
    props.tableLayout?.columnsMovable ||
    (props.tableLayout?.columnsVisibility && visibility) ||
    (props.tableLayout?.columnsPinnable && column.getCanPin()) ||
    filter
  ) {
    return headerControls()
  }

  if (column.getCanSort() || (props.tableLayout?.columnsResizable && column.getCanResize())) {
    return <div className="flex h-full items-center">{headerButton()}</div>
  }

  return headerLabel()
}

export { DataGridColumnHeader, type DataGridColumnHeaderProps }
