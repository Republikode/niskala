import { ApiError } from '@/lib/api/errors'

import type { SettingsService } from './contract'

function notImplemented(): never {
  throw new ApiError(501, {
    code: 'NOT_IMPLEMENTED',
    message: 'Adapter HTTP untuk modul settings belum diimplementasikan.',
  })
}

// Typed stub: fills in once the backend contract for this module is wired up.
export const httpSettingsService: SettingsService = {
  async get() {
    notImplemented()
  },
  async updateNotificationPreferences() {
    notImplemented()
  },
}
