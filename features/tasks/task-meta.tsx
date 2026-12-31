import { CalendarDays, CircleAlert, UserRound } from 'lucide-react'

import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import {
  TASK_PRIORITY_BADGE_VARIANT,
  TASK_PRIORITY_LABEL,
  TASK_STATUS_DOT_CLASS,
} from '@/lib/constants/tasks'
import { formatClockTime, formatShortDate, getDueInfo, type DueTone } from '@/lib/format/date'
import { cn } from '@/lib/utils'
import type { TaskPriority, TaskStatus, UserSummary } from '@/types'

export function TaskPriorityBadge({
  priority,
  className,
}: {
  priority: TaskPriority
  className?: string
}) {
  return (
    <Badge variant={TASK_PRIORITY_BADGE_VARIANT[priority]} className={className}>
      {TASK_PRIORITY_LABEL[priority]}
    </Badge>
  )
}

export function TaskStatusDot({ status, className }: { status: TaskStatus; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn('size-2 shrink-0 rounded-full', TASK_STATUS_DOT_CLASS[status], className)}
    />
  )
}

const DUE_TONE_CLASS: Record<DueTone, string> = {
  overdue: 'text-danger',
  today: 'text-warning',
  soon: 'text-foreground',
  later: 'text-muted-foreground',
}

export function TaskDueDate({
  dueDate,
  now,
  done = false,
  className,
}: {
  dueDate?: string | null
  now?: Date
  done?: boolean
  className?: string
}) {
  if (!dueDate) {
    return (
      <span
        className={cn(
          'inline-flex min-w-0 items-center gap-1.5 text-xs leading-4 text-muted-foreground',
          className,
        )}
      >
        <CalendarDays aria-hidden className="size-3.5 shrink-0" />
        <span className="truncate">Tanpa tenggat</span>
      </span>
    )
  }

  // Finished tasks show the calendar date instead of an overdue warning.
  if (done) {
    return (
      <span
        className={cn(
          'inline-flex min-w-0 items-center gap-1.5 text-xs leading-4 font-medium text-muted-foreground',
          className,
        )}
      >
        <CalendarDays aria-hidden className="size-3.5 shrink-0" />
        <span className="truncate">{`${formatShortDate(dueDate)}, ${formatClockTime(dueDate)}`}</span>
      </span>
    )
  }

  const due = getDueInfo(dueDate, now)
  if (!due) {
    return (
      <span
        className={cn(
          'inline-flex min-w-0 items-center gap-1.5 text-xs leading-4 text-muted-foreground',
          className,
        )}
      >
        <CalendarDays aria-hidden className="size-3.5 shrink-0" />
        <span className="truncate">Tanpa tenggat</span>
      </span>
    )
  }

  return (
    <span
      className={cn(
        'inline-flex min-w-0 items-center gap-1.5 text-xs leading-4 font-medium',
        DUE_TONE_CLASS[due.tone],
        className,
      )}
    >
      {due.tone === 'overdue' ? (
        <CircleAlert aria-hidden className="size-3.5 shrink-0" />
      ) : (
        <CalendarDays aria-hidden className="size-3.5 shrink-0" />
      )}
      <span className="truncate">{due.label}</span>
    </span>
  )
}

export function TaskAssigneeAvatar({
  assignee,
  className,
}: {
  assignee?: UserSummary | null
  className?: string
}) {
  if (!assignee) {
    return (
      <span
        aria-hidden
        className={cn(
          'grid size-8 shrink-0 place-items-center rounded-full border border-dashed border-border text-muted-foreground',
          className,
        )}
      >
        <UserRound className="size-3.5" />
      </span>
    )
  }

  return <Avatar name={assignee.name} size="sm" className={className} />
}
