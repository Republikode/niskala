import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'

import { MemberProfileView } from '@/features/team/member-profile-view'
import { isApiError, toRouteError } from '@/lib/api/errors'
import { requireUser } from '@/lib/auth/dal'
import { projectService } from '@/services/projects'
import { taskService } from '@/services/tasks'
import { userService } from '@/services/users'
import type { Project, Task, UserProfile } from '@/types'

type MemberProfilePageProps = {
  params: Promise<{ userId: string }>
}

export async function generateMetadata({ params }: MemberProfilePageProps): Promise<Metadata> {
  const { userId } = await params
  try {
    const member = await userService.getById(userId)
    return {
      title: member.name,
      description: `Profil ${member.name} (${member.jobTitle}) di direktori tim Niskala.`,
    }
  } catch {
    return { title: 'Profil anggota' }
  }
}

async function loadMemberProfile(userId: string): Promise<{
  member: UserProfile
  projects: Project[]
  tasks: Task[]
}> {
  let member: UserProfile
  try {
    member = await userService.getById(userId)
  } catch (error) {
    if (isApiError(error) && error.status === 404) notFound()
    if (isApiError(error) && error.status === 401) redirect('/login')
    throw toRouteError(error)
  }

  try {
    const [projectsPage, tasksPage] = await Promise.all([
      projectService.list({ limit: 50 }),
      taskService.list({ assigneeId: member.id, limit: 100 }),
    ])
    return {
      member,
      projects: projectsPage.data.filter((project) =>
        project.members.some((projectMember) => projectMember.id === member.id),
      ),
      tasks: tasksPage.data,
    }
  } catch (error) {
    if (isApiError(error) && error.status === 401) redirect('/login')
    throw toRouteError(error)
  }
}

export default async function MemberProfilePage({ params }: MemberProfilePageProps) {
  const { userId } = await params
  const currentUser = await requireUser()
  const { member, projects, tasks } = await loadMemberProfile(userId)

  return (
    <MemberProfileView
      member={member}
      projects={projects}
      tasks={tasks}
      isSelf={member.id === currentUser.id}
      renderedAt={new Date().toISOString()}
    />
  )
}
