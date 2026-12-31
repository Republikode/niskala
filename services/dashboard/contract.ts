import type { ActivityItem, DashboardSummary, ListParams, Paginated } from '@/types'

// Endpoints: GET /dashboard/summary, GET /dashboard/activities
export interface DashboardService {
  getSummary(): Promise<DashboardSummary>
  listActivities(params?: ListParams): Promise<Paginated<ActivityItem>>
}
