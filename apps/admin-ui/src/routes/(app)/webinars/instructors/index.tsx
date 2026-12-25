import { createFileRoute } from '@tanstack/react-router'

import InstructorTable from '@/components/block/webinars/instructors/table'
import { pageHead } from '@/lib/page-head'

export const Route = createFileRoute('/(app)/webinars/instructors/')({
  head: () => pageHead('Webinar Instructors'),
  component: InstructorTable,
})
