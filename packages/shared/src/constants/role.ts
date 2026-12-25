/** Built-in roles, with the ids the API seeds. */
export const ROLE_ID = {
  SUPER_ADMIN: '673c0385-d8d3-4f6f-8c42-f53f5a16c234',
  ADMIN: '61b9e035-9289-48e0-9b2f-7ac2f7348266',
  USER: '2dff426e-82ae-458c-91fd-0d4123038a06',
  INSTRUCTOR: '334f369e-2ab1-434e-8f9b-f9c57c89ec87',
} as const

/** Whether the role may use the admin app. */
export function isAdminRole(roleId: string | null | undefined): boolean {
  return roleId === ROLE_ID.SUPER_ADMIN || roleId === ROLE_ID.ADMIN
}
