import { ApiError } from '@/lib/api/errors'

import type { TaskService } from './contract'

function notImplemented(): never {
  throw new ApiError(501, {
    code: 'NOT_IMPLEMENTED',
    message: 'Adapter HTTP untuk modul tasks belum diimplementasikan.',
  })
}

// Typed stub: fills in once the backend contract for this module is wired up.
export const httpTaskService: TaskService = {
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
  async updateStatus() {
    notImplemented()
  },
  async move() {
    notImplemented()
  },
}
