import { ApiError } from '@/lib/api/errors'
import { requireSessionUserId } from '@/lib/auth/guard'
import { isNotificationType } from '@/lib/constants/notifications'
import type { NotificationRecord } from '@/mocks/fixtures/notifications'
import { toNotificationItem } from '@/mocks/mappers'
import { runMockScenario } from '@/mocks/scenarios'
import { getMockStore } from '@/mocks/store'
import type { NotificationItem, Paginated } from '@/types'

import type { ListNotificationsParams, NotificationService } from './contract'

const DEFAULT_LIMIT = 30
const MAX_LIMIT = 100

function parseOffset(cursor: string | undefined): number {
  const parsed = Number.parseInt(cursor ?? '0', 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0
}

function requireNotification(id: string): NotificationRecord {
  const notification = getMockStore().notifications.find((candidate) => candidate.id === id)
  if (!notification) {
    throw new ApiError(404, { code: 'NOT_FOUND', message: 'Warta tidak ditemukan.' })
  }
  return notification
}

export const mockNotificationService: NotificationService = {
  async list(params?: ListNotificationsParams): Promise<Paginated<NotificationItem>> {
    const scenario = await runMockScenario('notifications')
    if (scenario === 'empty') return { data: [], meta: { nextCursor: null, total: 0 } }

    await requireSessionUserId()

    const limit = Math.min(Math.max(Math.trunc(params?.limit ?? DEFAULT_LIMIT), 1), MAX_LIMIT)
    const start = parseOffset(params?.cursor)
    const unreadOnly = Boolean(params?.unreadOnly)
    const type = isNotificationType(params?.type) ? params.type : undefined
    const search = params?.search?.trim().toLowerCase()

    const filtered = getMockStore()
      .notifications.filter((notification) => !unreadOnly || !notification.isRead)
      .filter((notification) => !type || notification.type === type)
      .filter(
        (notification) =>
          !search ||
          notification.title.toLowerCase().includes(search) ||
          (notification.message ?? '').toLowerCase().includes(search),
      )
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() ||
          a.id.localeCompare(b.id),
      )

    const page = filtered.slice(start, start + limit)
    const nextOffset = start + page.length

    return {
      data: page.map(toNotificationItem),
      meta: {
        nextCursor: nextOffset < filtered.length ? String(nextOffset) : null,
        total: filtered.length,
      },
    }
  },

  async getUnreadCount(): Promise<number> {
    const scenario = await runMockScenario('notifications')
    if (scenario === 'empty') return 0

    await requireSessionUserId()
    return getMockStore().notifications.filter((notification) => !notification.isRead).length
  },

  async markAsRead(id: string): Promise<NotificationItem> {
    await runMockScenario('notifications')
    await requireSessionUserId()

    const store = getMockStore()
    const existing = requireNotification(id)
    if (existing.isRead) return toNotificationItem(existing)

    const updated: NotificationRecord = { ...existing, isRead: true }
    store.notifications[store.notifications.indexOf(existing)] = updated
    return toNotificationItem(updated)
  },

  async markAllAsRead(): Promise<void> {
    await runMockScenario('notifications')
    await requireSessionUserId()

    const store = getMockStore()
    store.notifications = store.notifications.map((notification) =>
      notification.isRead ? notification : { ...notification, isRead: true },
    )
  },
}
