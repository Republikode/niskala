'use client'

import { useEffect } from 'react'
import Link from 'next/link'

import { Button, buttonVariants } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import { getRouteErrorStatus, toUserMessage } from '@/lib/api/errors'

export default function TasksError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[niskala] tasks failed to load', error)
  }, [error])

  const sessionEnded = getRouteErrorStatus(error) === 401

  return (
    <div className="mx-auto w-full max-w-6xl">
      <ErrorState
        title={sessionEnded ? 'Sesi kamu sudah berakhir' : 'Gagal memuat papan tugas'}
        description={
          sessionEnded
            ? 'Masuk kembali untuk melihat dan mengelola tugas tim.'
            : toUserMessage(
                error,
                'Papan tugas belum bisa dimuat. Coba lagi beberapa saat lagi.',
              )
        }
        action={
          sessionEnded ? (
            <Link href="/login" className={buttonVariants({ variant: 'primary' })}>
              Masuk kembali
            </Link>
          ) : (
            <>
              <Button onClick={reset}>Coba lagi</Button>
              <Link href="/dashboard" className={buttonVariants({ variant: 'outline' })}>
                Ke Dashboard
              </Link>
            </>
          )
        }
      />
    </div>
  )
}
