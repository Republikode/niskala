'use client'

import { useEffect } from 'react'
import Link from 'next/link'

import { Button, buttonVariants } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import { getRouteErrorStatus, toUserMessage } from '@/lib/api/errors'
import { cn } from '@/lib/utils'

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[niskala] page failed to render', error)
  }, [error])

  const sessionEnded = getRouteErrorStatus(error) === 401

  return (
    <div className="mx-auto w-full max-w-5xl">
      <ErrorState
        title={sessionEnded ? 'Sesi kamu sudah berakhir' : 'Halaman gagal dimuat'}
        description={
          sessionEnded
            ? 'Masuk kembali untuk melanjutkan.'
            : toUserMessage(error, 'Terjadi kesalahan saat memuat halaman ini. Coba lagi beberapa saat lagi.')
        }
        action={
          sessionEnded ? (
            <Link href="/login" className={buttonVariants({ variant: 'primary' })}>
              Masuk kembali
            </Link>
          ) : (
            <>
              <Button onClick={reset}>Coba lagi</Button>
              <Link
                href="/dashboard"
                className={cn(buttonVariants({ variant: 'outline' }))}
              >
                Ke Dashboard
              </Link>
            </>
          )
        }
      />
    </div>
  )
}
