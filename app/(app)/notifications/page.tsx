import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { NotificationsView } from '@/features/notifications/notifications-view'
import { isApiError, toRouteError } from '@/lib/api/errors'
import { requireUser } from '@/lib/auth/dal'
import { notificationService } from '@/services/notifications'
import type { NotificationItem } from '@/types'

export const metadata: Metadata = {
  title: 'Warta',
  description:
    'Kabar dan notifikasi terbaru: filter yang belum dibaca, tandai satu atau semua sudah dibaca.',
}

type NotificationsPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

async function loadNotifications(
  unreadOnly: boolean,
): Promise<{ notifications: NotificationItem[]; unreadCount: number }> {
  try {
    const [page, unreadCount] = await Promise.all([
      notificationService.list({ unreadOnly, limit: 100 }),
      notificationService.getUnreadCount(),
    ])
    return { notifications: page.data, unreadCount }
  } catch (error) {
    if (isApiError(error) && error.status === 401) redirect('/login')
    throw toRouteError(error)
  }
}

export default async function NotificationsPage({ searchParams }: NotificationsPageProps) {
  const params = await searchParams
  const rawFilter = typeof params.filter === 'string' ? params.filter.trim().toLowerCase() : ''
  const unreadOnly = rawFilter === 'unread'

  await requireUser()
  const { notifications, unreadCount } = await loadNotifications(unreadOnly)

  return (
    <NotificationsView
      notifications={notifications}
      unreadCount={unreadCount}
      filters={{ unreadOnly }}
      renderedAt={new Date().toISOString()}
    />
  )
}
