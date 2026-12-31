import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'

import { ProjectDetailView } from '@/features/projects/project-detail-view'
import { isApiError, toRouteError } from '@/lib/api/errors'
import { requireUser } from '@/lib/auth/dal'
import { projectService } from '@/services/projects'
import { taskService } from '@/services/tasks'
import { userService } from '@/services/users'
import type { ActivityItem, Project, Task, UserSummary } from '@/types'

type ProjectDetailPageProps = {
  params: Promise<{ projectId: string }>
}

export async function generateMetadata({ params }: ProjectDetailPageProps): Promise<Metadata> {
  const { projectId } = await params
  try {
    const project = await projectService.getById(projectId)
    return {
      title: project.name,
      description: project.description ?? `Detail proyek ${project.name}: anggota, progres, tugas, dan aktivitas.`,
    }
  } catch {
    return { title: 'Detail proyek' }
  }
}

async function loadProjectDetail(projectId: string): Promise<{
  project: Project
  tasks: Task[]
  activities: ActivityItem[]
  users: UserSummary[]
}> {
  try {
    const [project, tasksPage, activityPage, usersPage] = await Promise.all([
      projectService.getById(projectId),
      taskService.list({ projectId, limit: 100 }),
      projectService.listActivity(projectId, { limit: 8 }),
      userService.list({ limit: 100 }),
    ])
    return {
      project,
      tasks: tasksPage.data,
      activities: activityPage.data,
      users: usersPage.data,
    }
  } catch (error) {
    if (isApiError(error) && error.status === 404) notFound()
    if (isApiError(error) && error.status === 401) redirect('/login')
    throw toRouteError(error)
  }
}

export default async function ProjectDetailPage({ params }: ProjectDetailPageProps) {
  const { projectId } = await params
  const user = await requireUser()
  const { project, tasks, activities, users } = await loadProjectDetail(projectId)

  return (
    <ProjectDetailView
      project={project}
      tasks={tasks}
      activities={activities}
      users={users}
      currentUserId={user.id}
      renderedAt={new Date().toISOString()}
    />
  )
}
