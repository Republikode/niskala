import * as React from 'react'

import { cn } from '@/lib/utils'

export function Label({ className, ...props }: React.ComponentProps<'label'>) {
  return (
    <label
      data-slot="label"
      className={cn(
        'inline-flex min-h-6 items-center text-sm leading-5 font-medium text-foreground select-none',
        className,
      )}
      {...props}
    />
  )
}
