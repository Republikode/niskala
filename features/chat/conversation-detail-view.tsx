'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import Link from 'next/link'
import { ArrowLeft, MessageCircle } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/empty-state'
import { useSyncedState } from '@/hooks/use-synced-state'
import { isHttp } from '@/lib/api/config'
import { MOCK_SEND_FAILURE_TRIGGER } from '@/lib/constants/chat'
import { formatDayLabel, formatRelativeTime, toDateKey } from '@/lib/format/date'
import { cn } from '@/lib/utils'
import type { ConversationSummary, Message, UserSummary } from '@/types'

import { markConversationReadAction, sendMessageAction, type SendMessageActionState } from './actions'
import { ConversationAvatar, getConversationPartner } from './conversation-avatar'
import { MessageBubble } from './message-bubble'
import { MessageComposer } from './message-composer'
import type { ThreadMessage } from './types'

type ConversationDetailViewProps = {
  conversations: ConversationSummary[]
  conversation: ConversationSummary
  messages: Message[]
  currentUser: UserSummary
  renderedAt: string
}

const SEND_FALLBACK = 'Pesan belum terkirim. Periksa koneksi lalu coba lagi.'

export function ConversationDetailView({
  conversations,
  conversation,
  messages,
  currentUser,
  renderedAt,
}: ConversationDetailViewProps) {
  const conversationId = conversation.id
  const now = new Date(renderedAt)
  const showMockHint = !isHttp('chat')

  const [conversationList, setConversationList] = useSyncedState(conversations)
  const [thread, setThread] = useSyncedState<ThreadMessage[]>(messages)
  const scrollRef = useRef<HTMLDivElement>(null)

  // Reading a conversation clears its unread count; the store call is
  // fire-and-forget because a failure here must never block reading messages.
  useEffect(() => {
    void markConversationReadAction(conversationId).catch(() => undefined)
    setConversationList((prev) =>
      prev.map((item) =>
        item.id === conversationId && item.unreadCount > 0
          ? { ...item, unreadCount: 0 }
          : item,
      ),
    )
  }, [conversationId, setConversationList])

  const lastMessage = thread.at(-1)
  const lastMessageStatus = lastMessage?.clientStatus

  useEffect(() => {
    const container = scrollRef.current
    if (!container) return
    container.scrollTop = container.scrollHeight
  }, [conversationId, thread.length, lastMessageStatus])

  function deliver(outgoing: ThreadMessage) {
    const tempId = outgoing.id

    setThread((prev) =>
      prev.map((item) =>
        item.id === tempId
          ? { ...item, clientStatus: 'sending', clientError: undefined }
          : item,
      ),
    )

    void (async () => {
      let result: SendMessageActionState
      try {
        result = await sendMessageAction(conversationId, outgoing.content)
      } catch {
        result = { ok: false, message: SEND_FALLBACK }
      }

      if (!result.ok) {
        const errorMessage = result.message ?? SEND_FALLBACK
        setThread((prev) =>
          prev.map((item) =>
            item.id === tempId
              ? { ...item, clientStatus: 'failed', clientError: errorMessage }
              : item,
          ),
        )
        return
      }

      const saved = result.message
      setThread((prev) =>
        prev.map((item) => (item.id === tempId ? { ...saved } : item)),
      )
      setConversationList((prev) =>
        prev
          .map((item) =>
            item.id === saved.conversationId
              ? {
                  ...item,
                  lastMessage: saved.content,
                  updatedAt: saved.createdAt,
                  unreadCount: 0,
                }
              : item,
          )
          .sort(
            (a, b) =>
              new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime() ||
              a.id.localeCompare(b.id),
          ),
      )
    })()
  }

  function handleSend(content: string) {
    const trimmed = content.trim()
    if (!trimmed) return

    const optimistic: ThreadMessage = {
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      conversationId,
      sender: currentUser,
      content: trimmed,
      createdAt: new Date().toISOString(),
      clientStatus: 'sending',
    }
    setThread((prev) => [...prev, optimistic])
    deliver(optimistic)
  }

  function handleRetry(message: ThreadMessage) {
    if (message.clientStatus !== 'failed') return
    deliver(message)
  }

  const partner = getConversationPartner(conversation, currentUser.id)
  const otherParticipants = conversation.participants.filter(
    (participant) => participant.id !== currentUser.id,
  )
  const subtitle =
    conversation.type === 'group'
      ? `${conversation.participants.length} anggota · ${otherParticipants
          .map((participant) => participant.name.split(' ')[0])
          .join(', ')}`
      : (partner?.jobTitle ?? 'Percakapan pribadi')

  const sidebarItems = conversationList.map((item) =>
    item.id === conversationId && item.unreadCount > 0 ? { ...item, unreadCount: 0 } : item,
  )

  const messageNodes: ReactNode[] = []
  let previousDayKey: string | null = null
  let previousSenderId: string | null = null

  thread.forEach((message) => {
    const dayKey = toDateKey(message.createdAt)
    if (dayKey !== previousDayKey) {
      messageNodes.push(
        <li
          key={`day-${dayKey}`}
          role="presentation"
          className="my-1.5 flex items-center gap-3"
        >
          <span aria-hidden className="h-px flex-1 bg-border" />
          <span className="text-xs leading-4 font-medium text-muted-foreground">
            {formatDayLabel(message.createdAt, now)}
          </span>
          <span aria-hidden className="h-px flex-1 bg-border" />
        </li>,
      )
      previousDayKey = dayKey
      previousSenderId = null
    }

    const isOwn = message.sender.id === currentUser.id
    const startsRun = previousSenderId !== message.sender.id
    previousSenderId = message.sender.id

    messageNodes.push(
      <MessageBubble
        key={message.id}
        message={message}
        isOwn={isOwn}
        isGroup={conversation.type === 'group'}
        showSender={startsRun}
        showAvatar={startsRun}
        onRetry={handleRetry}
      />,
    )
  })

  return (
    <div className="mx-auto flex h-[calc(100svh-10rem)] min-h-[28rem] w-full max-w-6xl flex-col gap-4 sm:h-[calc(100svh-7rem)] lg:flex-row">
      <aside
        aria-label="Daftar percakapan"
        className="hidden min-h-0 w-72 shrink-0 flex-col overflow-hidden rounded-card border border-border bg-surface shadow-card lg:flex xl:w-80"
      >
        <div className="flex shrink-0 items-center border-b border-border px-3 py-2">
          <Link
            href="/chat"
            className="inline-flex h-10 items-center gap-2 rounded-control px-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <ArrowLeft aria-hidden className="size-4" />
            Semua percakapan
          </Link>
        </div>

        {sidebarItems.length === 0 ? (
          <p className="px-4 py-6 text-sm leading-relaxed text-muted-foreground">
            Belum ada percakapan lain.
          </p>
        ) : (
          <ul className="flex min-h-0 flex-1 flex-col overflow-y-auto">
            {sidebarItems.map((item) => {
              const active = item.id === conversationId
              const hasUnread = item.unreadCount > 0

              return (
                <li key={item.id} className="border-b border-border last:border-b-0">
                  <Link
                    href={`/chat/${item.id}`}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-3 px-3.5 py-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring',
                      active ? 'bg-primary-soft' : 'hover:bg-muted/60',
                    )}
                  >
                    <ConversationAvatar
                      conversation={item}
                      currentUserId={currentUser.id}
                      size="sm"
                    />
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="flex items-center gap-2">
                        <span
                          className={cn(
                            'truncate text-sm leading-5 text-foreground',
                            hasUnread ? 'font-semibold' : 'font-medium',
                          )}
                        >
                          {item.title}
                        </span>
                        <time
                          dateTime={item.updatedAt}
                          className="ml-auto shrink-0 text-[11px] leading-4 text-muted-foreground"
                        >
                          {formatRelativeTime(item.updatedAt, now)}
                        </time>
                      </span>
                      <span className="flex items-center gap-2">
                        <span
                          className={cn(
                            'min-w-0 flex-1 truncate text-xs leading-4',
                            hasUnread ? 'text-foreground' : 'text-muted-foreground',
                          )}
                        >
                          {item.lastMessage ?? 'Belum ada pesan.'}
                        </span>
                        {hasUnread ? (
                          <>
                            <span
                              aria-hidden
                              className="inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-none font-semibold tabular-nums text-primary-foreground"
                            >
                              {item.unreadCount}
                            </span>
                            <span className="sr-only">
                              {item.unreadCount} pesan belum dibaca
                            </span>
                          </>
                        ) : null}
                      </span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </aside>

      <section
        aria-label={`Percakapan ${conversation.title}`}
        className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-card border border-border bg-surface shadow-card"
      >
        <header className="flex shrink-0 items-center gap-3 border-b border-border px-3 py-3 sm:px-5">
          <Link
            href="/chat"
            aria-label="Kembali ke daftar percakapan"
            className="-ml-1 grid size-11 shrink-0 place-items-center rounded-control text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:hidden"
          >
            <ArrowLeft aria-hidden className="size-5" />
          </Link>
          <ConversationAvatar conversation={conversation} currentUserId={currentUser.id} />
          <div className="flex min-w-0 flex-1 flex-col">
            <h1 className="truncate text-base leading-6 font-semibold tracking-tight text-foreground">
              {conversation.title}
            </h1>
            <p className="truncate text-xs leading-4 text-muted-foreground">{subtitle}</p>
          </div>
          {conversation.type === 'group' ? (
            <Badge variant="neutral" className="hidden shrink-0 sm:inline-flex">
              Grup
            </Badge>
          ) : null}
        </header>

        <div
          ref={scrollRef}
          tabIndex={0}
          aria-label="Riwayat pesan"
          className="min-h-0 flex-1 overflow-y-auto bg-background/60 px-3 py-4 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring sm:px-5"
        >
          {thread.length === 0 ? (
            <div className="flex h-full items-center justify-center">
              <EmptyState
                icon={MessageCircle}
                title="Belum ada pesan"
                description="Kirim pesan pertama untuk memulai percakapan ini."
                className="w-full max-w-md bg-surface/60"
              />
            </div>
          ) : (
            <ol
              aria-label={`Pesan dalam percakapan ${conversation.title}`}
              className="flex flex-col gap-2.5"
            >
              {messageNodes}
            </ol>
          )}
        </div>

        <footer className="flex shrink-0 flex-col gap-2 border-t border-border px-3 py-3 sm:px-5">
          <MessageComposer key={conversationId} onSend={handleSend} />
          {showMockHint ? (
            <p className="text-xs leading-4 text-muted-foreground text-pretty">
              Mode mock: sertakan{' '}
              <span className="font-medium text-foreground">{MOCK_SEND_FAILURE_TRIGGER}</span> pada
              pesan untuk mencoba pengiriman gagal, lalu kirim ulang lewat tombol Coba lagi.
            </p>
          ) : null}
        </footer>
      </section>
    </div>
  )
}
