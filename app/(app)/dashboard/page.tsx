import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { DashboardView } from '@/features/dashboard/dashboard-view'
import { isApiError, toRouteError } from '@/lib/api/errors'
import { requireUser } from '@/lib/auth/dal'
import { dashboardService } from '@/services/dashboard'
import type { ActivityItem, DashboardSummary } from '@/types'

export const metadata: Metadata = {
  title: 'Dashboard',
  description: 'Ringkasan proyek aktif, tugas terbuka, tugas mendesak, dan aktivitas terbaru tim.',
}

async function loadDashboard(): Promise<{
  summary: DashboardSummary
  activities: ActivityItem[]
}> {
  try {
    const [summary, activityPage] = await Promise.all([
      dashboardService.getSummary(),
      dashboardService.listActivities({ limit: 6 }),
    ])
    return { summary, activities: activityPage.data }
  } catch (error) {
    if (isApiError(error) && error.status === 401) redirect('/login')
    throw toRouteError(error)
  }
}

export default async function DashboardPage() {
  const user = await requireUser()
  const { summary, activities } = await loadDashboard()

  return <DashboardView user={user} summary={summary} activities={activities} />
}
