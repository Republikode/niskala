'use client'

import { useCallback, useEffect, useState, useTransition, type ReactNode } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { MessagesSquare, SearchX, X } from 'lucide-react'

import { SearchInput } from '@/components/shared/search-input'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Spinner } from '@/components/ui/spinner'
import { CONVERSATION_TYPES, CONVERSATION_TYPE_LABEL } from '@/lib/constants/chat'
import { formatRelativeTime } from '@/lib/format/date'
import { cn } from '@/lib/utils'
import type { ConversationSummary, ConversationType } from '@/types'

import { ConversationAvatar } from './conversation-avatar'

export type ChatFilters = {
  search: string
  type: ConversationType | ''
}

type ChatListViewProps = {
  conversations: ConversationSummary[]
  filters: ChatFilters
  total: number
  currentUserId: string
  renderedAt: string
}

const SEARCH_DEBOUNCE_MS = 350

export function ChatListView({
  conversations,
  filters,
  total,
  currentUserId,
  renderedAt,
}: ChatListViewProps) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [searchInput, setSearchInput] = useState(filters.search)
  const [previousFilterSearch, setPreviousFilterSearch] = useState(filters.search)
  const [lastRequestedSearch, setLastRequestedSearch] = useState(filters.search)
  // Latest requested filters: updated immediately on interaction so a pending
  // debounce or filter click builds on the newest values instead of stale props.
  const [query, setQuery] = useState<ChatFilters>(filters)
  const [previousFilters, setPreviousFilters] = useState(filters)

  if (filters !== previousFilters) {
    setPreviousFilters(filters)
    setQuery(filters)
  }

  // Adopt URL changes that did not come from our own debounced typing (e.g. Back).
  if (filters.search !== previousFilterSearch) {
    setPreviousFilterSearch(filters.search)
    if (filters.search !== lastRequestedSearch.trim()) {
      setSearchInput(filters.search)
    }
  }

  const now = new Date(renderedAt)
  const hasFilters = Boolean(query.search || query.type)
  const unreadTotal = conversations.reduce((sum, conversation) => sum + conversation.unreadCount, 0)

  const navigate = useCallback(
    (next: Partial<ChatFilters>) => {
      const merged: ChatFilters = {
        search: (next.search ?? query.search).trim(),
        type: next.type ?? query.type,
      }
      setQuery(merged)

      const params = new URLSearchParams()
      if (merged.search) params.set('q', merged.search)
      if (merged.type) params.set('type', merged.type)
      const queryString = params.toString()
      startTransition(() => {
        router.replace(queryString ? `/chat?${queryString}` : '/chat', { scroll: false })
      })
    },
    [query, router],
  )

  useEffect(() => {
    const trimmed = searchInput.trim()
    if (trimmed === query.search) return
    const timer = window.setTimeout(() => {
      setLastRequestedSearch(trimmed)
      navigate({ search: trimmed })
    }, SEARCH_DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [searchInput, query.search, navigate])

  function clearFilters() {
    setSearchInput('')
    setLastRequestedSearch('')
    navigate({ search: '', type: '' })
  }

  const resultSummary = pending
    ? 'Memuat percakapan…'
    : total === 0
      ? hasFilters
        ? 'Tidak ada percakapan yang cocok'
        : 'Belum ada percakapan'
      : `${total} percakapan${hasFilters ? ' sesuai filter' : ''}${
          unreadTotal > 0 ? ` · ${unreadTotal} belum dibaca` : ''
        }`

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-2xl leading-tight font-semibold tracking-tight text-balance text-foreground sm:text-3xl">
          Chat
        </h1>
        <p className="text-base leading-relaxed text-pretty text-muted-foreground">
          Percakapan pribadi dan grup tim. Pilih percakapan untuk membaca dan membalas pesan.
        </p>
      </header>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <SearchInput
            id="chat-search"
            label="Cari percakapan"
            placeholder="Cari nama orang, grup, atau isi pesan…"
            value={searchInput}
            onChange={setSearchInput}
            className="w-full lg:max-w-md"
          />
          <div
            role="group"
            aria-label="Filter jenis percakapan"
            className="flex flex-wrap items-center gap-2"
          >
            <FilterChip active={query.type === ''} onClick={() => navigate({ type: '' })}>
              Semua
            </FilterChip>
            {CONVERSATION_TYPES.map((type) => (
              <FilterChip
                key={type}
                active={query.type === type}
                onClick={() => navigate({ type })}
              >
                {CONVERSATION_TYPE_LABEL[type]}
              </FilterChip>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <p
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 text-sm leading-5 text-muted-foreground"
          >
            {pending ? <Spinner className="size-4" /> : null}
            {resultSummary}
          </p>
          {hasFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-control px-2 text-sm font-medium text-primary-hover underline-offset-4 transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <X aria-hidden className="size-4" />
              Hapus filter
            </button>
          ) : null}
        </div>
      </div>

      <div
        aria-busy={pending || undefined}
        className={cn('transition-opacity', pending && 'opacity-60')}
      >
        {conversations.length === 0 ? (
          hasFilters ? (
            <EmptyState
              icon={SearchX}
              title="Tidak ada percakapan yang cocok"
              description="Coba kata kunci lain atau tampilkan semua jenis percakapan."
              action={
                <Button variant="outline" onClick={clearFilters}>
                  Hapus filter
                </Button>
              }
              className="py-14"
            />
          ) : (
            <EmptyState
              icon={MessagesSquare}
              title="Belum ada percakapan"
              description="Percakapan pribadi dan grup yang kamu ikuti akan muncul di sini."
              className="py-14"
            />
          )
        ) : (
          <Card className="overflow-hidden">
            <ul className="flex flex-col divide-y divide-border">
              {conversations.map((conversation) => (
                <li key={conversation.id}>
                  <ConversationRow
                    conversation={conversation}
                    currentUserId={currentUserId}
                    now={now}
                  />
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </div>
  )
}

function ConversationRow({
  conversation,
  currentUserId,
  now,
}: {
  conversation: ConversationSummary
  currentUserId: string
  now: Date
}) {
  const hasUnread = conversation.unreadCount > 0

  return (
    <Link
      href={`/chat/${conversation.id}`}
      className="flex items-center gap-3.5 px-4 py-4 transition-colors hover:bg-muted/60 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring sm:px-5"
    >
      <ConversationAvatar conversation={conversation} currentUserId={currentUserId} />

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-center gap-2">
          <p
            className={cn(
              'truncate text-sm leading-5 text-foreground',
              hasUnread ? 'font-semibold' : 'font-medium',
            )}
          >
            {conversation.title}
          </p>
          {conversation.type === 'group' ? (
            <Badge variant="neutral" className="hidden shrink-0 sm:inline-flex">
              Grup
            </Badge>
          ) : null}
          <time
            dateTime={conversation.updatedAt}
            className="ml-auto shrink-0 text-xs leading-4 text-muted-foreground"
          >
            {formatRelativeTime(conversation.updatedAt, now)}
          </time>
        </div>

        <div className="flex items-center gap-3">
          <p
            className={cn(
              'min-w-0 flex-1 truncate text-sm leading-5',
              hasUnread ? 'text-foreground' : 'text-muted-foreground',
            )}
          >
            {conversation.lastMessage ?? 'Belum ada pesan.'}
          </p>
          {hasUnread ? (
            <>
              <span
                aria-hidden
                className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] leading-none font-semibold tabular-nums text-primary-foreground"
              >
                {conversation.unreadCount}
              </span>
              <span className="sr-only">{conversation.unreadCount} pesan belum dibaca</span>
            </>
          ) : null}
        </div>
      </div>
    </Link>
  )
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex h-9 items-center rounded-full border px-3.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        active
          ? 'border-primary/30 bg-primary-soft text-primary-hover'
          : 'border-border bg-surface text-muted-foreground hover:bg-muted hover:text-foreground',
      )}
    >
      {children}
    </button>
  )
}
