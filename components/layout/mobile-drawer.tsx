'use client'

import { Dialog as DialogPrimitive } from '@base-ui/react/dialog'
import { LogOut, X } from 'lucide-react'

import { Brand } from '@/components/layout/brand'
import { MockModeBadge } from '@/components/layout/mock-mode-badge'
import { SidebarNav } from '@/components/layout/sidebar-nav'
import { Avatar } from '@/components/ui/avatar'
import { Dialog, useDialogReturnFocus } from '@/components/ui/dialog'
import { LogoutButton } from '@/features/auth/logout-button'
import type { UserSummary } from '@/types'

type MobileDrawerProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: UserSummary
  notificationUnreadCount?: number
}

export function MobileDrawer({
  open,
  onOpenChange,
  user,
  notificationUnreadCount = 0,
}: MobileDrawerProps) {
  const resolveReturnFocus = useDialogReturnFocus(open)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="fixed inset-0 z-40 bg-foreground/40 backdrop-blur-[2px]" />
        <DialogPrimitive.Popup
          finalFocus={resolveReturnFocus}
          className="fixed inset-y-0 left-0 z-50 flex w-[300px] max-w-[85vw] flex-col bg-surface shadow-popover outline-hidden"
        >
          <DialogPrimitive.Title className="sr-only">Menu navigasi</DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">
            Pintasan ke seluruh halaman utama Niskala.
          </DialogPrimitive.Description>

          <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border px-4">
            <Brand wordmarkClassName="text-base" />
            <DialogPrimitive.Close
              aria-label="Tutup menu navigasi"
              className="grid size-11 place-items-center rounded-control text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <X aria-hidden className="size-5" />
            </DialogPrimitive.Close>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-4">
            <SidebarNav
              variant="drawer"
              onNavigate={() => onOpenChange(false)}
              notificationUnreadCount={notificationUnreadCount}
            />
          </div>

          <div className="flex shrink-0 flex-col gap-3 border-t border-border p-4">
            <div className="flex items-center gap-3">
              <Avatar name={user.name} size="md" />
              <div className="flex min-w-0 flex-col">
                <p className="truncate text-sm leading-5 font-medium text-foreground">{user.name}</p>
                {user.email ? (
                  <p className="truncate text-xs leading-4 text-muted-foreground">{user.email}</p>
                ) : null}
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <MockModeBadge size="full" />
              <LogoutButton className="inline-flex h-11 items-center gap-2 rounded-control px-3 text-sm font-medium text-danger transition-colors hover:bg-danger-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50">
                <LogOut aria-hidden className="size-4" />
                Keluar
              </LogoutButton>
            </div>
          </div>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </Dialog>
  )
}
