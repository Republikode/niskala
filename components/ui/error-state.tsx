import * as React from 'react'
import { CircleAlert } from 'lucide-react'

import { cn } from '@/lib/utils'

type ErrorStateProps = {
  title: string
  description: string
  action?: React.ReactNode
  className?: string
}

export function ErrorState({ title, description, action, className }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-card border border-border bg-surface px-6 py-10 text-center shadow-card',
        className,
      )}
    >
      <span className="grid size-11 place-items-center rounded-control bg-danger-soft text-danger">
        <CircleAlert aria-hidden className="size-5" />
      </span>
      <div className="flex max-w-md flex-col gap-1.5">
        <h1 className="text-base font-semibold text-foreground text-balance">{title}</h1>
        <p className="text-sm leading-relaxed text-muted-foreground text-pretty">{description}</p>
      </div>
      {action ? <div className="mt-1 flex flex-wrap items-center justify-center gap-2">{action}</div> : null}
    </div>
  )
}
