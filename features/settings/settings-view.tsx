import Link from 'next/link'
import { Bell, KeyRound, LogOut, Mail, UserRound } from 'lucide-react'

import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { LogoutButton } from '@/features/auth/logout-button'
import type { UserSettings, UserSummary } from '@/types'

import { NotificationPreferencesForm } from './notification-preferences-form'
import { PasswordForm } from './password-form'

type SettingsViewProps = {
  user: UserSummary
  settings: UserSettings
  passwordChangeEnabled: boolean
}

export function SettingsView({ user, settings, passwordChangeEnabled }: SettingsViewProps) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-2xl leading-tight font-semibold tracking-tight text-balance text-foreground sm:text-3xl">
          Settings
        </h1>
        <p className="text-base leading-relaxed text-pretty text-muted-foreground">
          Kelola profil akun, preferensi notifikasi, keamanan, dan sesi kamu.
        </p>
      </header>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-1">
            <CardTitle>Profil akun</CardTitle>
            <CardDescription>Informasi dasar akun workspace kamu.</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <Avatar name={user.name} size="lg" />
              <div className="flex min-w-0 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm leading-5 font-semibold text-foreground">{user.name}</p>
                  {user.role ? <Badge variant="primary">{user.role}</Badge> : null}
                </div>
                {user.jobTitle ? (
                  <p className="text-sm leading-5 text-muted-foreground">{user.jobTitle}</p>
                ) : null}
                {user.email ? (
                  <p className="flex min-w-0 items-center gap-1.5 text-sm leading-5 text-muted-foreground">
                    <Mail aria-hidden className="size-3.5 shrink-0" />
                    <span className="break-all">{user.email}</span>
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link href="/profile" className={buttonVariants({ variant: 'primary', size: 'sm' })}>
                <UserRound aria-hidden className="size-4" />
                Edit profil
              </Link>
              <Link
                href={`/team/${user.id}`}
                className={buttonVariants({ variant: 'outline', size: 'sm' })}
              >
                Lihat di Tim
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-1">
            <CardTitle className="flex items-center gap-2">
              <Bell aria-hidden className="size-4 text-muted-foreground" />
              Preferensi notifikasi
            </CardTitle>
            <CardDescription>
              Pilih kabar apa saja yang ingin kamu terima di Warta dan email.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="pt-2">
          <NotificationPreferencesForm preferences={settings.notificationPreferences} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-1">
            <CardTitle className="flex items-center gap-2">
              <KeyRound aria-hidden className="size-4 text-muted-foreground" />
              Kata sandi
            </CardTitle>
            <CardDescription>
              Perbarui kata sandi akun workspace kamu. Sesi saat ini tetap aktif setelah perubahan.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          <PasswordForm enabled={passwordChangeEnabled} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-1">
            <CardTitle className="flex items-center gap-2">
              <LogOut aria-hidden className="size-4 text-muted-foreground" />
              Sesi
            </CardTitle>
            <CardDescription>Keluar dari akun ini di perangkat ini.</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
              Setelah keluar, kamu perlu memasukkan email dan kata sandi lagi untuk membuka ruang
              kerja.
            </p>
            <LogoutButton className={`${buttonVariants({ variant: 'destructive' })} self-start sm:self-auto`}>
              <LogOut aria-hidden className="size-4" />
              Keluar dari akun
            </LogoutButton>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
