'use client'

import { cn } from '@house-of-wizard/shared/lib/utils'
import {
  type Icon,
  IconActivity,
  IconCalendarCheck,
  IconLock,
  IconLogout,
  IconUser,
} from '@tabler/icons-react'

import { signOut } from '@/lib/auth/session'

export type ProfileTab = 'attendances' | 'general' | 'security' | 'activity'

interface ProfileSidebarProps {
  activeTab: ProfileTab
  onTabChange: (tab: ProfileTab) => void
}

const TABS: { id: ProfileTab; label: string; icon: Icon }[] = [
  { id: 'attendances', label: 'Attendances', icon: IconCalendarCheck },
  { id: 'general', label: 'General', icon: IconUser },
  { id: 'security', label: 'Security', icon: IconLock },
  { id: 'activity', label: 'Activity', icon: IconActivity },
]

const ITEM_CLASS =
  'flex w-full items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring'

export function ProfileSidebar({ activeTab, onTabChange }: ProfileSidebarProps) {
  const logout = async () => {
    await signOut()
    // A full load, so nothing of the account stays in memory.
    window.location.assign('/')
  }

  return (
    <nav
      aria-label="Profile"
      className="flex w-full shrink-0 justify-between lg:w-56 lg:flex-col lg:justify-start"
    >
      <ul className="flex flex-row gap-1 lg:flex-col">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id
          return (
            <li key={tab.id}>
              <button
                type="button"
                onClick={() => onTabChange(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  ITEM_CLASS,
                  isActive
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                )}
              >
                <tab.icon aria-hidden="true" className="h-5 w-5" />
                <span className="sr-only lg:not-sr-only">{tab.label}</span>
              </button>
            </li>
          )
        })}
      </ul>
      <div className="lg:mt-4">
        <button
          type="button"
          onClick={logout}
          className={cn(ITEM_CLASS, 'text-destructive hover:bg-destructive/10')}
        >
          <IconLogout aria-hidden="true" className="h-5 w-5" />
          <span className="sr-only lg:not-sr-only">Logout</span>
        </button>
      </div>
    </nav>
  )
}
