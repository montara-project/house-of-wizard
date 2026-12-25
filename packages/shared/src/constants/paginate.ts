import type { PaginateDto } from '@house-of-wizard/shared/dtos/paginate'
import type { ApiListResponse } from '@house-of-wizard/shared/types/api'

/** Default list page: first page, ten rows (the server default limit). */
export const DEFAULT_PAGINATE: Required<PaginateDto> = {
  offset: 0,
  limit: 10,
}

export function getTotal<TModel>(data: ApiListResponse<TModel> | undefined) {
  return data?.metadata?.total ?? 0
}
