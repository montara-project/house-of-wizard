import { createFileRoute, Outlet } from '@tanstack/react-router'

import SidebarLayout from '@/components/layout/sidebar/layout'
import { requireAdmin } from '@/lib/auth/handler'

/** Every route under (app) requires a signed-in admin. */
export const Route = createFileRoute('/(app)')({
  beforeLoad: requireAdmin,
  component: RouteComponent,
})

function RouteComponent() {
  return (
    <SidebarLayout>
      <Outlet />
    </SidebarLayout>
  )
}
