import type {
  Conversation,
  ConversationSummary,
  ConversationType,
  ListParams,
  Message,
  Paginated,
} from '@/types'

export type ListConversationsParams = ListParams & {
  type?: ConversationType
}

export type SendMessageInput = {
  content: string
}

// Endpoints:
// GET /conversations
// GET /conversations/{id}
// POST /conversations/{id}/read
// GET|POST /conversations/{id}/messages
export interface ChatService {
  listConversations(params?: ListConversationsParams): Promise<Paginated<ConversationSummary>>
  getConversation(id: string): Promise<Conversation>
  markConversationRead(id: string): Promise<ConversationSummary>
  listMessages(conversationId: string, params?: ListParams): Promise<Paginated<Message>>
  sendMessage(conversationId: string, input: SendMessageInput): Promise<Message>
}
