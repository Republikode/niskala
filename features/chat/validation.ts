import { MESSAGE_MAX_LENGTH } from '@/lib/constants/chat'

export type MessageField = 'content'

export function normalizeMessageInput(input: unknown): string {
  if (typeof input === 'string') return input.slice(0, MESSAGE_MAX_LENGTH * 2)

  if (typeof input === 'object' && input !== null) {
    const content = (input as Record<string, unknown>).content
    if (typeof content === 'string') return content.slice(0, MESSAGE_MAX_LENGTH * 2)
  }

  return ''
}

export function validateMessageContent(content: string): string | null {
  const trimmed = content.trim()
  if (!trimmed) return 'Pesan tidak boleh kosong.'
  if (trimmed.length > MESSAGE_MAX_LENGTH) {
    return `Pesan maksimal ${MESSAGE_MAX_LENGTH} karakter.`
  }
  return null
}
