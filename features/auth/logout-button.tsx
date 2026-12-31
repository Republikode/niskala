'use client'

import { useTransition, type ReactNode } from 'react'

import { logoutAction } from '@/features/auth/actions'

type LogoutButtonProps = {
  className?: string
  children: ReactNode
}

export function LogoutButton({ className, children }: LogoutButtonProps) {
  const [pending, startTransition] = useTransition()

  return (
    <button
      type="button"
      disabled={pending}
      aria-busy={pending || undefined}
      onClick={() => {
        if (pending) return
        startTransition(async () => {
          await logoutAction()
        })
      }}
      className={className}
    >
      {children}
    </button>
  )
}
