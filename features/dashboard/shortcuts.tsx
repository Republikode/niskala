import Link from 'next/link'

import { getNavItem } from '@/lib/constants/navigation'

const SHORTCUT_HREFS = ['/chat', '/library', '/projects', '/tasks']

export function DashboardShortcuts() {
  return (
    <nav aria-label="Pintasan" className="flex flex-wrap items-center gap-1">
      {SHORTCUT_HREFS.map((href) => (
        <Link
          key={href}
          href={href}
          className="inline-flex h-11 items-center rounded-control px-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {getNavItem(href).label}
        </Link>
      ))}
    </nav>
  )
}
