import { ApiError } from '@/lib/api/errors'

import type { NotificationService } from './contract'

function notImplemented(): never {
  throw new ApiError(501, {
    code: 'NOT_IMPLEMENTED',
    message: 'Adapter HTTP untuk modul notifications belum diimplementasikan.',
  })
}

// Typed stub: fills in once the backend contract for this module is wired up.
export const httpNotificationService: NotificationService = {
  async list() {
    notImplemented()
  },
  async getUnreadCount() {
    notImplemented()
  },
  async markAsRead() {
    notImplemented()
  },
  async markAllAsRead() {
    notImplemented()
  },
}
