import type { NavGroup } from '@house-of-wizard/shared/types/menu'

import {
  IconChartBar,
  IconLayoutDashboard,
  IconPictureInPictureTop,
  IconReceipt,
  IconTableShare,
  IconUsers,
} from '@tabler/icons-react'

export const SIDEBAR_MENU: NavGroup[] = [
  {
    title: 'Platform',
    items: [
      { title: 'Dashboard', url: '/dashboard', icon: IconLayoutDashboard, items: [] },
      { title: 'Mini Courses', url: '/mini-courses', icon: IconPictureInPictureTop, items: [] },
      {
        title: 'Private Webinar',
        url: '/webinars',
        icon: IconTableShare,
        items: [
          { title: 'Courses', url: '/webinars/courses' },
          { title: 'Instructor', url: '/webinars/instructors' },
          { title: 'Membership', url: '/webinars/memberships' },
          { title: 'Batch', url: '/webinars/batches' },
          { title: 'Plan', url: '/webinars/plans' },
        ],
      },
    ],
  },
  {
    title: 'Marketing',
    items: [
      {
        title: 'Transaction',
        url: '/transactions',
        icon: IconReceipt,
        items: [{ title: 'All', url: '/transactions/all' }],
      },
      {
        title: 'Analytics',
        url: '/analytics',
        icon: IconChartBar,
        items: [{ title: 'Overview', url: '/analytics/overview' }],
      },
    ],
  },
  {
    title: 'Settings',
    items: [
      {
        title: 'Users',
        url: '/users',
        icon: IconUsers,
        items: [
          { title: 'All Users', url: '/users/all' },
          { title: 'Roles', url: '/users/roles' },
        ],
      },
    ],
  },
]
