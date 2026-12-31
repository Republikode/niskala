import Link from 'next/link'

import { cn } from '@/lib/utils'

type BrandProps = {
  className?: string
  href?: string
  wordmarkClassName?: string
  tone?: 'default' | 'inverse'
}

export function Brand({
  className,
  href = '/dashboard',
  wordmarkClassName,
  tone = 'default',
}: BrandProps) {
  return (
    <Link
      href={href}
      aria-label="Niskala"
      className={cn(
        'inline-flex h-11 items-center gap-2.5 rounded-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        className,
      )}
    >
      <span
        aria-hidden
        className="grid size-9 shrink-0 place-items-center rounded-control bg-primary text-lg leading-none font-bold tracking-tight text-primary-foreground"
      >
        N
      </span>
      <span
        aria-hidden
        className={cn(
          'text-lg font-semibold tracking-tight',
          tone === 'inverse' ? 'text-surface' : 'text-foreground',
          wordmarkClassName,
        )}
      >
        Niskala
      </span>
    </Link>
  )
}
