'use client'

import { useTransition } from 'react'
import Link from 'next/link'
import { Menu } from '@base-ui/react/menu'
import { ChevronDown, LogOut, Settings, UserRound } from 'lucide-react'

import { Avatar } from '@/components/ui/avatar'
import { logoutAction } from '@/features/auth/actions'
import type { UserSummary } from '@/types'
import { cn } from '@/lib/utils'

const menuItemClassName =
  'flex h-10 cursor-pointer items-center gap-2.5 rounded-control px-2.5 text-sm text-foreground outline-none select-none data-[highlighted]:bg-muted'

export function UserMenu({ user }: { user: UserSummary }) {
  const [pending, startTransition] = useTransition()

  function handleLogout() {
    if (pending) return
    startTransition(async () => {
      await logoutAction()
    })
  }

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={`Menu akun ${user.name}`}
        className="flex h-11 items-center gap-2 rounded-control px-1.5 text-left transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[popup-open]:bg-muted"
      >
        <Avatar name={user.name} size="md" />
        <span className="hidden flex-col leading-tight md:flex">
          <span className="max-w-36 truncate text-sm leading-5 font-medium text-foreground">
            {user.name}
          </span>
          <span className="text-xs leading-4 text-muted-foreground">{user.role ?? 'Anggota'}</span>
        </span>
        <ChevronDown aria-hidden className="hidden size-4 shrink-0 text-muted-foreground md:block" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner sideOffset={8} align="end" className="z-50">
          <Menu.Popup className="w-64 rounded-card border border-border bg-surface p-1.5 shadow-popover outline-none">
            <div className="flex items-center gap-3 px-2.5 py-2">
              <Avatar name={user.name} size="md" />
              <div className="flex min-w-0 flex-col">
                <p className="truncate text-sm leading-5 font-medium text-foreground">{user.name}</p>
                {user.email ? (
                  <p className="truncate text-xs leading-4 text-muted-foreground">{user.email}</p>
                ) : null}
              </div>
            </div>
            <Menu.Separator className="my-1 h-px bg-border" />
            <Menu.LinkItem render={<Link href="/profile" />} className={menuItemClassName}>
              <UserRound aria-hidden className="size-4 text-muted-foreground" />
              Profil saya
            </Menu.LinkItem>
            <Menu.LinkItem render={<Link href="/settings" />} className={menuItemClassName}>
              <Settings aria-hidden className="size-4 text-muted-foreground" />
              Settings
            </Menu.LinkItem>
            <Menu.Item
              className={cn(menuItemClassName, 'w-full text-left text-danger data-[highlighted]:bg-danger-soft')}
              disabled={pending}
              onClick={handleLogout}
            >
              <LogOut aria-hidden className="size-4" />
              {pending ? 'Keluar…' : 'Keluar'}
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}
