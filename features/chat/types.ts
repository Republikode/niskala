import type { Message } from '@/types'

export type OutgoingStatus = 'sending' | 'failed'

// A thread message that has been confirmed by the service has no clientStatus.
export type ThreadMessage = Message & {
  clientStatus?: OutgoingStatus
  clientError?: string
}
