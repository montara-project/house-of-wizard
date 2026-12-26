'use client'

import type { CSSProperties } from 'react'

import { cn } from '@house-of-wizard/shared/lib/utils'
import { YouTubeVideo } from '@videojs/react/media/youtube-video'
import { NeutralVideoSkin, VideoPlayer } from '@videojs/react/video'
import '@videojs/react/video/neutral-skin.css'

interface YoutubeVideoPlayerProps {
  src: string
  className?: string
}

const SKIN_STYLE = {
  width: '100%',
  height: '100%',
  aspectRatio: '16 / 9',
  '--media-accent-color': 'var(--primary)',
  '--media-accent-text-color': 'var(--primary-foreground)',
  '--media-border-radius': 'var(--radius)',
  '--media-focus-ring-color': 'var(--ring)',
  '--media-font-family': 'var(--font-sans)',
} as CSSProperties

export default function YoutubeVideoPlayer({ src, className }: YoutubeVideoPlayerProps) {
  return (
    <VideoPlayer>
      <NeutralVideoSkin className={cn('h-full w-full', className)} style={SKIN_STYLE}>
        <YouTubeVideo src={src} />
      </NeutralVideoSkin>
    </VideoPlayer>
  )
}
