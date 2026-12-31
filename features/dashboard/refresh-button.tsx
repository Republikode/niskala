'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { RefreshCw } from 'lucide-react'

import { Button } from '@/components/ui/button'

export function RefreshButton() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  return (
    <Button
      variant="outline"
      className="self-start"
      loading={pending}
      onClick={() => {
        if (pending) return
        startTransition(() => {
          router.refresh()
        })
      }}
    >
      {pending ? (
        'Memuat…'
      ) : (
        <>
          <RefreshCw aria-hidden className="size-4" />
          Muat ulang
        </>
      )}
    </Button>
  )
}
