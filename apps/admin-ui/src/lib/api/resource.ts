import type { HTTP_METHOD, ResourceMethods } from '@house-of-wizard/shared/types/api'

import { resource } from '@house-of-wizard/shared/lib/resource'

import { api } from './client-fetch'

/** CRUD calls for one API resource, limited to the given methods. */
export function clientResource<TData>(
  path: string,
  methods: readonly HTTP_METHOD[]
): ResourceMethods<TData> {
  return resource(api, path, methods)
}
