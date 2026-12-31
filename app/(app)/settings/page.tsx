import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { SettingsView } from '@/features/settings/settings-view'
import { isApiError, toRouteError } from '@/lib/api/errors'
import { requireUser } from '@/lib/auth/dal'
import { isHttp } from '@/lib/api/config'
import { settingsService } from '@/services/settings'
import type { UserSettings } from '@/types'

export const metadata: Metadata = {
  title: 'Settings',
  description:
    'Kelola profil akun, preferensi notifikasi, kata sandi, dan sesi akun workspace Niskala.',
}

async function loadSettings(): Promise<UserSettings> {
  try {
    return await settingsService.get()
  } catch (error) {
    if (isApiError(error) && error.status === 401) redirect('/login')
    throw toRouteError(error)
  }
}

export default async function SettingsPage() {
  const user = await requireUser()
  const settings = await loadSettings()
  // The HTTP auth adapter has no password endpoint yet, so the form stays off
  // in HTTP mode instead of failing on submit.
  const passwordChangeEnabled = !isHttp('auth')

  return (
    <SettingsView
      user={user}
      settings={settings}
      passwordChangeEnabled={passwordChangeEnabled}
    />
  )
}
