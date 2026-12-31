import { requireSessionUserId } from '@/lib/auth/guard'
import { toActivityItem, toTask } from '@/mocks/mappers'
import { runMockScenario } from '@/mocks/scenarios'
import { getMockStore } from '@/mocks/store'
import type {
  ActivityItem,
  DashboardSummary,
  DashboardUrgentTask,
  ListParams,
  Paginated,
} from '@/types'

import type { DashboardService } from './contract'

const URGENT_WINDOW_MS = 48 * 60 * 60 * 1000
const WEEK_MS = 7 * 24 * 60 * 60 * 1000
const URGENT_TASKS_LIMIT = 5
const DEFAULT_ACTIVITY_LIMIT = 20
const MAX_ACTIVITY_LIMIT = 50

const EMPTY_SUMMARY: DashboardSummary = {
  activeProjects: 0,
  totalProjects: 0,
  openTasks: 0,
  completedTasksThisWeek: 0,
  urgentTaskCount: 0,
  urgentTasks: [],
}

export const mockDashboardService: DashboardService = {
  async getSummary(): Promise<DashboardSummary> {
    const scenario = await runMockScenario('dashboard')
    if (scenario === 'empty') return EMPTY_SUMMARY

    const userId = await requireSessionUserId()
    const { projects, tasks } = getMockStore()
    const now = Date.now()
    const weekAgo = now - WEEK_MS

    const myTasks = tasks.filter((task) => task.assigneeId === userId)
    const openTasks = myTasks.filter((task) => task.status !== 'done')
    const completedThisWeek = myTasks.filter(
      (task) =>
        task.status === 'done' &&
        task.completedAt !== null &&
        new Date(task.completedAt).getTime() >= weekAgo,
    )

    const urgentRecords = openTasks
      .filter(
        (task) => task.dueDate !== null && new Date(task.dueDate).getTime() <= now + URGENT_WINDOW_MS,
      )
      .sort((a, b) => new Date(a.dueDate ?? 0).getTime() - new Date(b.dueDate ?? 0).getTime())

    const urgentTasks: DashboardUrgentTask[] = urgentRecords
      .slice(0, URGENT_TASKS_LIMIT)
      .map((record) => ({
        ...toTask(record),
        projectName: projects.find((project) => project.id === record.projectId)?.name ?? null,
      }))

    return {
      activeProjects: projects.filter((project) => project.status === 'active').length,
      totalProjects: projects.length,
      openTasks: openTasks.length,
      completedTasksThisWeek: completedThisWeek.length,
      urgentTaskCount: urgentRecords.length,
      urgentTasks,
    }
  },

  async listActivities(params?: ListParams): Promise<Paginated<ActivityItem>> {
    const scenario = await runMockScenario('dashboard')
    if (scenario === 'empty') return { data: [], meta: { nextCursor: null, total: 0 } }

    await requireSessionUserId()
    const { activities } = getMockStore()

    const limit = Math.min(
      Math.max(Math.trunc(params?.limit ?? DEFAULT_ACTIVITY_LIMIT), 1),
      MAX_ACTIVITY_LIMIT,
    )
    const parsedOffset = Number.parseInt(params?.cursor ?? '0', 10)
    const start = Number.isFinite(parsedOffset) && parsedOffset > 0 ? parsedOffset : 0

    const search = params?.search?.trim().toLowerCase()
    const sorted = [...activities]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .filter((activity) => !search || activity.message.toLowerCase().includes(search))

    const page = sorted.slice(start, start + limit)
    const nextOffset = start + page.length

    return {
      data: page.map(toActivityItem),
      meta: {
        nextCursor: nextOffset < sorted.length ? String(nextOffset) : null,
        total: sorted.length,
      },
    }
  },
}
