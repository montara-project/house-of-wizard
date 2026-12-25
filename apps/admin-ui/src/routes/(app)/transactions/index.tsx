import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/(app)/transactions/')({
  beforeLoad: () => {
    throw redirect({ to: '/transactions/all', replace: true })
  },
})
