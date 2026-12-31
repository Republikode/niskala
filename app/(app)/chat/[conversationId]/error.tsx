'use client'

import { useEffect } from 'react'
import Link from 'next/link'

import { Button, buttonVariants } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import { toUserMessage } from '@/lib/api/errors'

export default function ConversationError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[niskala] conversation failed to load', error)
  }, [error])

  return (
    <div className="mx-auto w-full max-w-6xl">
      <ErrorState
        title="Gagal memuat percakapan"
        description={toUserMessage(
          error,
          'Percakapan ini belum bisa dimuat. Coba lagi beberapa saat lagi.',
        )}
        action={
          <>
            <Button onClick={reset}>Coba lagi</Button>
            <Link href="/chat" className={buttonVariants({ variant: 'outline' })}>
              Ke daftar chat
            </Link>
          </>
        }
      />
    </div>
  )
}
