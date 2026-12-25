import { Badge } from '@house-of-wizard/shared/components/ui/badge'
import { formatCurrency } from '@house-of-wizard/shared/lib/currency'
import { formatDate } from '@house-of-wizard/shared/lib/date'
import {
  IconCreditCard,
  IconPictureInPictureTop,
  IconUsers,
  IconUsersGroup,
} from '@tabler/icons-react'
import { useQuery } from '@tanstack/react-query'

import type { Models } from '@/lib/api/models'

import { queries } from '@/lib/api/queries'
import { batchLabel } from '@/lib/labels'

import PaymentStatusBadge from '../common/payment-status-badge'
import StatCard from '../common/stat-card'
import { DASHBOARD_PARAMS } from './params'
import RecentListCard from './recent-list-card'

function UserStatusBadge({ user }: { user: Models.User }) {
  if (user.is_blocked) {
    return (
      <Badge variant="destructive" appearance="light" size="sm">
        Blocked
      </Badge>
    )
  }

  return (
    <Badge variant={user.is_active ? 'success' : 'secondary'} appearance="light" size="sm">
      {user.is_active ? 'Active' : 'Inactive'}
    </Badge>
  )
}

function CourseBadges({ course }: { course: Models.Webinar }) {
  return (
    <>
      <Badge variant={course.is_premium ? 'warning' : 'secondary'} appearance="light" size="sm">
        {course.is_premium ? 'Premium' : 'Free'}
      </Badge>
      {!course.is_active && (
        <Badge variant="secondary" appearance="outline" size="sm">
          Inactive
        </Badge>
      )}
    </>
  )
}

export default function Dashboard() {
  const users = useQuery(queries.users.list(DASHBOARD_PARAMS))
  const members = useQuery(queries.webinarMembers.list(DASHBOARD_PARAMS))
  const courses = useQuery(queries.webinars.list(DASHBOARD_PARAMS))
  const transactions = useQuery(queries.transactions.list(DASHBOARD_PARAMS))

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Users"
          value={users.data?.metadata.total}
          description="Registered accounts"
          icon={IconUsers}
          loading={users.isLoading}
        />
        <StatCard
          label="Webinar Members"
          value={members.data?.metadata.total}
          description="Private webinar members"
          icon={IconUsersGroup}
          loading={members.isLoading}
        />
        <StatCard
          label="Mini Courses"
          value={courses.data?.metadata.total}
          description="Active and archived"
          icon={IconPictureInPictureTop}
          loading={courses.isLoading}
        />
        <StatCard
          label="Transactions"
          value={transactions.data?.metadata.total}
          description="All payment statuses"
          icon={IconCreditCard}
          loading={transactions.isLoading}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <RecentListCard
          title="Latest Users"
          to="/users/all"
          query={users}
          emptyText="No users yet"
          heading={(user) => user.fullname}
          detail={(user) => user.email ?? '-'}
          badges={(user) => <UserStatusBadge user={user} />}
        />
        <RecentListCard
          title="Latest Webinar Members"
          to="/webinars/memberships"
          query={members}
          emptyText="No webinar members yet"
          heading={(member) => member.user?.fullname ?? '-'}
          detail={(member) =>
            `${batchLabel(member.webinar_batch)} · ${formatDate(member.start_date)}`
          }
          badges={(member) =>
            member.is_alumni && (
              <Badge variant="info" appearance="light" size="sm">
                Alumni
              </Badge>
            )
          }
        />
        <RecentListCard
          title="Latest Mini Courses"
          to="/mini-courses"
          query={courses}
          emptyText="No mini courses yet"
          heading={(course) => course.title}
          detail={(course) => `${formatDate(course.start_date)} – ${formatDate(course.end_date)}`}
          badges={(course) => <CourseBadges course={course} />}
        />
        <RecentListCard
          title="Latest Transactions"
          to="/transactions/all"
          query={transactions}
          emptyText="No transactions yet"
          heading={(transaction) => formatCurrency(transaction.total)}
          detail={(transaction) =>
            `${transaction.payment_method ?? transaction.provider} · ${formatDate(transaction.created_at)}`
          }
          badges={(transaction) => <PaymentStatusBadge status={transaction.payment_status} />}
        />
      </div>
    </div>
  )
}
