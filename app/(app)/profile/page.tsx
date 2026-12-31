import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { ProfileView } from '@/features/profile/profile-view'
import { isApiError, toRouteError } from '@/lib/api/errors'
import { requireUser } from '@/lib/auth/dal'
import { userService } from '@/services/users'
import type { UserProfile } from '@/types'

export const metadata: Metadata = {
  title: 'Profil saya',
  description: 'Kelola nama, jabatan, dan bio yang tampil di direktori tim Niskala.',
}

async function loadProfile(): Promise<UserProfile> {
  try {
    return await userService.getMe()
  } catch (error) {
    if (isApiError(error) && error.status === 401) redirect('/login')
    throw toRouteError(error)
  }
}

export default async function ProfilePage() {
  await requireUser()
  const profile = await loadProfile()

  return <ProfileView profile={profile} />
}
