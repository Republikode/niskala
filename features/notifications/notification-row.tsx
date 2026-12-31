'use client'

import {
  ArrowUpRight,
  Check,
  FileText,
  FolderKanban,
  ListChecks,
  Megaphone,
  MessagesSquare,
  type LucideIcon,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { NOTIFICATION_TYPE_LABEL } from '@/lib/constants/notifications'
import { formatRelativeTime } from '@/lib/format/date'
import { toSafeInternalPath } from '@/lib/navigation/safe-target'
import { cn } from '@/lib/utils'
import type { NotificationItem, NotificationType } from '@/types'

const TYPE_ICON: Record<NotificationType, LucideIcon> = {
  task: ListChecks,
  chat: MessagesSquare,
  project: FolderKanban,
  file: FileText,
  system: Megaphone,
}

const TYPE_TONE: Record<NotificationType, string> = {
  task: 'bg-primary-soft text-primary-hover',
  chat: 'bg-muted text-foreground',
  project: 'bg-success-soft text-success',
  file: 'bg-warning-soft text-warning',
  system: 'bg-muted text-muted-foreground',
}

type NotificationRowProps = {
  notification: NotificationItem
  busy: boolean
  opening: boolean
  actionsDisabled: boolean
  now: Date
  onOpen: (notification: NotificationItem) => void
  onMarkRead: (notification: NotificationItem) => void
}

export function NotificationRow({
  notification,
  busy,
  opening,
  actionsDisabled,
  now,
  onOpen,
  onMarkRead,
}: NotificationRowProps) {
  const unread = !notification.isRead
  const Icon = TYPE_ICON[notification.type]
  // Only known in-app routes are treated as links; anything else is ignored.
  const safeTarget = toSafeInternalPath(notification.targetUrl)
  const canOpen = Boolean(safeTarget) || unread

  return (
    <li>
      <article
        aria-busy={opening || undefined}
        className={cn(
          'relative flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-start sm:gap-3.5 sm:px-5',
          unread && 'bg-primary-soft/40',
        )}
      >
        <div className="flex min-w-0 flex-1 items-start gap-3 sm:gap-3.5">
          <span
            aria-hidden
            className={cn(
              'grid size-10 shrink-0 place-items-center rounded-control',
              TYPE_TONE[notification.type],
            )}
          >
            <Icon className="size-5" />
          </span>

          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex items-start gap-2">
              {unread ? (
                <span aria-hidden className="mt-2 size-2 shrink-0 rounded-full bg-primary" />
              ) : null}
              <h2
                className={cn(
                  'min-w-0 text-sm leading-5 text-pretty text-foreground',
                  unread ? 'font-semibold' : 'font-medium',
                )}
              >
                {canOpen ? (
                  <button
                    type="button"
                    onClick={() => onOpen(notification)}
                    disabled={busy || opening || (actionsDisabled && !unread)}
                    className="rounded-control text-left after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:outline-offset-[-2px] focus-visible:after:outline-ring disabled:cursor-default"
                  >
                    {notification.title}
                    {safeTarget ? <span className="sr-only">. Buka halaman terkait</span> : null}
                  </button>
                ) : (
                  <span>{notification.title}</span>
                )}
              </h2>
            </div>

            {notification.message ? (
              <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
                {notification.message}
              </p>
            ) : null}

            <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs leading-4 text-muted-foreground">
              <Badge variant="outline" className="px-2 text-[11px]">
                {NOTIFICATION_TYPE_LABEL[notification.type]}
              </Badge>
              <time dateTime={notification.createdAt}>
                {formatRelativeTime(notification.createdAt, now)}
              </time>
              <span aria-hidden>·</span>
              {unread ? (
                <span className="inline-flex items-center gap-1.5 font-medium text-primary-hover">
                  <span aria-hidden className="size-1.5 rounded-full bg-primary" />
                  Belum dibaca
                </span>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <Check aria-hidden className="size-3.5" />
                  Sudah dibaca
                </span>
              )}
              {safeTarget ? (
                <span className="inline-flex items-center gap-1">
                  <ArrowUpRight aria-hidden className="size-3.5" />
                  Buka halaman
                </span>
              ) : null}
            </div>
          </div>
        </div>

        {unread ? (
          <Button
            size="sm"
            variant="outline"
            className="relative z-10 shrink-0 self-start"
            loading={busy}
            disabled={busy || actionsDisabled}
            onClick={() => onMarkRead(notification)}
          >
            Tandai dibaca
          </Button>
        ) : null}
      </article>
    </li>
  )
}
