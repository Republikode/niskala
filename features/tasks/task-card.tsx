'use client'

import type { ReactNode } from 'react'
import { FolderKanban } from 'lucide-react'

import { cn } from '@/lib/utils'
import type { Task, TaskStatus } from '@/types'

import { TaskAssigneeAvatar, TaskDueDate, TaskPriorityBadge } from './task-meta'
import { TaskStatusMenu } from './task-status-menu'

type TaskCardProps = {
  task: Task
  projectName: string | null
  now: Date
  busy: boolean
  dragging?: boolean
  overlay?: boolean
  dragHandle?: ReactNode
  onOpen: (task: Task) => void
  onChangeStatus: (task: Task, next: TaskStatus) => void
}

export function TaskCard({
  task,
  projectName,
  now,
  busy,
  dragging = false,
  overlay = false,
  dragHandle,
  onOpen,
  onChangeStatus,
}: TaskCardProps) {
  const done = task.status === 'done'
  const assigneeName = task.assignee?.name ?? 'Belum ditugaskan'

  return (
    <article
      aria-busy={busy || undefined}
      aria-hidden={overlay || undefined}
      className={cn(
        'relative flex flex-col gap-3 rounded-control border border-border bg-surface p-3.5 shadow-card transition-[border-color,opacity] hover:border-foreground/25 focus-within:border-foreground/25',
        busy && 'opacity-80',
        dragging && 'opacity-40',
        overlay && 'border-foreground/20 shadow-popover',
      )}
    >
      <div className="flex items-start gap-2">
        {dragHandle ? <span className="relative z-10 -mt-1 -ml-1">{dragHandle}</span> : null}
        <div className="min-w-0 flex-1">
          {overlay ? (
            <span className="block text-sm leading-5 font-medium text-pretty text-foreground">
              {task.title}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onOpen(task)}
              className="rounded-control text-left text-sm leading-5 font-medium text-pretty text-foreground after:absolute after:inset-0 after:rounded-control focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring"
            >
              {task.title}
            </button>
          )}
        </div>
        {!overlay ? (
          <TaskStatusMenu
            status={task.status}
            taskTitle={task.title}
            busy={busy}
            onChange={(next) => onChangeStatus(task, next)}
            className="-mt-1 -mr-1"
          />
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
        <TaskPriorityBadge priority={task.priority} />
        {projectName ? (
          <span className="inline-flex min-w-0 items-center gap-1.5 text-xs leading-4 text-muted-foreground">
            <FolderKanban aria-hidden className="size-3.5 shrink-0" />
            <span className="truncate">{projectName}</span>
          </span>
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-2">
        <TaskDueDate dueDate={task.dueDate} now={now} done={done} />
        <span className="shrink-0" title={assigneeName}>
          <TaskAssigneeAvatar assignee={task.assignee} />
          <span className="sr-only">Penanggung jawab: {assigneeName}</span>
        </span>
      </div>
    </article>
  )
}
