'use client'

import { useCallback, useState, useTransition, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { BellOff, CheckCheck } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Notice } from '@/components/ui/notice'
import { Spinner } from '@/components/ui/spinner'
import { useSyncedState } from '@/hooks/use-synced-state'
import { formatUnreadBadge } from '@/lib/constants/notifications'
import { toSafeInternalPath } from '@/lib/navigation/safe-target'
import { cn } from '@/lib/utils'
import type { NotificationItem } from '@/types'

import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
  type MarkAllNotificationsActionState,
  type MarkNotificationActionState,
} from './actions'
import { NotificationRow } from './notification-row'

export type NotificationFilters = {
  unreadOnly: boolean
}

type NotificationsViewProps = {
  notifications: NotificationItem[]
  unreadCount: number
  filters: NotificationFilters
  renderedAt: string
}

type NoticeState = { variant: 'success' | 'error'; message: string }

const MARK_READ_FALLBACK = 'Status baca warta belum bisa disimpan. Coba lagi beberapa saat lagi.'
const MARK_ALL_FALLBACK = 'Warta belum bisa ditandai semua. Coba lagi beberapa saat lagi.'

function sortNewestFirst(items: NotificationItem[]): NotificationItem[] {
  return [...items].sort(
    (a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() ||
      a.id.localeCompare(b.id),
  )
}

export function NotificationsView({
  notifications,
  unreadCount,
  filters,
  renderedAt,
}: NotificationsViewProps) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [items, setItems] = useSyncedState(notifications)
  const [unread, setUnread] = useSyncedState(unreadCount)
  const [busyIds, setBusyIds] = useState<Set<string>>(() => new Set())
  const [markAllPending, setMarkAllPending] = useState(false)
  const [openingId, setOpeningId] = useState<string | null>(null)
  const [notice, setNotice] = useState<NoticeState | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const now = new Date(renderedAt)
  const actionsDisabled = markAllPending
  const anyBusy = busyIds.size > 0

  const dismissNotice = useCallback(() => setNotice(null), [])
  const dismissActionError = useCallback(() => setActionError(null), [])

  function setFilter(unreadOnly: boolean) {
    if (unreadOnly === filters.unreadOnly) return
    startTransition(() => {
      router.replace(unreadOnly ? '/notifications?filter=unread' : '/notifications', {
        scroll: false,
      })
    })
  }

  async function markRead(notification: NotificationItem): Promise<boolean> {
    if (notification.isRead) return true
    if (markAllPending || busyIds.has(notification.id)) return false

    setActionError(null)
    setBusyIds((prev) => new Set(prev).add(notification.id))

    const removedFromFilteredList = filters.unreadOnly
    if (removedFromFilteredList) {
      setItems((prev) => prev.filter((item) => item.id !== notification.id))
    } else {
      setItems((prev) =>
        prev.map((item) =>
          item.id === notification.id ? { ...item, isRead: true } : item,
        ),
      )
    }
    setUnread((count) => Math.max(0, count - 1))

    let result: MarkNotificationActionState
    try {
      result = await markNotificationReadAction(notification.id)
    } catch {
      result = { ok: false, message: MARK_READ_FALLBACK }
    }

    setBusyIds((prev) => {
      const next = new Set(prev)
      next.delete(notification.id)
      return next
    })

    if (!result.ok) {
      // Roll back only this item so concurrent marks are not reverted.
      if (removedFromFilteredList) {
        setItems((prev) =>
          prev.some((item) => item.id === notification.id)
            ? prev
            : sortNewestFirst([...prev, notification]),
        )
      } else {
        setItems((prev) =>
          prev.map((item) =>
            item.id === notification.id ? { ...item, isRead: false } : item,
          ),
        )
      }
      setUnread((count) => count + 1)
      setActionError(result.message ?? MARK_READ_FALLBACK)
      return false
    }

    setNotice({ variant: 'success', message: `Warta “${notification.title}” ditandai sudah dibaca.` })
    router.refresh()
    return true
  }

  async function handleOpen(notification: NotificationItem) {
    const target = toSafeInternalPath(notification.targetUrl)
    if (!target && notification.isRead) return
    if (openingId || markAllPending) return

    setOpeningId(notification.id)
    if (!notification.isRead) {
      await markRead(notification)
    }
    setOpeningId(null)
    if (target) router.push(target)
  }

  async function handleMarkAll() {
    if (markAllPending || anyBusy || unread === 0) return

    setActionError(null)
    setMarkAllPending(true)

    const previousItems = items
    const previousUnread = unread
    setItems((prev) =>
      filters.unreadOnly ? [] : prev.map((item) => (item.isRead ? item : { ...item, isRead: true })),
    )
    setUnread(0)

    let result: MarkAllNotificationsActionState
    try {
      result = await markAllNotificationsReadAction()
    } catch {
      result = { ok: false, message: MARK_ALL_FALLBACK }
    }

    setMarkAllPending(false)

    if (!result.ok) {
      setItems(previousItems)
      setUnread(previousUnread)
      setActionError(result.message ?? MARK_ALL_FALLBACK)
      return
    }

    setNotice({ variant: 'success', message: 'Semua warta sudah ditandai dibaca.' })
    router.refresh()
  }

  const summary = pending
    ? 'Memuat warta…'
    : items.length === 0
      ? filters.unreadOnly
        ? 'Tidak ada warta yang belum dibaca'
        : 'Belum ada warta'
      : `${items.length} warta${filters.unreadOnly ? ' belum dibaca' : ''}`

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-2xl leading-tight font-semibold tracking-tight text-balance text-foreground sm:text-3xl">
            Warta
          </h1>
          <p className="text-base leading-relaxed text-pretty text-muted-foreground">
            Kabar terbaru dari tugas, proyek, percakapan, dan berkas tim.
          </p>
        </div>
        <Button
          variant="outline"
          className="self-start sm:self-auto"
          onClick={handleMarkAll}
          loading={markAllPending}
          disabled={unread === 0 || markAllPending || anyBusy}
        >
          {markAllPending ? 'Menandai…' : 'Tandai semua sudah dibaca'}
          {markAllPending ? null : <CheckCheck aria-hidden className="size-4" />}
        </Button>
      </header>

      {notice ? (
        <Notice
          variant={notice.variant}
          onDismiss={dismissNotice}
          autoHideMs={notice.variant === 'success' ? 5000 : undefined}
        >
          {notice.message}
        </Notice>
      ) : null}

      {actionError ? (
        <Notice variant="error" title="Perubahan dibatalkan" onDismiss={dismissActionError}>
          {actionError}
        </Notice>
      ) : null}

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="group"
            aria-label="Filter status baca"
            className="flex flex-wrap items-center gap-2"
          >
            <FilterChip active={!filters.unreadOnly} onClick={() => setFilter(false)}>
              Semua
            </FilterChip>
            <FilterChip active={filters.unreadOnly} onClick={() => setFilter(true)}>
              Belum dibaca
              {unread > 0 ? (
                <span
                  aria-hidden
                  className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] leading-none font-semibold tabular-nums text-primary-foreground"
                >
                  {formatUnreadBadge(unread)}
                </span>
              ) : null}
            </FilterChip>
          </div>

          <p
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 text-sm leading-5 text-muted-foreground sm:justify-end"
          >
            {pending ? <Spinner className="size-4" /> : null}
            {summary}
          </p>
        </div>
      </div>

      <div
        aria-busy={pending || markAllPending || undefined}
        className={cn('transition-opacity', (pending || markAllPending) && 'opacity-60')}
      >
        {items.length === 0 ? (
          filters.unreadOnly ? (
            <EmptyState
              icon={CheckCheck}
              title="Semua sudah dibaca"
              description="Tidak ada warta yang menunggu. Kamu tetap bisa melihat seluruh kabar kapan saja."
              action={
                <Button variant="outline" onClick={() => setFilter(false)}>
                  Lihat semua warta
                </Button>
              }
              className="py-14"
            />
          ) : (
            <EmptyState
              icon={BellOff}
              title="Belum ada warta"
              description="Kabar tentang tugas, proyek, percakapan, dan berkas tim akan muncul di sini."
              className="py-14"
            />
          )
        ) : (
          <Card className="overflow-hidden">
            <ul className="flex flex-col divide-y divide-border">
              {items.map((notification) => (
                <NotificationRow
                  key={notification.id}
                  notification={notification}
                  busy={busyIds.has(notification.id)}
                  opening={openingId === notification.id}
                  actionsDisabled={actionsDisabled}
                  now={now}
                  onOpen={handleOpen}
                  onMarkRead={markRead}
                />
              ))}
            </ul>
          </Card>
        )}
      </div>
    </div>
  )
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        active
          ? 'border-primary/30 bg-primary-soft text-primary-hover'
          : 'border-border bg-surface text-muted-foreground hover:bg-muted hover:text-foreground',
      )}
    >
      {children}
    </button>
  )
}
