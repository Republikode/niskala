import { ApiError } from '@/lib/api/errors'

import type { ChatService } from './contract'

function notImplemented(): never {
  throw new ApiError(501, {
    code: 'NOT_IMPLEMENTED',
    message: 'Adapter HTTP untuk modul chat belum diimplementasikan.',
  })
}

// Typed stub: fills in once the backend contract for this module is wired up.
export const httpChatService: ChatService = {
  async listConversations() {
    notImplemented()
  },
  async getConversation() {
    notImplemented()
  },
  async markConversationRead() {
    notImplemented()
  },
  async listMessages() {
    notImplemented()
  },
  async sendMessage() {
    notImplemented()
  },
}
