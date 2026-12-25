import type { UserInfo } from '@house-of-wizard/shared/types/menu'

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from '@house-of-wizard/shared/components/ui/sidebar'
import { SITE_NAME } from '@house-of-wizard/shared/constants/meta'
import { IconChartArcs } from '@tabler/icons-react'
import { Link } from '@tanstack/react-router'

import { SIDEBAR_MENU } from '@/data/sidebar-menu'

import NavMain from './nav-main'
import NavUser from './nav-user'

type AppSidebarProps = React.ComponentProps<typeof Sidebar> & {
  /** The signed-in user; undefined while the profile loads. */
  user?: UserInfo
  /** True when the profile request failed and no data is available. */
  userError?: boolean
  /** Refetches the profile request, wired to the error state's retry. */
  onRetryUser?: () => void
}

export default function AppSidebar({ user, userError, onRetryUser, ...props }: AppSidebarProps) {
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link to="/dashboard">
                <div className="bg-sidebar-accent text-sidebar-accent-foreground flex aspect-square size-8 items-center justify-center rounded-lg">
                  <IconChartArcs className="size-5" />
                </div>
                <div className="flex flex-col leading-none">
                  <span className="text-base font-medium">{SITE_NAME}</span>
                  <span className="text-xs">Web3 Data Analyst</span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        {SIDEBAR_MENU.map((group) => (
          <NavMain key={group.title} title={group.title} items={group.items} />
        ))}
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} userError={userError} onRetryUser={onRetryUser} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
