'use client'

import { useEffect } from 'react'
import Link from 'next/link'

import { Brand } from '@/components/layout/brand'
import { Button, buttonVariants } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import { toUserMessage } from '@/lib/api/errors'

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[niskala] application error', error)
  }, [error])

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-8 bg-background px-4 py-10">
      <Brand href="/login" />
      <ErrorState
        className="w-full max-w-md"
        title="Terjadi kesalahan"
        description={toUserMessage(
          error,
          'Aplikasi mengalami kendala. Coba muat ulang, atau kembali lagi beberapa saat lagi.',
        )}
        action={
          <>
            <Button onClick={reset}>Coba lagi</Button>
            <Link href="/dashboard" className={buttonVariants({ variant: 'outline' })}>
              Ke Dashboard
            </Link>
          </>
        }
      />
    </main>
  )
}
