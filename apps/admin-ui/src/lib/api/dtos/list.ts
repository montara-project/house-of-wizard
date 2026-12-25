import type { PaginateDto } from '@house-of-wizard/shared/dtos/paginate'

/** Query every list endpoint accepts. */
export type ListQueryDto = PaginateDto & { search?: string; sorted?: string }
