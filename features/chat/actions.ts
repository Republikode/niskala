'use server'

import { revalidatePath } from 'next/cache'

import { toActionFailure, type ActionFailure } from '@/features/shared/action-error'
import { chatService } from '@/services/chat'
import type { Message } from '@/types'

import { normalizeMessageInput, validateMessageContent, type MessageField } from './validation'

export type SendMessageActionState = { ok: true; message: Message } | ActionFailure<MessageField>

export type MarkConversationReadActionState = { ok: true } | ActionFailure

function readConversationId(id: unknown): string | null {
  return typeof id === 'string' && id.trim() ? id.trim() : null
}

export async function sendMessageAction(
  conversationId: unknown,
  input: unknown,
): Promise<SendMessageActionState> {
  const id = readConversationId(conversationId)
  if (!id) return { ok: false, message: 'Percakapan tidak ditemukan.' }

  const content = normalizeMessageInput(input)
  const contentError = validateMessageContent(content)
  if (contentError) {
    return { ok: false, message: 'Periksa kembali pesanmu.', fieldErrors: { content: contentError } }
  }

  try {
    const message = await chatService.sendMessage(id, { content: content.trim() })
    // No revalidate here: the thread keeps its optimistic/failed list until the
    // next navigation or reload, so a refresh cannot drop an unsent message.
    return { ok: true, message }
  } catch (error) {
    return toActionFailure(error, 'Pesan belum terkirim. Periksa koneksi lalu coba lagi.')
  }
}

export async function markConversationReadAction(
  conversationId: unknown,
): Promise<MarkConversationReadActionState> {
  const id = readConversationId(conversationId)
  if (!id) return { ok: false, message: 'Percakapan tidak ditemukan.' }

  try {
    await chatService.markConversationRead(id)
    revalidatePath('/chat')
    return { ok: true }
  } catch (error) {
    return toActionFailure(error, 'Status baca percakapan belum bisa disimpan.')
  }
}
