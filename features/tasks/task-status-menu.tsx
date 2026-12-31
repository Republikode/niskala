'use client'

import { Menu } from '@base-ui/react/menu'
import { Check, ChevronDown, MoreHorizontal } from 'lucide-react'

import { Spinner } from '@/components/ui/spinner'
import { TASK_STATUSES, TASK_STATUS_DOT_CLASS, TASK_STATUS_LABEL } from '@/lib/constants/tasks'
import { cn } from '@/lib/utils'
import type { TaskStatus } from '@/types'

type TaskStatusMenuProps = {
  status: TaskStatus
  taskTitle: string
  busy?: boolean
  variant?: 'icon' | 'pill'
  onChange: (next: TaskStatus) => void
  className?: string
}

// The status menu stays as an accessible alternative to drag-and-drop. It is a
// radio group, so keyboard users get arrow-key navigation and a checked status.
export function TaskStatusMenu({
  status,
  taskTitle,
  busy = false,
  variant = 'icon',
  onChange,
  className,
}: TaskStatusMenuProps) {
  return (
    <Menu.Root>
      <Menu.Trigger
        disabled={busy}
        aria-label={`Ubah status tugas “${taskTitle}”, saat ini ${TASK_STATUS_LABEL[status]}`}
        className={cn(
          'relative z-10 inline-flex shrink-0 items-center justify-center rounded-control text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none',
          variant === 'icon'
            ? 'size-8 text-muted-foreground hover:bg-muted hover:text-foreground data-[popup-open]:bg-muted data-[popup-open]:text-foreground'
            : 'h-11 w-full justify-start gap-2.5 border border-border bg-surface px-3 text-foreground hover:bg-muted data-[popup-open]:border-ring',
          className,
        )}
      >
        {busy ? (
          <Spinner className="size-4" label="Menyimpan status" />
        ) : variant === 'icon' ? (
          <MoreHorizontal aria-hidden className="size-4" />
        ) : (
          <>
            <span
              aria-hidden
              className={cn('size-2 shrink-0 rounded-full', TASK_STATUS_DOT_CLASS[status])}
            />
            <span className="flex-1 text-left">{TASK_STATUS_LABEL[status]}</span>
            <ChevronDown aria-hidden className="size-4 text-muted-foreground" />
          </>
        )}
      </Menu.Trigger>

      <Menu.Portal>
        <Menu.Positioner side="bottom" align="end" sideOffset={6} className="z-[60]">
          <Menu.Popup className="min-w-48 origin-[var(--transform-origin)] rounded-card border border-border bg-surface p-1.5 text-foreground shadow-popover outline-none transition-[opacity,transform] duration-150 data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0">
            <Menu.RadioGroup
              value={status}
              onValueChange={(value) => {
                if (typeof value === 'string' && value !== status) onChange(value as TaskStatus)
              }}
            >
              <p className="px-2.5 pt-1 pb-1.5 text-xs leading-4 font-medium text-muted-foreground">
                Pindahkan ke
              </p>
              {TASK_STATUSES.map((candidate) => (
                <Menu.RadioItem
                  key={candidate}
                  value={candidate}
                  closeOnClick
                  className="flex cursor-default items-center gap-2.5 rounded-control px-2.5 py-2 text-sm outline-none select-none data-[highlighted]:bg-muted"
                >
                  <span
                    aria-hidden
                    className={cn('size-2 shrink-0 rounded-full', TASK_STATUS_DOT_CLASS[candidate])}
                  />
                  <span className="flex-1">{TASK_STATUS_LABEL[candidate]}</span>
                  <Menu.RadioItemIndicator className="text-primary-hover">
                    <Check aria-hidden className="size-4" />
                  </Menu.RadioItemIndicator>
                </Menu.RadioItem>
              ))}
            </Menu.RadioGroup>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}
