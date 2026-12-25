'use client'

import { useState } from 'react'

import ActivityContent from './activity'
import AttendanceContent from './attendance'
import GeneralContent from './general'
import SecurityContent from './security'
import { ProfileSidebar, type ProfileTab } from './sidebar'

const TAB_CONTENT: Record<ProfileTab, React.ComponentType> = {
  attendances: AttendanceContent,
  general: GeneralContent,
  security: SecurityContent,
  activity: ActivityContent,
}

export default function ProfileContent() {
  const [activeTab, setActiveTab] = useState<ProfileTab>('attendances')
  const TabContent = TAB_CONTENT[activeTab]

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <h1 className="sr-only">Profile</h1>
      <div className="flex flex-col gap-6 py-8 lg:flex-row lg:py-12">
        <ProfileSidebar activeTab={activeTab} onTabChange={setActiveTab} />
        <div className="min-w-0 flex-1">
          <TabContent />
        </div>
      </div>
    </section>
  )
}
