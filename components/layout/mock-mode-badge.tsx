import { isMockMode } from '@/lib/api/config'
import { cn } from '@/lib/utils'

type MockModeBadgeProps = {
  className?: string
  size?: 'responsive' | 'full'
}

export function MockModeBadge({ className, size = 'responsive' }: MockModeBadgeProps) {
  if (!isMockMode()) return null

  return (
    <span
      title="Mode mock aktif: data yang tampil berasal dari fixture, bukan backend."
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-warning/25 bg-warning-soft px-2.5 py-1 text-xs leading-4 font-medium whitespace-nowrap text-warning',
        className,
      )}
    >
      <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-warning" />
      {size === 'full' ? (
        <span>Mode Mock</span>
      ) : (
        <>
          <span className="lg:hidden">Mock</span>
          <span className="hidden lg:inline">Mode Mock</span>
        </>
      )}
    </span>
  )
}
