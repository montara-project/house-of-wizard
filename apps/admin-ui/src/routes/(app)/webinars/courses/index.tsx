import { createFileRoute } from '@tanstack/react-router'

import WebinarCourseTable from '@/components/block/webinars/courses/table'
import { pageHead } from '@/lib/page-head'

export const Route = createFileRoute('/(app)/webinars/courses/')({
  head: () => pageHead('Webinar Courses'),
  component: WebinarCourseTable,
})
