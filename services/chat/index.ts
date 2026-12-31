import { isHttp } from '@/lib/api/config'

import type { ChatService } from './contract'
import { httpChatService } from './http'
import { mockChatService } from './mock'

export type * from './contract'

export const chatService: ChatService = isHttp('chat') ? httpChatService : mockChatService
