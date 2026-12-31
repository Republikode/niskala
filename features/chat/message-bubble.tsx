'use client'

import { CircleAlert, RotateCcw } from 'lucide-react'

import { Avatar } from '@/components/ui/avatar'
import { Spinner } from '@/components/ui/spinner'
import { formatClockTime } from '@/lib/format/date'
import { cn } from '@/lib/utils'

import type { ThreadMessage } from './types'

type MessageBubbleProps = {
  message: ThreadMessage
  isOwn: boolean
  isGroup: boolean
  showSender: boolean
  showAvatar: boolean
  onRetry: (message: ThreadMessage) => void
}

export function MessageBubble({
  message,
  isOwn,
  isGroup,
  showSender,
  showAvatar,
  onRetry,
}: MessageBubbleProps) {
  const failed = message.clientStatus === 'failed'
  const sending = message.clientStatus === 'sending'
  const showName = !isOwn && isGroup && showSender

  return (
    <li className={cn('flex items-end gap-2.5', isOwn ? 'justify-end' : 'justify-start')}>
      {!isOwn ? (
        showAvatar ? (
          <Avatar name={message.sender.name} size="sm" className="mb-0.5" />
        ) : (
          <span aria-hidden className="size-8 shrink-0" />
        )
      ) : null}

      <div
        className={cn(
          'flex min-w-0 max-w-[85%] flex-col sm:max-w-[70%]',
          isOwn ? 'items-end' : 'items-start',
        )}
      >
        {showName ? (
          <p className="mb-1 px-1 text-xs leading-4 font-medium text-muted-foreground">
            {message.sender.name}
            {message.sender.jobTitle ? (
              <span className="font-normal"> · {message.sender.jobTitle}</span>
            ) : null}
          </p>
        ) : null}

        <div
          aria-busy={sending || undefined}
          className={cn(
            'max-w-full rounded-card px-3.5 py-2.5 text-sm leading-relaxed break-words whitespace-pre-line shadow-card',
            isOwn
              ? 'rounded-br-sm bg-primary text-primary-foreground'
              : 'rounded-bl-sm border border-border bg-surface text-foreground',
            failed && 'border border-danger/30 bg-danger-soft text-foreground',
            sending && 'opacity-70',
          )}
        >
          <p className="text-pretty">{message.content}</p>
          <div
            className={cn(
              'mt-1.5 flex items-center justify-end gap-1.5 text-[11px] leading-4',
              isOwn && !failed ? 'text-primary-foreground/80' : 'text-muted-foreground',
            )}
          >
            {sending ? (
              <>
                <Spinner className="size-3" />
                <span>Mengirim…</span>
              </>
            ) : (
              <>
                {failed ? (
                  <CircleAlert aria-hidden className="size-3 text-danger" />
                ) : null}
                <time dateTime={message.createdAt}>{formatClockTime(message.createdAt)}</time>
              </>
            )}
          </div>
        </div>

        {failed ? (
          <div
            role="alert"
            className="mt-1.5 flex flex-wrap items-center justify-end gap-2 px-0.5 text-xs leading-4 text-danger"
          >
            <span>{message.clientError ?? 'Pesan gagal dikirim.'}</span>
            <button
              type="button"
              onClick={() => onRetry(message)}
              aria-label={`Coba kirim ulang pesan: ${message.content.slice(0, 60)}`}
              className="inline-flex h-8 items-center gap-1.5 rounded-control border border-danger/30 bg-surface px-2.5 text-xs leading-4 font-medium text-danger transition-colors hover:bg-danger-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <RotateCcw aria-hidden className="size-3.5" />
              Coba lagi
            </button>
          </div>
        ) : null}
      </div>
    </li>
  )
}
