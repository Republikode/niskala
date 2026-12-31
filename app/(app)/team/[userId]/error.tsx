'use client'

import { useEffect } from 'react'
import Link from 'next/link'

import { Button, buttonVariants } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import { getRouteErrorStatus, toUserMessage } from '@/lib/api/errors'

export default function MemberProfileError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[niskala] member profile failed to load', error)
  }, [error])

  const sessionEnded = getRouteErrorStatus(error) === 401

  return (
    <div className="mx-auto w-full max-w-5xl">
      <ErrorState
        title={sessionEnded ? 'Sesi kamu sudah berakhir' : 'Gagal memuat profil anggota'}
        description={
          sessionEnded
            ? 'Masuk kembali untuk melihat profil anggota tim.'
            : toUserMessage(
                error,
                'Profil anggota belum bisa dimuat. Coba lagi beberapa saat lagi.',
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
              <Link href="/team" className={buttonVariants({ variant: 'outline' })}>
                Ke direktori tim
              </Link>
            </>
          )
        }
      />
    </div>
  )
}
