import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'

import { ConversationAccessDenied } from '@/features/chat/conversation-access-denied'
import { ConversationDetailView } from '@/features/chat/conversation-detail-view'
import { isApiError, toRouteError } from '@/lib/api/errors'
import { requireUser } from '@/lib/auth/dal'
import { chatService } from '@/services/chat'
import type { Conversation, ConversationSummary, Message } from '@/types'

export const dynamic = 'force-dynamic'

type ConversationPageProps = {
  params: Promise<{ conversationId: string }>
}

type ConversationLoadResult =
  | {
      status: 'ok'
      conversations: ConversationSummary[]
      conversation: Conversation
      messages: Message[]
    }
  | { status: 'forbidden' }

export async function generateMetadata({ params }: ConversationPageProps): Promise<Metadata> {
  const { conversationId } = await params
  try {
    const conversation = await chatService.getConversation(conversationId)
    return {
      title: conversation.title,
      description: `Percakapan ${conversation.title} di Niskala: baca dan kirim pesan.`,
    }
  } catch {
    return { title: 'Percakapan' }
  }
}

async function loadConversation(conversationId: string): Promise<ConversationLoadResult> {
  try {
    const [conversationsPage, conversation, messagesPage] = await Promise.all([
      chatService.listConversations({ limit: 100 }),
      chatService.getConversation(conversationId),
      chatService.listMessages(conversationId, { limit: 100 }),
    ])
    return {
      status: 'ok',
      conversations: conversationsPage.data,
      conversation,
      messages: messagesPage.data,
    }
  } catch (error) {
    if (isApiError(error) && error.status === 404) notFound()
    if (isApiError(error) && error.status === 401) redirect('/login')
    // Handled here because a thrown ApiError loses its class when it reaches
    // the client error boundary, so status-based copy would not survive.
    if (isApiError(error) && error.status === 403) return { status: 'forbidden' }
    throw toRouteError(error)
  }
}

export default async function ConversationPage({ params }: ConversationPageProps) {
  const { conversationId } = await params
  const user = await requireUser()
  const result = await loadConversation(conversationId)

  if (result.status === 'forbidden') return <ConversationAccessDenied />

  return (
    <ConversationDetailView
      conversations={result.conversations}
      conversation={result.conversation}
      messages={result.messages}
      currentUser={user}
      renderedAt={new Date().toISOString()}
    />
  )
}
