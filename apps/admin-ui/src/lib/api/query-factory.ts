import type {
  ApiDeleteResponse,
  ApiListResponse,
  ResourceMethods,
} from '@house-of-wizard/shared/types/api'

import { mutationOptions, queryOptions } from '@tanstack/react-query'

import { getQueryClient } from '@/lib/providers/react-query'

import type { ListQueryDto } from './dtos/list'

/** The API's cap on `limit`. */
const MAX_LIMIT = 100

/** List query of a resource, keyed by the parameters it was asked with. */
export function listQuery<TModel, TParams extends ListQueryDto = ListQueryDto>(
  key: string,
  service: Pick<ResourceMethods<TModel>, 'list'>
) {
  return (params: TParams) =>
    queryOptions<ApiListResponse<TModel>>({
      queryKey: [key, 'list', params],
      queryFn: async () => {
        const res = await service.list(params)
        return res.data
      },
    })
}

/**
 * Records offered by a form select.
 *
 * ponytail: only the first 100 are offered; search in the select if a
 * resource ever outgrows that.
 */
export function optionsQuery<TModel, TFilter extends object = object>(
  key: string,
  service: Pick<ResourceMethods<TModel>, 'list'>
) {
  const list = listQuery<TModel>(key, service)
  return (filter?: TFilter) => list({ offset: 0, limit: MAX_LIMIT, ...filter })
}

/** Create, or with an id replace, a record. Refreshes the resource's lists. */
export function saveMutation<TModel, TDto extends Record<string, unknown>>(
  key: string,
  service: Pick<ResourceMethods<TModel>, 'store' | 'update'>
) {
  return (id?: string) =>
    mutationOptions({
      mutationFn: async (body: TDto) => {
        const res = id ? await service.update(id, body) : await service.store(body)
        return res.data
      },
      onSuccess: () => getQueryClient().invalidateQueries({ queryKey: [key] }),
    })
}

/** Remove a record. Refreshes the resource's lists. */
export function deleteMutation(key: string, service: Pick<ResourceMethods<unknown>, 'delete'>) {
  return () =>
    mutationOptions<ApiDeleteResponse, Error, string>({
      mutationFn: async (id) => {
        const res = await service.delete(id)
        return res.data
      },
      onSuccess: () => getQueryClient().invalidateQueries({ queryKey: [key] }),
    })
}
