import type { ListParams, NotificationItem, NotificationType, Paginated } from '@/types'

export type ListNotificationsParams = ListParams & {
  unreadOnly?: boolean
  type?: NotificationType
}

// Endpoints:
// GET /notifications
// GET /notifications/unread-count
// PATCH /notifications/{id}/read
// POST /notifications/read-all
export interface NotificationService {
  list(params?: ListNotificationsParams): Promise<Paginated<NotificationItem>>
  getUnreadCount(): Promise<number>
  markAsRead(id: string): Promise<NotificationItem>
  markAllAsRead(): Promise<void>
}
