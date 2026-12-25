import { createFileRoute } from '@tanstack/react-router'

import MiniCourseTable from '@/components/block/mini-courses/table'
import { pageHead } from '@/lib/page-head'

export const Route = createFileRoute('/(app)/mini-courses/')({
  head: () => pageHead('Mini Courses'),
  component: MiniCourseTable,
})
