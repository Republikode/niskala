import { UsersRound } from 'lucide-react'

import { Avatar } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'
import type { ConversationSummary } from '@/types'

type AvatarSize = 'sm' | 'md' | 'lg'

const GROUP_TILE_SIZES: Record<AvatarSize, string> = {
  sm: 'size-8',
  md: 'size-10',
  lg: 'size-12',
}

const GROUP_ICON_SIZES: Record<AvatarSize, string> = {
  sm: 'size-4',
  md: 'size-5',
  lg: 'size-6',
}

export function getConversationPartner(
  conversation: Pick<ConversationSummary, 'participants'>,
  currentUserId: string,
) {
  return (
    conversation.participants.find((participant) => participant.id !== currentUserId) ??
    conversation.participants[0] ??
    null
  )
}

type ConversationAvatarProps = {
  conversation: Pick<ConversationSummary, 'type' | 'title' | 'participants'>
  currentUserId: string
  size?: AvatarSize
  className?: string
}

// Personal conversations show the other participant's initials; groups get a
// shared tile so they read differently at a glance in lists and headers.
export function ConversationAvatar({
  conversation,
  currentUserId,
  size = 'md',
  className,
}: ConversationAvatarProps) {
  if (conversation.type === 'group') {
    return (
      <span
        aria-hidden
        className={cn(
          'grid shrink-0 place-items-center rounded-full border border-border bg-muted text-muted-foreground',
          GROUP_TILE_SIZES[size],
          className,
        )}
      >
        <UsersRound className={GROUP_ICON_SIZES[size]} />
      </span>
    )
  }

  const partner = getConversationPartner(conversation, currentUserId)
  return <Avatar name={partner?.name ?? conversation.title} size={size} className={className} />
}
