import type { Metadata } from 'next'

import ProfileContent from '@/components/block/profile/content'
import { requireSession } from '@/lib/auth/handler'

export const metadata: Metadata = { title: 'Profile' }

export default async function ProfilePage() {
  await requireSession('/profile')

  return <ProfileContent />
}
