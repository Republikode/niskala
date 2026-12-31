'use client'

import { useEffect } from 'react'
import Link from 'next/link'

import { Button, buttonVariants } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import { getRouteErrorStatus, toUserMessage } from '@/lib/api/errors'

export default function SettingsError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[niskala] settings failed to load', error)
  }, [error])

  const sessionEnded = getRouteErrorStatus(error) === 401

  return (
    <div className="mx-auto w-full max-w-3xl">
      <ErrorState
        title={sessionEnded ? 'Sesi kamu sudah berakhir' : 'Gagal memuat settings'}
        description={
          sessionEnded
            ? 'Masuk kembali untuk membuka pengaturan akun.'
            : toUserMessage(error, 'Pengaturan belum bisa dimuat. Coba lagi beberapa saat lagi.')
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
