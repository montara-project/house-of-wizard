import { Alert, AlertDescription, AlertTitle } from '@house-of-wizard/shared/components/ui/alert'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardHeading,
  CardTitle,
} from '@house-of-wizard/shared/components/ui/card'
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@house-of-wizard/shared/components/ui/chart'
import { Skeleton } from '@house-of-wizard/shared/components/ui/skeleton'
import { axiosErrorMessage } from '@house-of-wizard/shared/lib/axios-error'
import { useQuery } from '@tanstack/react-query'
import { Bar, BarChart, CartesianGrid, Pie, PieChart, XAxis, YAxis } from 'recharts'

import type { Models } from '@/lib/api/models'

import { queries } from '@/lib/api/queries'

import StatCard from '../common/stat-card'

const statusChartConfig = {
  count: { label: 'Transactions' },
  settlement: { label: 'Settlement', color: 'var(--chart-2)' },
  success: { label: 'Success', color: 'var(--chart-2)' },
  paid: { label: 'Paid', color: 'var(--chart-2)' },
  pending: { label: 'Pending', color: 'var(--chart-3)' },
  canceled: { label: 'Canceled', color: 'var(--chart-4)' },
  failed: { label: 'Failed', color: 'var(--chart-5)' },
} satisfies ChartConfig

const courseChartConfig = {
  attendance_count: { label: 'Attendances', color: 'var(--chart-1)' },
} satisfies ChartConfig

interface ChartCardProps {
  title: string
  description: string
  loading: boolean
  /** Shown in place of the chart when there is nothing to draw. */
  emptyText: string | false
  children: React.ReactNode
}

function ChartCard({ title, description, loading, emptyText, children }: ChartCardProps) {
  const renderContent = () => {
    if (loading) return <Skeleton className="h-80 w-full" />
    if (emptyText) {
      return (
        <p className="text-muted-foreground flex h-80 items-center justify-center text-sm">
          {emptyText}
        </p>
      )
    }
    return children
  }

  return (
    <Card>
      <CardHeader className="py-4">
        <CardHeading>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeading>
      </CardHeader>
      <CardContent>{renderContent()}</CardContent>
    </Card>
  )
}

function StatusChart({ statuses }: { statuses: Models.AnalyticsOverview['transaction_statuses'] }) {
  const data = statuses.map((entry) => ({ ...entry, fill: `var(--color-${entry.status})` }))

  return (
    <ChartContainer
      config={statusChartConfig}
      className="mx-auto h-80 w-full"
      aria-label="Donut chart showing transactions grouped by payment status"
      role="img"
    >
      <PieChart accessibilityLayer>
        <ChartTooltip content={<ChartTooltipContent nameKey="status" hideLabel />} />
        <Pie
          data={data}
          dataKey="count"
          nameKey="status"
          innerRadius={72}
          outerRadius={112}
          paddingAngle={3}
          strokeWidth={2}
        />
        <ChartLegend content={<ChartLegendContent nameKey="status" />} />
      </PieChart>
    </ChartContainer>
  )
}

function CourseChart({ courses }: { courses: Models.AnalyticsOverview['mini_courses'] }) {
  return (
    <div className="w-full overflow-x-auto">
      <ChartContainer
        config={courseChartConfig}
        className="h-105"
        style={{ width: Math.max(720, courses.length * 88) }}
        aria-label="Bar chart comparing attendance counts for each mini course"
        role="img"
      >
        <BarChart accessibilityLayer data={courses} margin={{ left: 12, right: 20, top: 12 }}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="title"
            interval={0}
            tickLine={false}
            axisLine={false}
            tickMargin={12}
            angle={-35}
            textAnchor="end"
            height={130}
            tick={{ fontSize: 11 }}
          />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
          <ChartTooltip content={<ChartTooltipContent />} />
          <Bar
            dataKey="attendance_count"
            fill="var(--color-attendance_count)"
            radius={[4, 4, 0, 0]}
            maxBarSize={36}
          />
        </BarChart>
      </ChartContainer>
    </div>
  )
}

export default function AnalyticsOverview() {
  const { data, isLoading, error } = useQuery(queries.analytics.overview())

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertTitle>The analytics could not be loaded</AlertTitle>
        <AlertDescription>{axiosErrorMessage(error)}</AlertDescription>
      </Alert>
    )
  }

  const statuses = data?.transaction_statuses ?? []
  const courses = data?.mini_courses ?? []
  const totalAttendances = courses.reduce((total, course) => total + course.attendance_count, 0)

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Analytics Overview</h1>
        <p className="text-muted-foreground text-sm">
          Transaction activity, active users, and mini-course attendance.
        </p>
      </header>

      <section
        aria-label="Analytics totals"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard label="Transactions" value={data?.transaction_total} loading={isLoading} />
        <StatCard label="Active Users" value={data?.active_user_total} loading={isLoading} />
        <StatCard label="Mini Courses" value={data?.mini_course_total} loading={isLoading} />
        <StatCard label="Total Attendances" value={data && totalAttendances} loading={isLoading} />
      </section>

      <section aria-label="Analytics charts" className="grid grid-cols-1 gap-4">
        <ChartCard
          title="Transactions by Payment Status"
          description="Every transaction, grouped by its current status."
          loading={isLoading}
          emptyText={statuses.length === 0 && 'No transactions available for this chart.'}
        >
          <StatusChart statuses={statuses} />
        </ChartCard>

        <ChartCard
          title="Mini-Course Attendances"
          description="Attendance totals for every mini course."
          loading={isLoading}
          emptyText={courses.length === 0 && 'No mini courses available.'}
        >
          <CourseChart courses={courses} />
        </ChartCard>
      </section>
    </div>
  )
}
