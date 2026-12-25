import type { Icon } from '@tabler/icons-react'

export type NavSubItem = {
  title: string
  url: string
}

export type NavMainItem = {
  title: string
  url: string
  icon: Icon
  items: NavSubItem[]
}

export type NavGroup = {
  title: string
  items: NavMainItem[]
}

export type UserInfo = {
  name: string
  email: string
}
