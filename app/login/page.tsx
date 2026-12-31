import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { Brand } from '@/components/layout/brand'
import { MockModeBadge } from '@/components/layout/mock-mode-badge'
import { LoginAside } from '@/features/auth/login-aside'
import { LoginForm } from '@/features/auth/login-form'
import { getCurrentUser } from '@/lib/auth/dal'
import { sanitizeNextPath } from '@/lib/auth/redirect'

export const metadata: Metadata = {
  title: 'Masuk',
  description: 'Masuk ke ruang kerja Niskala untuk melanjutkan pekerjaan tim Anda.',
}

type LoginPageProps = {
  searchParams: Promise<{ next?: string | string[] }>
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams
  const next = sanitizeNextPath(typeof params.next === 'string' ? params.next : undefined)

  // Uses the validated session (not just the cookie) so a stale or rejected
  // cookie cannot bounce the visitor between /login and /dashboard. If the
  // session probe itself fails (server/network error), keep the form available
  // and let the sign-in attempt surface the error.
  const user = await getCurrentUser().catch(() => null)
  if (user) redirect(next)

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
              Masuk ke Niskala
            </h1>
            <p className="text-base leading-relaxed text-pretty text-muted-foreground">
              Gunakan akun workspace untuk melanjutkan ke Dashboard.
            </p>
          </header>

          <LoginForm next={next} />

          <p className="text-sm leading-relaxed text-muted-foreground">
            Belum punya akun?{' '}
            <Link
              href="/register"
              className="rounded-control font-medium text-primary-hover underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Daftar sekarang
            </Link>
          </p>

          <p className="text-sm leading-relaxed text-muted-foreground">
            Lupa kata sandi? Hubungi admin workspace-mu untuk mengatur ulang akses.
          </p>
        </div>
      </main>
    </div>
  )
}
