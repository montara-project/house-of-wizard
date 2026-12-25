import EmptyState from '@house-of-wizard/shared/components/block/common/empty-state'
import { IconActivity } from '@tabler/icons-react'

import ProfileCard from './profile-card'

export default function ActivityContent() {
  return (
    <ProfileCard title="Activity">
      <EmptyState
        icon={IconActivity}
        title="No Activity Yet"
        description="Your recent activities will appear here once you start interacting with the platform."
      />
    </ProfileCard>
  )
}
