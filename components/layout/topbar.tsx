'use client'

import Link from 'next/link'
import { Bell, Menu as MenuIcon } from 'lucide-react'

import { Brand } from '@/components/layout/brand'
import { MockModeBadge } from '@/components/layout/mock-mode-badge'
import { TopbarSearch } from '@/features/shell/topbar-search'
import { UserMenu } from '@/features/shell/user-menu'
import { formatUnreadBadge } from '@/lib/constants/notifications'
import type { UserSummary } from '@/types'

type TopbarProps = {
  user: UserSummary
  notificationUnreadCount?: number
  onOpenMenu: () => void
}

export function Topbar({ user, notificationUnreadCount = 0, onOpenMenu }: TopbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/85">
      <div className="flex h-16 items-center gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Buka menu navigasi"
          aria-haspopup="dialog"
          className="-ml-2 grid size-11 shrink-0 place-items-center rounded-control text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:hidden"
        >
          <MenuIcon aria-hidden className="size-5" />
        </button>

        <Brand className="sm:hidden" wordmarkClassName="hidden" />

        <TopbarSearch className="hidden w-full max-w-md sm:block" />

        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-1.5">
          <MockModeBadge className="mr-1" />
          <Link
            href="/notifications"
            aria-label={
              notificationUnreadCount > 0
                ? `Buka Warta, ${notificationUnreadCount} belum dibaca`
                : 'Buka Warta'
            }
            className="relative grid size-11 place-items-center rounded-control text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <Bell aria-hidden className="size-5" />
            {notificationUnreadCount > 0 ? (
              <span
                aria-hidden
                className="absolute top-0.5 right-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] leading-none font-semibold tabular-nums text-primary-foreground ring-2 ring-surface"
              >
                {formatUnreadBadge(notificationUnreadCount)}
              </span>
            ) : null}
          </Link>
          <UserMenu user={user} />
        </div>
      </div>

      <div className="px-4 pb-3 sm:hidden">
        <TopbarSearch idPrefix="mobile" />
      </div>
    </header>
  )
}
