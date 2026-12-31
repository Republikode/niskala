import { cn } from '@/lib/utils'

const avatarSizes = {
  sm: 'size-8 text-xs',
  md: 'size-10 text-sm',
  lg: 'size-12 text-base',
} as const

function getInitials(name: string): string {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')

  return initials || '?'
}

type AvatarProps = {
  name: string
  size?: keyof typeof avatarSizes
  className?: string
  // Decorative by default: the person's name is always shown next to it.
  decorative?: boolean
}

export function Avatar({ name, size = 'md', className, decorative = true }: AvatarProps) {
  return (
    <span
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : name}
      role={decorative ? undefined : 'img'}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full border border-border bg-muted font-medium tracking-wide text-muted-foreground select-none',
        avatarSizes[size],
        className,
      )}
    >
      {getInitials(name)}
    </span>
  )
}
