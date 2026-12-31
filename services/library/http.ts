import { ApiError } from '@/lib/api/errors'

import type { LibraryService } from './contract'

function notImplemented(): never {
  throw new ApiError(501, {
    code: 'NOT_IMPLEMENTED',
    message: 'Adapter HTTP untuk modul library belum diimplementasikan.',
  })
}

// Typed stub: fills in once the backend contract for this module is wired up.
export const httpLibraryService: LibraryService = {
  async listFiles() {
    notImplemented()
  },
  async getFile() {
    notImplemented()
  },
  async uploadFile() {
    notImplemented()
  },
  async downloadFile() {
    notImplemented()
  },
  async deleteFile() {
    notImplemented()
  },
}
