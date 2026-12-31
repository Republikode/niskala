import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { ProjectCard } from '@/features/projects/project-card'
import { ProjectsView } from '@/features/projects/projects-view'
import { isApiError, toRouteError } from '@/lib/api/errors'
import { requireUser } from '@/lib/auth/dal'
import { isProjectStatus } from '@/lib/constants/projects'
import { projectService } from '@/services/projects'
import { userService } from '@/services/users'
import type { ProjectStatus } from '@/types'

export const metadata: Metadata = {
  title: 'Proyek',
  description: 'Daftar dan progres proyek tim: cari, filter status, dan buka detail proyek.',
}

type ProjectsPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

function readParam(value: string | string[] | undefined): string {
  return typeof value === 'string' ? value.trim().slice(0, 100) : ''
}

async function loadProjects(search: string, status: ProjectStatus | '') {
  try {
    const [projectsPage, usersPage] = await Promise.all([
      projectService.list({
        search: search || undefined,
        status: status || undefined,
        limit: 50,
      }),
      userService.list({ limit: 100 }),
    ])
    return {
      projects: projectsPage.data,
      total: projectsPage.meta.total ?? projectsPage.data.length,
      users: usersPage.data,
    }
  } catch (error) {
    if (isApiError(error) && error.status === 401) redirect('/login')
    throw toRouteError(error)
  }
}

export default async function ProjectsPage({ searchParams }: ProjectsPageProps) {
  const params = await searchParams
  const search = readParam(params.q)
  const rawStatus = readParam(params.status)
  const status: ProjectStatus | '' = isProjectStatus(rawStatus) ? rawStatus : ''

  const user = await requireUser()
  const { projects, total, users } = await loadProjects(search, status)

  return (
    <ProjectsView
      users={users}
      currentUserId={user.id}
      filters={{ search, status }}
      total={total}
    >
      <ul className="grid gap-4 sm:grid-cols-2">
        {projects.map((project) => (
          <ProjectCard key={project.id} project={project} />
        ))}
      </ul>
    </ProjectsView>
  )
}
