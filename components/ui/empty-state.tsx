import * as React from 'react'
import type { LucideIcon } from 'lucide-react'

import { cn } from '@/lib/utils'

type EmptyStateProps = {
  icon: LucideIcon
  title: string
  description?: string
  action?: React.ReactNode
  className?: string
  titleAs?: 'p' | 'h1' | 'h2'
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  titleAs = 'p',
}: EmptyStateProps) {
  const Title = titleAs
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-card border border-dashed border-border bg-background px-6 py-10 text-center',
        className,
      )}
    >
      <span className="grid size-11 place-items-center rounded-control border border-border bg-surface text-muted-foreground">
        <Icon aria-hidden className="size-5" />
      </span>
      <div className="flex max-w-sm flex-col gap-1">
        <Title className="text-sm font-semibold text-foreground text-balance">{title}</Title>
        {description ? (
          <p className="text-sm leading-relaxed text-muted-foreground text-pretty">{description}</p>
        ) : null}
      </div>
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  )
}
