import { ApiError } from '@/lib/api/errors'
import { requireSessionUserId } from '@/lib/auth/guard'
import {
  isConversationType,
  MESSAGE_MAX_LENGTH,
  shouldSimulateSendFailure,
} from '@/lib/constants/chat'
import type { ConversationRecord, MessageRecord } from '@/mocks/fixtures/conversations'
import { nextMockId } from '@/mocks/ids'
import { toConversationSummary, toMessage } from '@/mocks/mappers'
import { runMockScenario } from '@/mocks/scenarios'
import { getMockStore } from '@/mocks/store'
import type { ConversationSummary, Message, Paginated } from '@/types'

import type { ChatService, ListConversationsParams, SendMessageInput } from './contract'

const DEFAULT_CONVERSATION_LIMIT = 30
const MAX_LIMIT = 100
const DEFAULT_MESSAGE_LIMIT = 100

function validationError(fieldErrors: Record<string, string>): ApiError {
  return new ApiError(422, {
    code: 'VALIDATION_ERROR',
    message: 'Data pesan tidak valid.',
    fieldErrors,
  })
}

function parseOffset(cursor: string | undefined): number {
  const parsed = Number.parseInt(cursor ?? '0', 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0
}

function compareMessages(a: MessageRecord, b: MessageRecord): number {
  const diff = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  return diff !== 0 ? diff : a.id.localeCompare(b.id)
}

function latestMessage(conversationId: string): MessageRecord | null {
  const messages = getMockStore()
    .messages.filter((message) => message.conversationId === conversationId)
    .sort(compareMessages)
  return messages.at(-1) ?? null
}

function requireConversation(id: string): ConversationRecord {
  const conversation = getMockStore().conversations.find((candidate) => candidate.id === id)
  if (!conversation) {
    throw new ApiError(404, { code: 'NOT_FOUND', message: 'Percakapan tidak ditemukan.' })
  }
  return conversation
}

// Conversation access is limited to its participants, mirroring the PRD rule.
function requireParticipant(conversation: ConversationRecord, userId: string): void {
  if (!conversation.participantIds.includes(userId)) {
    throw new ApiError(403, {
      code: 'FORBIDDEN',
      message: 'Kamu tidak memiliki akses ke percakapan ini.',
    })
  }
}

function summaryFor(conversation: ConversationRecord, viewerId: string): ConversationSummary {
  return toConversationSummary(conversation, latestMessage(conversation.id), viewerId)
}

export const mockChatService: ChatService = {
  async listConversations(params?: ListConversationsParams): Promise<Paginated<ConversationSummary>> {
    const scenario = await runMockScenario('chat')
    if (scenario === 'empty') return { data: [], meta: { nextCursor: null, total: 0 } }

    const userId = await requireSessionUserId()
    const limit = Math.min(Math.max(Math.trunc(params?.limit ?? DEFAULT_CONVERSATION_LIMIT), 1), MAX_LIMIT)
    const start = parseOffset(params?.cursor)
    const search = params?.search?.trim().toLowerCase()
    const type = isConversationType(params?.type) ? params.type : undefined

    const filtered = getMockStore()
      .conversations.filter((conversation) => conversation.participantIds.includes(userId))
      .filter((conversation) => !type || conversation.type === type)
      .map((conversation) => summaryFor(conversation, userId))
      .filter(
        (conversation) =>
          !search ||
          conversation.title.toLowerCase().includes(search) ||
          (conversation.lastMessage ?? '').toLowerCase().includes(search) ||
          conversation.participants.some((participant) => participant.name.toLowerCase().includes(search)),
      )
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime() ||
          a.id.localeCompare(b.id),
      )

    const page = filtered.slice(start, start + limit)
    const nextOffset = start + page.length

    return {
      data: page,
      meta: {
        nextCursor: nextOffset < filtered.length ? String(nextOffset) : null,
        total: filtered.length,
      },
    }
  },

  async getConversation(id: string): Promise<ConversationSummary> {
    await runMockScenario('chat')
    const userId = await requireSessionUserId()
    const conversation = requireConversation(id)
    requireParticipant(conversation, userId)
    return summaryFor(conversation, userId)
  },

  async markConversationRead(id: string): Promise<ConversationSummary> {
    await runMockScenario('chat')
    const userId = await requireSessionUserId()
    const store = getMockStore()
    const conversation = requireConversation(id)
    requireParticipant(conversation, userId)

    if (conversation.unreadCount > 0) {
      const updated: ConversationRecord = { ...conversation, unreadCount: 0 }
      store.conversations[store.conversations.indexOf(conversation)] = updated
      return summaryFor(updated, userId)
    }
    return summaryFor(conversation, userId)
  },

  async listMessages(conversationId: string, params): Promise<Paginated<Message>> {
    const scenario = await runMockScenario('chat')
    if (scenario === 'empty') return { data: [], meta: { nextCursor: null, total: 0 } }

    const userId = await requireSessionUserId()
    requireParticipant(requireConversation(conversationId), userId)

    const limit = Math.min(
      Math.max(Math.trunc(params?.limit ?? DEFAULT_MESSAGE_LIMIT), 1),
      MAX_LIMIT,
    )
    const start = parseOffset(params?.cursor)

    const sorted = getMockStore()
      .messages.filter((message) => message.conversationId === conversationId)
      .sort(compareMessages)

    const page = sorted.slice(start, start + limit)
    const nextOffset = start + page.length

    return {
      data: page.map(toMessage),
      meta: {
        nextCursor: nextOffset < sorted.length ? String(nextOffset) : null,
        total: sorted.length,
      },
    }
  },

  async sendMessage(conversationId: string, input: SendMessageInput): Promise<Message> {
    await runMockScenario('chat')
    const userId = await requireSessionUserId()
    const store = getMockStore()
    const conversation = requireConversation(conversationId)
    requireParticipant(conversation, userId)

    const content = typeof input?.content === 'string' ? input.content.trim() : ''
    const fieldErrors: Record<string, string> = {}
    if (!content) fieldErrors.content = 'Pesan tidak boleh kosong.'
    else if (content.length > MESSAGE_MAX_LENGTH) {
      fieldErrors.content = `Pesan maksimal ${MESSAGE_MAX_LENGTH} karakter.`
    }
    if (Object.keys(fieldErrors).length > 0) throw validationError(fieldErrors)

    // Mock-only failure simulation: the first send of a trigger message fails
    // so the retry flow can be exercised; the retry of the same text succeeds.
    const failureKey = `${conversationId}:${content}`
    if (shouldSimulateSendFailure(content) && !store.failedSends.includes(failureKey)) {
      store.failedSends.push(failureKey)
      throw new ApiError(0, { code: 'NETWORK_ERROR', message: 'Permintaan gagal tanpa respons.' })
    }

    const record: MessageRecord = {
      id: nextMockId('m', store.messages),
      conversationId,
      senderId: userId,
      content,
      createdAt: new Date().toISOString(),
    }
    store.messages.push(record)
    store.conversations[store.conversations.indexOf(conversation)] = {
      ...conversation,
      updatedAt: record.createdAt,
    }

    return toMessage(record)
  },
}
