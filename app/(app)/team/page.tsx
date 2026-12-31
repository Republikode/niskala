import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { TeamView } from '@/features/team/team-view'
import { isApiError, toRouteError } from '@/lib/api/errors'
import { requireUser } from '@/lib/auth/dal'
import { isUserRole } from '@/lib/constants/team'
import { userService } from '@/services/users'
import type { UserRole } from '@/types'

export const metadata: Metadata = {
  title: 'Tim',
  description:
    'Direktori anggota tim: cari berdasarkan nama atau jabatan, filter peran, dan buka profil anggota.',
}

type TeamPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

function readParam(value: string | string[] | undefined): string {
  return typeof value === 'string' ? value.trim().slice(0, 100) : ''
}

async function loadMembers(search: string, role: UserRole | '') {
  try {
    const page = await userService.list({
      search: search || undefined,
      role: role || undefined,
      limit: 100,
    })
    return { members: page.data, total: page.meta.total ?? page.data.length }
  } catch (error) {
    if (isApiError(error) && error.status === 401) redirect('/login')
    throw toRouteError(error)
  }
}

export default async function TeamPage({ searchParams }: TeamPageProps) {
  const params = await searchParams
  const search = readParam(params.q)
  const rawRole = readParam(params.role)
  const role: UserRole | '' = isUserRole(rawRole) ? rawRole : ''

  const user = await requireUser()
  const { members, total } = await loadMembers(search, role)

  return (
    <TeamView
      members={members}
      currentUserId={user.id}
      filters={{ search, role }}
      total={total}
    />
  )
}
