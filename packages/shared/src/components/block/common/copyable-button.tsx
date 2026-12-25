'use client'

import { IconCheck, IconCopy } from '@tabler/icons-react'
import { useCallback, useState } from 'react'

const TEXT_SIZES = { sm: 'text-xs', md: 'text-sm', lg: 'text-base' } as const

interface CopyableButtonProps {
  value: string
  /** Show only the first and last 8 characters. */
  shortened?: boolean
  size?: keyof typeof TEXT_SIZES
}

export default function CopyableButton({
  value,
  shortened = true,
  size = 'md',
}: CopyableButtonProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(value).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    })
  }, [value])

  const label = shortened ? `${value.slice(0, 8)}…${value.slice(-8)}` : value

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`group flex items-center gap-1 font-mono transition-colors ${TEXT_SIZES[size]}`}
      title={value}
    >
      <span className="group-hover:cursor-pointer group-hover:underline">{label}</span>
      <span className="text-muted-foreground/50 group-hover:text-muted-foreground transition-colors group-hover:cursor-pointer group-hover:underline">
        {copied ? (
          <IconCheck className="h-3 w-3 text-green-500" />
        ) : (
          <IconCopy className="h-3 w-3" />
        )}
      </span>
    </button>
  )
}
