import type { TaskPriority, TaskStatus } from '@/types'

// Single source for Kanban columns and status menus, in display order.
export const TASK_STATUSES: readonly TaskStatus[] = ['todo', 'in_progress', 'done']

export const TASK_STATUS_LABEL: Record<TaskStatus, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  done: 'Done',
}

export const TASK_STATUS_DESCRIPTION: Record<TaskStatus, string> = {
  todo: 'Belum dikerjakan',
  in_progress: 'Sedang dikerjakan',
  done: 'Sudah selesai',
}

export const TASK_STATUS_DOT_CLASS: Record<TaskStatus, string> = {
  todo: 'bg-muted-foreground',
  in_progress: 'bg-warning',
  done: 'bg-success',
}

export const TASK_PRIORITIES: readonly TaskPriority[] = ['high', 'medium', 'low']

export const TASK_PRIORITY_LABEL: Record<TaskPriority, string> = {
  high: 'Tinggi',
  medium: 'Sedang',
  low: 'Rendah',
}

export const TASK_PRIORITY_BADGE_VARIANT: Record<TaskPriority, 'danger' | 'warning' | 'neutral'> = {
  high: 'danger',
  medium: 'warning',
  low: 'neutral',
}

export const TASK_PRIORITY_SORT_ORDER: Record<TaskPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
}

export function isTaskStatus(value: unknown): value is TaskStatus {
  return typeof value === 'string' && (TASK_STATUSES as readonly string[]).includes(value)
}

export function isTaskPriority(value: unknown): value is TaskPriority {
  return typeof value === 'string' && (TASK_PRIORITIES as readonly string[]).includes(value)
}
