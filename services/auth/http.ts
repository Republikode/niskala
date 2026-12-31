import { ApiError } from '@/lib/api/errors'

import type { AuthService } from './contract'

function notImplemented(): never {
  throw new ApiError(501, {
    code: 'NOT_IMPLEMENTED',
    message: 'Adapter HTTP untuk modul auth belum diimplementasikan.',
  })
}

// Typed stub: fills in once the backend contract for this module is wired up.
export const httpAuthService: AuthService = {
  async login() {
    notImplemented()
  },
  async register() {
    notImplemented()
  },
  async logout() {
    notImplemented()
  },
  async me() {
    notImplemented()
  },
  async changePassword() {
    notImplemented()
  },
}
