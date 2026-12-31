'use server'

import { revalidatePath } from 'next/cache'

import { toActionFailure, type ActionFailure } from '@/features/shared/action-error'
import { isTaskStatus } from '@/lib/constants/tasks'
import { taskService } from '@/services/tasks'
import type { Task } from '@/types'

import { normalizeTaskForm, toTaskInput, validateTaskForm, type TaskField } from './validation'

export type TaskActionState = { ok: true; task: Task } | ActionFailure<TaskField>

function revalidateTaskViews(projectId?: string | null) {
  revalidatePath('/tasks')
  revalidatePath('/dashboard')
  if (projectId) {
    revalidatePath(`/projects/${projectId}`)
    revalidatePath('/projects')
  }
}

function readTaskId(id: unknown): string | null {
  return typeof id === 'string' && id.trim() ? id.trim() : null
}

export async function createTaskAction(input: unknown): Promise<TaskActionState> {
  const values = normalizeTaskForm(input)
  const fieldErrors = validateTaskForm(values)
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, message: 'Periksa kembali isian kamu.', fieldErrors }
  }

  try {
    const task = await taskService.create(toTaskInput(values))
    revalidateTaskViews(task.projectId)
    return { ok: true, task }
  } catch (error) {
    return toActionFailure(error, 'Tugas belum bisa dibuat. Coba lagi beberapa saat lagi.')
  }
}

export async function updateTaskAction(id: unknown, input: unknown): Promise<TaskActionState> {
  const taskId = readTaskId(id)
  if (!taskId) return { ok: false, message: 'Tugas tidak ditemukan.' }

  const values = normalizeTaskForm(input)
  const fieldErrors = validateTaskForm(values)
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, message: 'Periksa kembali isian kamu.', fieldErrors }
  }

  try {
    const task = await taskService.update(taskId, toTaskInput(values))
    revalidateTaskViews(task.projectId)
    return { ok: true, task }
  } catch (error) {
    return toActionFailure(error, 'Perubahan tugas belum bisa disimpan. Coba lagi beberapa saat lagi.')
  }
}

export async function changeTaskStatusAction(
  id: unknown,
  status: unknown,
): Promise<TaskActionState> {
  const taskId = readTaskId(id)
  if (!taskId) return { ok: false, message: 'Tugas tidak ditemukan.' }
  if (!isTaskStatus(status)) return { ok: false, message: 'Status tugas tidak dikenal.' }

  try {
    const task = await taskService.updateStatus(taskId, status)
    revalidateTaskViews(task.projectId)
    return { ok: true, task }
  } catch (error) {
    return toActionFailure(error, 'Status tugas belum bisa disimpan. Coba lagi beberapa saat lagi.')
  }
}

export async function moveTaskAction(
  id: unknown,
  status: unknown,
  position: unknown,
): Promise<TaskActionState> {
  const taskId = readTaskId(id)
  if (!taskId) return { ok: false, message: 'Tugas tidak ditemukan.' }
  if (!isTaskStatus(status)) return { ok: false, message: 'Status tugas tidak dikenal.' }
  if (typeof position !== 'number' || !Number.isInteger(position) || position < 0) {
    return { ok: false, message: 'Posisi tugas tidak valid.' }
  }

  try {
    const task = await taskService.move(taskId, { status, position })
    revalidateTaskViews(task.projectId)
    return { ok: true, task }
  } catch (error) {
    return toActionFailure(error, 'Urutan tugas belum bisa disimpan. Coba lagi beberapa saat lagi.')
  }
}
