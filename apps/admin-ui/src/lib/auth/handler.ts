import { isAdminRole } from '@house-of-wizard/shared/constants/role'
import { hasStoredSession } from '@house-of-wizard/shared/lib/token-storage'
import { redirect } from '@tanstack/react-router'

import { queries } from '../api/queries'
import { getQueryClient } from '../providers/react-query'

/**
 * Whether an admin is signed in. The user comes from the shared profile query,
 * so the route guard and the sidebar ask the API once.
 */
async function isAdminSignedIn(): Promise<boolean> {
  if (!hasStoredSession()) return false

  try {
    const profile = await getQueryClient().ensureQueryData(queries.auth.profile())
    return isAdminRole(profile.data.role_id)
  } catch {
    return false
  }
}

/** Send anyone but a signed-in admin to the sign-in page. */
export async function requireAdmin() {
  if (!(await isAdminSignedIn())) {
    throw redirect({ to: '/sign-in', replace: true })
  }
}

/** Send an admin who is already signed in to `href`. */
export async function redirectIfAuthenticated(href: string) {
  if (await isAdminSignedIn()) {
    throw redirect({ to: href })
  }
}
