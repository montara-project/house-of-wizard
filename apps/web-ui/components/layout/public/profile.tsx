'use client'

import { Button } from '@house-of-wizard/shared/components/ui/button'
import { RainbowButton } from '@house-of-wizard/shared/components/ui/rainbow-button'
import { cn } from '@house-of-wizard/shared/lib/utils'
import { IconUser } from '@tabler/icons-react'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'

import { queries } from '@/lib/api/queries'

interface ProfileProps {
  isSignedIn: boolean
  isMobile?: boolean
}

/** Header action: the signed-in user's profile, or the way to sign in. */
export default function Profile({ isSignedIn, isMobile }: ProfileProps) {
  const { data } = useQuery({ ...queries.auth.profile(), enabled: isSignedIn })

  if (isSignedIn) {
    return (
      <Button className={cn(isMobile && 'w-full')} variant="outline" asChild>
        <Link href="/profile">
          <IconUser />
          <span className="max-w-40 truncate">{data?.data.fullname ?? 'Profile'}</span>
        </Link>
      </Button>
    )
  }

  return (
    <RainbowButton
      className={cn(
        'h-10 rounded-lg font-serif font-semibold tracking-wider',
        isMobile && 'w-full'
      )}
      asChild
    >
      <Link href="/sign-in">
        <span>Get Access</span>
      </Link>
    </RainbowButton>
  )
}
