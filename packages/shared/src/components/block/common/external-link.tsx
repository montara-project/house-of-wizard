'use client'

import { Button } from '@house-of-wizard/shared/components/ui/button'
import { IconExternalLink } from '@tabler/icons-react'

interface ExternalLinkProps {
  label?: string
  link: string | null | undefined
}

export default function ExternalLink({ label = 'Visit', link }: ExternalLinkProps) {
  if (!link) {
    return '-'
  }

  return (
    <Button mode="link" underline="solid" asChild>
      <a href={link} target="_blank" rel="noreferrer">
        {label}
        <IconExternalLink />
      </a>
    </Button>
  )
}
