'use server'

import { revalidatePath } from 'next/cache'

import { toActionFailure, type ActionFailure } from '@/features/shared/action-error'
import { notificationService } from '@/services/notifications'
import type { NotificationItem } from '@/types'

export type MarkNotificationActionState =
  | { ok: true; notification: NotificationItem; unreadCount: number }
  | ActionFailure

export type MarkAllNotificationsActionState = { ok: true; unreadCount: number } | ActionFailure

function readNotificationId(id: unknown): string | null {
  return typeof id === 'string' && id.trim() ? id.trim() : null
}

// The unread badge lives in the shared shell layout, so refresh the whole tree
// to keep every page's badge in step with the store.
function revalidateNotificationViews() {
  revalidatePath('/', 'layout')
}

export async function markNotificationReadAction(
  id: unknown,
): Promise<MarkNotificationActionState> {
  const notificationId = readNotificationId(id)
  if (!notificationId) return { ok: false, message: 'Warta tidak ditemukan.' }

  try {
    const notification = await notificationService.markAsRead(notificationId)
    const unreadCount = await notificationService.getUnreadCount()
    revalidateNotificationViews()
    return { ok: true, notification, unreadCount }
  } catch (error) {
    return toActionFailure(error, 'Status baca warta belum bisa disimpan. Coba lagi beberapa saat lagi.')
  }
}

export async function markAllNotificationsReadAction(): Promise<MarkAllNotificationsActionState> {
  try {
    await notificationService.markAllAsRead()
    const unreadCount = await notificationService.getUnreadCount()
    revalidateNotificationViews()
    return { ok: true, unreadCount }
  } catch (error) {
    return toActionFailure(error, 'Warta belum bisa ditandai semua. Coba lagi beberapa saat lagi.')
  }
}
