import { RecentActivityCard } from '@/features/dashboard/recent-activity-card'
import { RefreshButton } from '@/features/dashboard/refresh-button'
import { DashboardShortcuts } from '@/features/dashboard/shortcuts'
import { SummaryCards } from '@/features/dashboard/summary-cards'
import { UrgentTasksCard } from '@/features/dashboard/urgent-tasks-card'
import { formatLongDate, getGreeting } from '@/lib/format/date'
import type { ActivityItem, DashboardSummary, UserSummary } from '@/types'

type DashboardViewProps = {
  user: UserSummary
  summary: DashboardSummary
  activities: ActivityItem[]
}

export function DashboardView({ user, summary, activities }: DashboardViewProps) {
  const now = new Date()
  const firstName = user.name.split(/\s+/)[0] || user.name

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-1.5">
          <p className="text-sm leading-5 font-medium text-muted-foreground">
            <time dateTime={now.toISOString()}>{formatLongDate(now)}</time>
          </p>
          <h1 className="text-2xl leading-tight font-semibold tracking-tight text-balance text-foreground sm:text-3xl">
            {getGreeting(now)}, {firstName}
          </h1>
          <p className="text-base leading-relaxed text-pretty text-muted-foreground">
            Berikut ringkasan pekerjaanmu hari ini.
          </p>
        </div>
        <RefreshButton />
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="order-1 lg:col-span-3">
          <DashboardShortcuts />
        </div>

        <div className="order-2 lg:order-3 lg:col-span-2">
          <UrgentTasksCard tasks={summary.urgentTasks} totalCount={summary.urgentTaskCount} />
        </div>

        <div className="order-3 lg:order-2 lg:col-span-3">
          <SummaryCards summary={summary} />
        </div>

        <div className="order-4 lg:col-start-3 lg:row-start-3">
          <RecentActivityCard activities={activities} />
        </div>
      </div>
    </div>
  )
}
