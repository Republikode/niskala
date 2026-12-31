import type { ConversationType } from '@/types'

export const CONVERSATION_TYPES: readonly ConversationType[] = ['personal', 'group']

export const CONVERSATION_TYPE_LABEL: Record<ConversationType, string> = {
  personal: 'Pribadi',
  group: 'Grup',
}

export const MESSAGE_MAX_LENGTH = 2000

// Mock-only trigger: the first send of a message containing it fails so the
// failed/retry flow can be exercised without changing the environment.
export const MOCK_SEND_FAILURE_TRIGGER = '#gagal'

export function isConversationType(value: unknown): value is ConversationType {
  return typeof value === 'string' && (CONVERSATION_TYPES as readonly string[]).includes(value)
}

export function shouldSimulateSendFailure(content: string): boolean {
  return content.toLowerCase().includes(MOCK_SEND_FAILURE_TRIGGER)
}
