'use client'

import { useState, type ReactNode } from 'react'

import { MobileDrawer } from '@/components/layout/mobile-drawer'
import { Sidebar } from '@/components/layout/sidebar'
import { Topbar } from '@/components/layout/topbar'
import type { UserSummary } from '@/types'

type AppShellProps = {
  user: UserSummary
  notificationUnreadCount?: number
  children: ReactNode
}

export function AppShell({ user, notificationUnreadCount = 0, children }: AppShellProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  return (
    <div className="flex min-h-svh bg-background">
      <a
        href="#konten-utama"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:inline-flex focus:h-11 focus:items-center focus:rounded-control focus:bg-foreground focus:px-4 focus:text-sm focus:font-medium focus:text-surface"
      >
        Lewati ke konten utama
      </a>

      <Sidebar notificationUnreadCount={notificationUnreadCount} />
      <MobileDrawer
        open={mobileNavOpen}
        onOpenChange={setMobileNavOpen}
        user={user}
        notificationUnreadCount={notificationUnreadCount}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          user={user}
          notificationUnreadCount={notificationUnreadCount}
          onOpenMenu={() => setMobileNavOpen(true)}
        />
        <main
          id="konten-utama"
          tabIndex={-1}
          className="flex-1 px-4 py-6 focus:outline-2 focus:outline-offset-2 focus:outline-ring sm:px-6 lg:px-8"
        >
          {children}
        </main>
      </div>
    </div>
  )
}
