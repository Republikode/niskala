import { Brand } from '@/components/layout/brand'
import { MockModeBadge } from '@/components/layout/mock-mode-badge'
import { SidebarNav } from '@/components/layout/sidebar-nav'

export function Sidebar({ notificationUnreadCount = 0 }: { notificationUnreadCount?: number }) {
  return (
    <aside className="sticky top-0 hidden h-svh w-[76px] shrink-0 flex-col border-r border-border bg-surface sm:flex lg:w-64">
      <div className="flex h-16 shrink-0 items-center justify-center px-3 lg:justify-start lg:px-5">
        <Brand wordmarkClassName="hidden lg:inline" />
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-3">
        <SidebarNav notificationUnreadCount={notificationUnreadCount} />
      </div>
      <div className="flex shrink-0 justify-center border-t border-border p-3 lg:justify-start">
        <MockModeBadge />
      </div>
    </aside>
  )
}
