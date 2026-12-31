'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Tooltip } from '@base-ui/react/tooltip'

import { useMediaQuery } from '@/hooks/use-media-query'
import { isActivePath, NAV_GROUPS, type NavItem } from '@/lib/constants/navigation'
import { formatUnreadBadge } from '@/lib/constants/notifications'
import { cn } from '@/lib/utils'

type SidebarNavProps = {
  onNavigate?: () => void
  variant?: 'sidebar' | 'drawer'
  notificationUnreadCount?: number
}

// The sidebar collapses to icons between 640px and 1023px; tooltips are only
// rendered in that collapsed state.
const COLLAPSED_QUERY = '(min-width: 640px) and (max-width: 1023.98px)'

function NavLink({
  item,
  active,
  collapsed,
  variant,
  onNavigate,
  badgeCount = 0,
}: {
  item: NavItem
  active: boolean
  collapsed: boolean
  variant: 'sidebar' | 'drawer'
  onNavigate?: () => void
  badgeCount?: number
}) {
  const Icon = item.icon
  const isDrawer = variant === 'drawer'
  const ariaLabel = badgeCount > 0 ? `${item.label}, ${badgeCount} belum dibaca` : item.label

  const linkClassName = cn(
    'relative flex h-11 items-center gap-3 rounded-control text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    isDrawer ? 'justify-start px-3' : 'justify-center px-0 lg:justify-start lg:px-3',
    active
      ? 'bg-primary-soft text-primary-hover'
      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
  )

  const content = (
    <>
      {active ? (
        <span
          aria-hidden
          className="absolute top-1/2 left-0 h-5 w-1 -translate-y-1/2 rounded-r-full bg-primary"
        />
      ) : null}
      <Icon
        aria-hidden
        className={cn('size-5 shrink-0', active ? 'text-primary' : 'text-muted-foreground')}
      />
      <span className={cn('truncate', isDrawer ? 'inline' : 'hidden lg:inline')}>{item.label}</span>
      {badgeCount > 0 ? (
        collapsed ? (
          <span
            aria-hidden
            className="absolute top-1.5 right-2 size-2 rounded-full bg-primary ring-2 ring-surface"
          />
        ) : (
          <span
            aria-hidden
            className="ml-auto inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] leading-none font-semibold tabular-nums text-primary-foreground"
          >
            {formatUnreadBadge(badgeCount)}
          </span>
        )
      ) : null}
    </>
  )

  if (!collapsed) {
    return (
      <Link
        href={item.href}
        aria-current={active ? 'page' : undefined}
        aria-label={ariaLabel}
        onClick={onNavigate}
        className={linkClassName}
      >
        {content}
      </Link>
    )
  }

  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        render={<Link href={item.href} aria-current={active ? 'page' : undefined} onClick={onNavigate} />}
        aria-label={ariaLabel}
        className={linkClassName}
      >
        {content}
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner side="right" sideOffset={12} className="z-50">
          <Tooltip.Popup className="rounded-control bg-foreground px-2.5 py-1.5 text-xs font-medium text-surface shadow-popover">
            {item.label}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}

export function SidebarNav({
  onNavigate,
  variant = 'sidebar',
  notificationUnreadCount = 0,
}: SidebarNavProps) {
  const pathname = usePathname()
  const isCollapsedWidth = useMediaQuery(COLLAPSED_QUERY)
  const collapsed = variant === 'sidebar' && isCollapsedWidth

  return (
    <Tooltip.Provider delay={150}>
      <nav aria-label="Navigasi utama" className="flex flex-col gap-6">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="flex flex-col gap-1">
            <p
              className={cn(
                'px-3 pb-1 text-xs leading-4 font-medium text-muted-foreground',
                variant === 'sidebar' && 'hidden lg:block',
              )}
            >
              {group.label}
            </p>
            <ul className="flex flex-col gap-1">
              {group.items.map((item) => (
                <li key={item.href}>
                  <NavLink
                    item={item}
                    active={isActivePath(pathname, item.href)}
                    collapsed={collapsed}
                    variant={variant}
                    onNavigate={onNavigate}
                    badgeCount={item.href === '/notifications' ? notificationUnreadCount : 0}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </Tooltip.Provider>
  )
}
