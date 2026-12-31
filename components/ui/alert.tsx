import * as React from 'react'
import { CircleAlert, CircleCheck, Info, TriangleAlert, type LucideIcon } from 'lucide-react'

import { cn } from '@/lib/utils'

export type AlertVariant = 'info' | 'error' | 'success' | 'warning'

const variantStyles: Record<AlertVariant, { container: string; icon: LucideIcon }> = {
  info: { container: 'border-border bg-muted text-foreground', icon: Info },
  error: { container: 'border-danger/25 bg-danger-soft text-danger', icon: CircleAlert },
  success: { container: 'border-success/25 bg-success-soft text-success', icon: CircleCheck },
  warning: { container: 'border-warning/25 bg-warning-soft text-warning', icon: TriangleAlert },
}

type AlertProps = Omit<React.ComponentProps<'div'>, 'title'> & {
  variant?: AlertVariant
  title?: string
}

export function Alert({ variant = 'info', title, children, className, ...props }: AlertProps) {
  const { container, icon: Icon } = variantStyles[variant]

  return (
    <div
      data-slot="alert"
      role={variant === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex gap-2.5 rounded-control border px-3.5 py-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        container,
        className,
      )}
      {...props}
    >
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <div className="flex min-w-0 flex-col gap-0.5">
        {title ? <p className="leading-5 font-medium">{title}</p> : null}
        {children ? <div className="leading-relaxed">{children}</div> : null}
      </div>
    </div>
  )
}
