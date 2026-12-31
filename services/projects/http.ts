import { ApiError } from '@/lib/api/errors'

import type { ProjectService } from './contract'

function notImplemented(): never {
  throw new ApiError(501, {
    code: 'NOT_IMPLEMENTED',
    message: 'Adapter HTTP untuk modul projects belum diimplementasikan.',
  })
}

// Typed stub: fills in once the backend contract for this module is wired up.
export const httpProjectService: ProjectService = {
  async list() {
    notImplemented()
  },
  async getById() {
    notImplemented()
  },
  async create() {
    notImplemented()
  },
  async update() {
    notImplemented()
  },
  async archive() {
    notImplemented()
  },
  async listActivity() {
    notImplemented()
  },
}
