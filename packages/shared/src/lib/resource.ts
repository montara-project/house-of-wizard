import type { AxiosInstance } from 'axios'

import { HTTP_METHOD, type ResourceMethods } from '@house-of-wizard/shared/types/api'

/**
 * Generate URL with joining path
 * @param paths
 * @returns
 */
function generateURL(paths: string[]): string {
  return paths.join('/')
}

/**
 * Resource - Creates a REST API resource with CRUD operations.
 * Only support single resource api endpoint.
 *
 * @example
 * const user = resource('users', [HTTP_METHOD.GET, HTTP_METHOD.POST])
 * user.index()                           // GET /users
 * user.show(1)                           // GET /users/1
 * user.store({ name: 'John Doe' })       // POST /users
 * user.update(1, { name: 'John Doe' })   // PUT /users/1
 * user.edit(1, { name: 'John Doe' })     // PATCH /users/1
 * user.delete(1)                         // DELETE /users/1
 * @param path
 * @param methods
 * @returns
 */
export function resource<TPath extends string, TMethods extends readonly HTTP_METHOD[], TData>(
  fetchInstance: AxiosInstance,
  path: TPath,
  methods: TMethods
): ResourceMethods<TData> {
  const fetchApi = fetchInstance
  const api: Partial<ResourceMethods<TData>> = {}

  // For List and Get By ID
  if (methods.includes(HTTP_METHOD.GET)) {
    api.list = (params?: Record<string, unknown>) => {
      const url = generateURL([path])
      return fetchApi.get(url, { params })
    }

    api.get = (id: string | number) => {
      const url = generateURL([path, String(id)])
      return fetchApi.get(url)
    }
  }

  // For Create
  if (methods.includes(HTTP_METHOD.POST)) {
    api.store = (data?: Record<string, unknown>) => {
      const url = generateURL([path])
      return fetchApi.post(url, data)
    }
  }

  // For Update
  if (methods.includes(HTTP_METHOD.PUT)) {
    api.update = (id: string | number, data?: Record<string, unknown>) => {
      const url = generateURL([path, String(id)])
      return fetchApi.put(url, data)
    }
  }

  // For Update Partial
  if (methods.includes(HTTP_METHOD.PATCH)) {
    api.edit = (id: string | number, data?: Record<string, unknown>) => {
      const url = generateURL([path, String(id)])
      return fetchApi.patch(url, data)
    }
  }

  // For Delete
  if (methods.includes(HTTP_METHOD.DELETE)) {
    api.delete = (id: string | number) => {
      const url = generateURL([path, String(id)])
      return fetchApi.delete(url)
    }
  }

  return api as ResourceMethods<TData>
}
