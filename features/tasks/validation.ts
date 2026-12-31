import { isTaskPriority, isTaskStatus } from '@/lib/constants/tasks'
import { fromDateTimeInputValue } from '@/lib/format/date'
import type { CreateTaskInput } from '@/services/tasks'
import type { TaskPriority, TaskStatus } from '@/types'

export const TASK_TITLE_MIN = 3
export const TASK_TITLE_MAX = 120
export const TASK_DESCRIPTION_MAX = 600

export type TaskFormValues = {
  title: string
  description: string
  status: TaskStatus
  priority: TaskPriority
  projectId: string
  assigneeId: string
  dueDate: string
}

export type TaskField = keyof TaskFormValues

export type TaskFieldErrors = Partial<Record<TaskField, string>>

export function validateTaskForm(values: TaskFormValues): TaskFieldErrors {
  const errors: TaskFieldErrors = {}

  const title = values.title.trim()
  if (!title) errors.title = 'Judul tugas wajib diisi.'
  else if (title.length < TASK_TITLE_MIN) {
    errors.title = `Judul tugas minimal ${TASK_TITLE_MIN} karakter.`
  } else if (title.length > TASK_TITLE_MAX) {
    errors.title = `Judul tugas maksimal ${TASK_TITLE_MAX} karakter.`
  }

  if (values.description.trim().length > TASK_DESCRIPTION_MAX) {
    errors.description = `Deskripsi maksimal ${TASK_DESCRIPTION_MAX} karakter.`
  }

  if (!isTaskStatus(values.status)) errors.status = 'Pilih status tugas yang tersedia.'
  if (!isTaskPriority(values.priority)) errors.priority = 'Pilih prioritas yang tersedia.'

  if (!values.projectId) errors.projectId = 'Proyek wajib dipilih.'

  if (values.dueDate && fromDateTimeInputValue(values.dueDate) === null) {
    errors.dueDate = 'Format tenggat tidak valid.'
  }

  return errors
}

export function toTaskInput(values: TaskFormValues): CreateTaskInput {
  const description = values.description.trim()
  return {
    title: values.title.trim(),
    description: description || null,
    status: values.status,
    priority: values.priority,
    projectId: values.projectId,
    assigneeId: values.assigneeId || null,
    dueDate: values.dueDate ? fromDateTimeInputValue(values.dueDate) : null,
  }
}

// Server actions receive untrusted payloads, so every field is coerced before
// validation; oversized strings are trimmed here and rejected by the validator.
export function normalizeTaskForm(input: unknown): TaskFormValues {
  const record = typeof input === 'object' && input !== null ? (input as Record<string, unknown>) : {}
  const pick = (key: string) =>
    typeof record[key] === 'string' ? (record[key] as string).slice(0, 2000) : ''

  return {
    title: pick('title'),
    description: pick('description'),
    status: pick('status') as TaskStatus,
    priority: pick('priority') as TaskPriority,
    projectId: pick('projectId'),
    assigneeId: pick('assigneeId'),
    dueDate: pick('dueDate'),
  }
}
