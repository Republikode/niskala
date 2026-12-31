'use client'

import { useEffect } from 'react'
import Link from 'next/link'

import { Button, buttonVariants } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import { getRouteErrorStatus, toUserMessage } from '@/lib/api/errors'

export default function ProjectDetailError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[niskala] project detail failed to load', error)
  }, [error])

  const sessionEnded = getRouteErrorStatus(error) === 401

  return (
    <div className="mx-auto w-full max-w-5xl">
      <ErrorState
        title={sessionEnded ? 'Sesi kamu sudah berakhir' : 'Gagal memuat proyek'}
        description={
          sessionEnded
            ? 'Masuk kembali untuk membuka detail proyek ini.'
            : toUserMessage(
                error,
                'Detail proyek belum bisa dimuat. Coba lagi beberapa saat lagi.',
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
              <Link href="/projects" className={buttonVariants({ variant: 'outline' })}>
                Ke daftar proyek
              </Link>
            </>
          )
        }
      />
    </div>
  )
}
