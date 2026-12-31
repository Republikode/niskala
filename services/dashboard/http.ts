import { ApiError } from '@/lib/api/errors'

import type { DashboardService } from './contract'

function notImplemented(): never {
  throw new ApiError(501, {
    code: 'NOT_IMPLEMENTED',
    message: 'Adapter HTTP untuk modul dashboard belum diimplementasikan.',
  })
}

// Typed stub: fills in once the backend contract for this module is wired up.
export const httpDashboardService: DashboardService = {
  async getSummary() {
    notImplemented()
  },
  async listActivities() {
    notImplemented()
  },
}
