import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { Brand } from '@/components/layout/brand'
import { MockModeBadge } from '@/components/layout/mock-mode-badge'
import { Alert } from '@/components/ui/alert'
import { LoginAside } from '@/features/auth/login-aside'
import { RegisterForm } from '@/features/auth/register-form'
import { getApiMode, isHttp } from '@/lib/api/config'
import { getCurrentUser } from '@/lib/auth/dal'

export const metadata: Metadata = {
  title: 'Daftar',
  description: 'Buat akun Niskala untuk mulai mengelola proyek, tugas, dan percakapan tim.',
}

export default async function RegisterPage() {
  const user = await getCurrentUser().catch(() => null)
  if (user) redirect('/dashboard')

  // Registration is public only while the auth backend supports it; the HTTP
  // adapter is still a stub, so sign-up stays mock-only for now.
  const registrationEnabled = !isHttp('auth')

  return (
    <div className="flex min-h-svh w-full bg-surface">
      <LoginAside />

      <main className="flex min-w-0 flex-1 items-center justify-center px-4 py-10 sm:px-8">
        <div className="flex w-full max-w-[400px] flex-col gap-7">
          <div className="flex items-center justify-between gap-3 md:hidden">
            <Brand href="/login" />
            <MockModeBadge size="full" />
          </div>

          <header className="flex flex-col gap-2">
            <h1 className="text-2xl leading-tight font-semibold tracking-tight text-balance text-foreground sm:text-3xl">
              Buat akun Niskala
            </h1>
            <p className="text-base leading-relaxed text-pretty text-muted-foreground">
              Daftar dengan email kerja untuk bergabung ke ruang kerja tim.
            </p>
          </header>

          {registrationEnabled ? (
            <RegisterForm />
          ) : (
            <Alert variant="info" title="Pendaftaran mandiri belum tersedia">
              Pendaftaran lewat halaman ini belum terbuka di mode {getApiMode()}. Minta admin
              workspace menambahkan akunmu, lalu masuk seperti biasa.
            </Alert>
          )}

          <p className="text-sm leading-relaxed text-muted-foreground">
            Sudah punya akun?{' '}
            <Link
              href="/login"
              className="font-medium text-primary-hover underline-offset-4 hover:underline"
            >
              Masuk di sini
            </Link>
          </p>
        </div>
      </main>
    </div>
  )
}
