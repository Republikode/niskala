import { ApiError } from '@/lib/api/errors'

import type { UserService } from './contract'

function notImplemented(): never {
  throw new ApiError(501, {
    code: 'NOT_IMPLEMENTED',
    message: 'Adapter HTTP untuk modul users belum diimplementasikan.',
  })
}

// Typed stub: fills in once the backend contract for this module is wired up.
export const httpUserService: UserService = {
  async list() {
    notImplemented()
  },
  async getById() {
    notImplemented()
  },
  async getMe() {
    notImplemented()
  },
  async updateMe() {
    notImplemented()
  },
}
