'use client'

import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

import { Alert, type AlertVariant } from '@/components/ui/alert'

type NoticeProps = {
  variant?: AlertVariant
  title?: string
  children?: React.ReactNode
  onDismiss?: () => void
  // Success notices disappear on their own; errors stay until dismissed.
  autoHideMs?: number
  className?: string
}

export function Notice({
  variant = 'info',
  title,
  children,
  onDismiss,
  autoHideMs,
  className,
}: NoticeProps) {
  const alertRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!autoHideMs || !onDismiss) return
    const timer = window.setTimeout(onDismiss, autoHideMs)
    return () => window.clearTimeout(timer)
  }, [autoHideMs, onDismiss])

  // Server-side failures often follow a submit whose button disabled itself and
  // dropped focus to the body; move focus to the error so it is not lost.
  useEffect(() => {
    if (variant === 'error') alertRef.current?.focus()
  }, [variant])

  return (
    <div className={className}>
      <Alert ref={alertRef} tabIndex={-1} variant={variant} title={title} className="items-start pr-2">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 leading-relaxed">{children}</div>
          {onDismiss ? (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Tutup pemberitahuan"
              className="-mt-1 -mr-1 grid size-8 shrink-0 place-items-center rounded-control transition-colors hover:bg-foreground/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <X aria-hidden className="size-4" />
            </button>
          ) : null}
        </div>
      </Alert>
    </div>
  )
}
