import type { ApiListResponse } from '@house-of-wizard/shared/types/api'
import type { AppColumnDef } from '@house-of-wizard/shared/types/column'

import EmptyState from '@house-of-wizard/shared/components/block/common/empty-state'
import ReactTable from '@house-of-wizard/shared/components/block/common/react-table'
import SectionCard from '@house-of-wizard/shared/components/block/common/section-card'
import { Button } from '@house-of-wizard/shared/components/ui/button'
import { Input, InputWrapper } from '@house-of-wizard/shared/components/ui/input'
import { getTotal } from '@house-of-wizard/shared/constants/paginate'
import { useDebounce } from '@house-of-wizard/shared/hooks/use-debounce'
import { usePaginationQuery } from '@house-of-wizard/shared/hooks/use-pagination-query'
import { toastAxiosError } from '@house-of-wizard/shared/lib/axios-error'
import { IconPlus, IconSearch } from '@tabler/icons-react'
import { useQuery, type UseQueryOptions } from '@tanstack/react-query'
import { parseAsString, useQueryStates } from 'nuqs'
import { useEffect, useMemo, useState } from 'react'

import type { ListQueryDto } from '@/lib/api/dtos/list'

import type { RecordFormProps } from './record-actions'

interface ResourceTableProps<T extends { id: string }> {
  title: string
  /** What a record is called, capitalised: `Mini Course`. */
  name: string
  /** Declared outside the component, so the table keeps its columns. */
  columns: (loading: boolean) => AppColumnDef<T>[]
  // The key is a plain array: each resource builds its own.
  query: (
    params: ListQueryDto
  ) => UseQueryOptions<ApiListResponse<T>, Error, ApiListResponse<T>, any>
  /** Form that creates a record; leave out when the admin cannot. */
  form?: React.ComponentType<RecordFormProps<T>>
}

/** A searchable, paginated list of one resource. Its state lives in the URL. */
export default function ResourceTable<T extends { id: string }>({
  title,
  name,
  columns: buildColumns,
  query,
  form: Form,
}: ResourceTableProps<T>) {
  const [openAdd, setOpenAdd] = useState(false)
  const { offset, limit, pageIndex } = usePaginationQuery()

  // A new search starts from the first page of its results.
  const [{ search }, setParams] = useQueryStates({ search: parseAsString, page: parseAsString })
  const debouncedSearch = useDebounce({ value: search ?? '', delay: 500 })

  const { data, isFetching, isError, error } = useQuery(
    query({ offset, limit, ...(debouncedSearch && { search: debouncedSearch }) })
  )
  const records = data?.data ?? []
  const isEmpty = !isFetching && records.length === 0

  useEffect(() => {
    if (isError) toastAxiosError(error)
  }, [isError, error])

  const columns = useMemo(() => buildColumns(isFetching), [buildColumns, isFetching])

  const addButton = Form && (
    <Button className="h-8.5 rounded-lg" onClick={() => setOpenAdd(true)}>
      <IconPlus />
      <span>Add {name}</span>
    </Button>
  )

  const label = title.toLowerCase()

  const renderRecords = () => {
    if (!isEmpty) {
      return (
        <ReactTable
          columns={columns}
          data={records}
          total={getTotal(data)}
          pageIndex={pageIndex}
          pageSize={limit}
        />
      )
    }

    if (isError) {
      return <EmptyState title={`Could not load ${label}`} description="Try again in a moment." />
    }

    return (
      <EmptyState
        title={`No ${label} found`}
        description={search ? 'Adjust the search and try again.' : undefined}
      />
    )
  }

  return (
    <SectionCard
      title={title}
      toolbar={
        <div className="flex flex-row flex-wrap items-center gap-2">
          <InputWrapper className="w-full sm:w-72">
            <IconSearch />
            <Input
              type="search"
              aria-label={`Search ${label}`}
              placeholder="Search..."
              value={search ?? ''}
              onChange={(e) => void setParams({ search: e.target.value || null, page: null })}
            />
          </InputWrapper>
          {addButton}
        </div>
      }
    >
      {renderRecords()}

      {Form && openAdd && <Form onOpenChange={setOpenAdd} />}
    </SectionCard>
  )
}
