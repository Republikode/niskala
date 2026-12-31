import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { TasksView, type TaskFilters } from '@/features/tasks/tasks-view'
import { isApiError, toRouteError } from '@/lib/api/errors'
import { requireUser } from '@/lib/auth/dal'
import { isTaskPriority } from '@/lib/constants/tasks'
import { projectService } from '@/services/projects'
import { taskService } from '@/services/tasks'
import { userService } from '@/services/users'
import type { Project, Task, UserSummary } from '@/types'

export const metadata: Metadata = {
  title: 'Tasks',
  description: 'Papan Kanban tugas tim: To Do, In Progress, Done, lengkap dengan filter dan detail.',
}

type TasksPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

function readParam(value: string | string[] | undefined): string {
  return typeof value === 'string' ? value.trim().slice(0, 100) : ''
}

async function loadOptions(): Promise<{ projects: Project[]; users: UserSummary[] }> {
  try {
    const [projectsPage, usersPage] = await Promise.all([
      projectService.list({ limit: 50 }),
      userService.list({ limit: 100 }),
    ])
    return { projects: projectsPage.data, users: usersPage.data }
  } catch (error) {
    if (isApiError(error) && error.status === 401) redirect('/login')
    throw toRouteError(error)
  }
}

async function loadBoard(
  filters: TaskFilters,
  selectedTaskId: string,
): Promise<{ tasks: Task[]; selectedTask: Task | null }> {
  try {
    const listPromise = taskService.list({
      search: filters.search || undefined,
      priority: filters.priority || undefined,
      assigneeId: filters.assigneeId || undefined,
      projectId: filters.projectId || undefined,
      limit: 100,
    })
    const selectedPromise = selectedTaskId
      ? taskService.getById(selectedTaskId).catch((error: unknown) => {
          if (isApiError(error) && error.status === 404) return null
          throw toRouteError(error)
        })
      : Promise.resolve(null)

    const [tasksPage, selectedTask] = await Promise.all([listPromise, selectedPromise])
    return { tasks: tasksPage.data, selectedTask }
  } catch (error) {
    if (isApiError(error) && error.status === 401) redirect('/login')
    throw toRouteError(error)
  }
}

export default async function TasksPage({ searchParams }: TasksPageProps) {
  const params = await searchParams
  const search = readParam(params.q)
  const rawPriority = readParam(params.priority)
  const rawAssignee = readParam(params.assignee)
  const rawProject = readParam(params.project)
  const selectedTaskId = readParam(params.task)

  const user = await requireUser()
  const { projects, users } = await loadOptions()

  const filters: TaskFilters = {
    search,
    priority: isTaskPriority(rawPriority) ? rawPriority : '',
    assigneeId: users.some((candidate) => candidate.id === rawAssignee) ? rawAssignee : '',
    projectId: projects.some((candidate) => candidate.id === rawProject) ? rawProject : '',
  }

  const { tasks, selectedTask } = await loadBoard(filters, selectedTaskId)

  return (
    <TasksView
      tasks={tasks}
      projects={projects}
      users={users}
      currentUserId={user.id}
      filters={filters}
      initialSelectedTask={selectedTask}
      renderedAt={new Date().toISOString()}
    />
  )
}
