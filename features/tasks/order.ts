import { TASK_STATUSES } from '@/lib/constants/tasks'
import type { Task, TaskStatus } from '@/types'

// Moves a task to a status and zero-based column index while preserving the
// relative order of every other task. Returns a new grouped array.
export function moveTaskInTasks(
  tasks: Task[],
  taskId: string,
  targetStatus: TaskStatus,
  targetPosition: number,
  changes: Partial<Task> = {},
): Task[] {
  const moving = tasks.find((task) => task.id === taskId)
  if (!moving) return tasks

  const columns = new Map<TaskStatus, Task[]>(
    TASK_STATUSES.map((status) => [status, tasks.filter((task) => task.status === status)]),
  )
  const source = columns.get(moving.status)
  const target = columns.get(targetStatus)
  if (!source || !target) return tasks

  const sourceIndex = source.findIndex((task) => task.id === taskId)
  if (sourceIndex === -1) return tasks
  source.splice(sourceIndex, 1)

  const updated: Task = { ...moving, ...changes, status: targetStatus }
  const insertAt = Math.min(Math.max(Math.trunc(targetPosition), 0), target.length)
  target.splice(insertAt, 0, updated)

  return TASK_STATUSES.flatMap((status) => columns.get(status) ?? [])
}
