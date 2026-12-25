import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/(app)/webinars/')({
  beforeLoad: () => {
    throw redirect({ to: '/webinars/courses', replace: true })
  },
})
