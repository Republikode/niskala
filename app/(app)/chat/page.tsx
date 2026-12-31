import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { ChatListView } from '@/features/chat/chat-list-view'
import { isApiError, toRouteError } from '@/lib/api/errors'
import { requireUser } from '@/lib/auth/dal'
import { isConversationType } from '@/lib/constants/chat'
import { chatService } from '@/services/chat'
import type { ConversationType } from '@/types'

export const metadata: Metadata = {
  title: 'Chat',
  description:
    'Percakapan pribadi dan grup tim: cari, filter jenis percakapan, dan buka detail pesan.',
}

export const dynamic = 'force-dynamic'

type ChatPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

function readParam(value: string | string[] | undefined): string {
  return typeof value === 'string' ? value.trim().slice(0, 100) : ''
}

async function loadConversations(search: string, type: ConversationType | '') {
  try {
    const page = await chatService.listConversations({
      search: search || undefined,
      type: type || undefined,
      limit: 100,
    })
    return {
      conversations: page.data,
      total: page.meta.total ?? page.data.length,
    }
  } catch (error) {
    if (isApiError(error) && error.status === 401) redirect('/login')
    throw toRouteError(error)
  }
}

export default async function ChatPage({ searchParams }: ChatPageProps) {
  const params = await searchParams
  const search = readParam(params.q)
  const rawType = readParam(params.type)
  const type: ConversationType | '' = isConversationType(rawType) ? rawType : ''

  const user = await requireUser()
  const { conversations, total } = await loadConversations(search, type)

  return (
    <ChatListView
      conversations={conversations}
      filters={{ search, type }}
      total={total}
      currentUserId={user.id}
      renderedAt={new Date().toISOString()}
    />
  )
}
