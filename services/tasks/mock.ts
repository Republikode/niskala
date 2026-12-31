import { ApiError } from '@/lib/api/errors'
import { requireSessionUserId } from '@/lib/auth/guard'
import {
  isTaskPriority,
  isTaskStatus,
  TASK_STATUSES,
  TASK_STATUS_LABEL,
} from '@/lib/constants/tasks'
import type { TaskRecord } from '@/mocks/fixtures/tasks'
import { findMockUserById } from '@/mocks/fixtures/users'
import { nextMockId } from '@/mocks/ids'
import { toTask } from '@/mocks/mappers'
import { runMockScenario } from '@/mocks/scenarios'
import { getMockStore, recordMockActivity, type MockStore } from '@/mocks/store'
import type { Paginated, Task, TaskStatus } from '@/types'

import type {
  CreateTaskInput,
  ListTasksParams,
  MoveTaskInput,
  TaskService,
  UpdateTaskInput,
} from './contract'

const DEFAULT_LIMIT = 20
const MAX_LIMIT = 100
const TITLE_MAX_LENGTH = 120
const DESCRIPTION_MAX_LENGTH = 600

function validationError(fieldErrors: Record<string, string>): ApiError {
  return new ApiError(422, {
    code: 'VALIDATION_ERROR',
    message: 'Data tugas tidak valid.',
    fieldErrors,
  })
}

function validateTaskInput(input: CreateTaskInput): void {
  const fieldErrors: Record<string, string> = {}

  const title = typeof input.title === 'string' ? input.title.trim() : ''
  if (!title) fieldErrors.title = 'Judul tugas wajib diisi.'
  else if (title.length > TITLE_MAX_LENGTH) {
    fieldErrors.title = `Judul tugas maksimal ${TITLE_MAX_LENGTH} karakter.`
  }

  const description = typeof input.description === 'string' ? input.description.trim() : ''
  if (description.length > DESCRIPTION_MAX_LENGTH) {
    fieldErrors.description = `Deskripsi maksimal ${DESCRIPTION_MAX_LENGTH} karakter.`
  }

  if (!isTaskStatus(input.status)) fieldErrors.status = 'Status tugas tidak dikenal.'
  if (!isTaskPriority(input.priority)) fieldErrors.priority = 'Prioritas tugas tidak dikenal.'

  const { projects } = getMockStore()
  if (!input.projectId || !projects.some((project) => project.id === input.projectId)) {
    fieldErrors.projectId = 'Proyek tidak ditemukan.'
  }

  if (input.assigneeId && !findMockUserById(input.assigneeId)) {
    fieldErrors.assigneeId = 'Anggota tidak ditemukan.'
  }

  if (input.dueDate !== null && input.dueDate !== undefined) {
    if (typeof input.dueDate !== 'string' || Number.isNaN(new Date(input.dueDate).getTime())) {
      fieldErrors.dueDate = 'Tenggat tidak valid.'
    }
  }

  if (Object.keys(fieldErrors).length > 0) throw validationError(fieldErrors)
}

function toTaskFields(input: CreateTaskInput) {
  const description = typeof input.description === 'string' ? input.description.trim() : ''
  return {
    title: input.title.trim(),
    description: description || null,
    status: input.status,
    priority: input.priority,
    assigneeId: input.assigneeId || null,
    projectId: input.projectId,
    dueDate: input.dueDate ?? null,
  }
}

function findTask(id: string): TaskRecord | undefined {
  return getMockStore().tasks.find((task) => task.id === id)
}

function requireTask(id: string): TaskRecord {
  const task = findTask(id)
  if (!task) throw new ApiError(404, { code: 'NOT_FOUND', message: 'Tugas tidak ditemukan.' })
  return task
}

function projectContext(projectId: string): { name: string | null; projectId: string } {
  const project = getMockStore().projects.find((candidate) => candidate.id === projectId)
  return { name: project?.name ?? null, projectId }
}

function logStatusChange(actorId: string, task: TaskRecord, title: string): void {
  const context = projectContext(task.projectId)
  if (task.status === 'done') {
    recordMockActivity({
      type: 'task_completed',
      actorId,
      message: `menyelesaikan tugas “${title}”`,
      context: context.name,
      projectId: context.projectId,
    })
    return
  }
  recordMockActivity({
    type: 'task_moved',
    actorId,
    message: `memindahkan tugas “${title}” ke ${TASK_STATUS_LABEL[task.status]}`,
    context: context.name,
    projectId: context.projectId,
  })
}

// Columns are ordered by status, then by the persisted per-column position.
function compareTasks(a: TaskRecord, b: TaskRecord): number {
  const status = TASK_STATUSES.indexOf(a.status) - TASK_STATUSES.indexOf(b.status)
  if (status !== 0) return status
  return a.position - b.position || a.id.localeCompare(b.id)
}

function sortedColumn(store: MockStore, status: TaskStatus): TaskRecord[] {
  return store.tasks
    .filter((task) => task.status === status)
    .sort((a, b) => a.position - b.position || a.id.localeCompare(b.id))
}

function saveColumn(store: MockStore, ordered: TaskRecord[]): void {
  ordered.forEach((record, position) => {
    const index = store.tasks.findIndex((task) => task.id === record.id)
    if (index === -1) {
      throw new Error(`Mock task "${record.id}" is missing from the store.`)
    }
    store.tasks[index] = record.position === position ? record : { ...record, position }
  })
}

// Applies a status and position change, keeping both affected columns
// contiguous so positions survive navigation and reloads in mock mode.
function moveTaskRecord(
  store: MockStore,
  actorId: string,
  existing: TaskRecord,
  targetStatus: TaskStatus,
  targetPosition: number,
): TaskRecord {
  const sameStatus = existing.status === targetStatus
  const completedAt = sameStatus
    ? existing.completedAt
    : targetStatus === 'done'
      ? new Date().toISOString()
      : null
  const moved: TaskRecord = { ...existing, status: targetStatus, completedAt }

  if (sameStatus) {
    const column = sortedColumn(store, targetStatus)
    const currentIndex = column.findIndex((task) => task.id === existing.id)
    const without = column.filter((task) => task.id !== existing.id)
    const insertAt = Math.min(Math.max(Math.trunc(targetPosition), 0), without.length)
    if (currentIndex === insertAt) return existing
    const reordered = [...without.slice(0, insertAt), moved, ...without.slice(insertAt)]
    saveColumn(store, reordered)
    return moved
  }

  const source = sortedColumn(store, existing.status).filter((task) => task.id !== existing.id)
  saveColumn(store, source)

  const target = sortedColumn(store, targetStatus)
  const insertAt = Math.min(Math.max(Math.trunc(targetPosition), 0), target.length)
  const reordered = [...target.slice(0, insertAt), moved, ...target.slice(insertAt)]
  saveColumn(store, reordered)
  logStatusChange(actorId, moved, moved.title)
  return moved
}

export const mockTaskService: TaskService = {
  async list(params?: ListTasksParams): Promise<Paginated<Task>> {
    const scenario = await runMockScenario('tasks')
    if (scenario === 'empty') return { data: [], meta: { nextCursor: null, total: 0 } }

    await requireSessionUserId()

    const limit = Math.min(Math.max(Math.trunc(params?.limit ?? DEFAULT_LIMIT), 1), MAX_LIMIT)
    const parsedOffset = Number.parseInt(params?.cursor ?? '0', 10)
    const start = Number.isFinite(parsedOffset) && parsedOffset > 0 ? parsedOffset : 0
    const search = params?.search?.trim().toLowerCase()
    const status = isTaskStatus(params?.status) ? params.status : undefined
    const priority = isTaskPriority(params?.priority) ? params.priority : undefined

    const filtered = [...getMockStore().tasks]
      .filter((task) => !status || task.status === status)
      .filter((task) => !priority || task.priority === priority)
      .filter((task) => !params?.assigneeId || task.assigneeId === params.assigneeId)
      .filter((task) => !params?.projectId || task.projectId === params.projectId)
      .filter(
        (task) =>
          !search ||
          task.title.toLowerCase().includes(search) ||
          (task.description ?? '').toLowerCase().includes(search),
      )
      .sort(compareTasks)

    const page = filtered.slice(start, start + limit)
    const nextOffset = start + page.length

    return {
      data: page.map(toTask),
      meta: {
        nextCursor: nextOffset < filtered.length ? String(nextOffset) : null,
        total: filtered.length,
      },
    }
  },

  async getById(id: string): Promise<Task> {
    await runMockScenario('tasks')
    await requireSessionUserId()
    return toTask(requireTask(id))
  },

  async create(input: CreateTaskInput): Promise<Task> {
    await runMockScenario('tasks')
    const userId = await requireSessionUserId()
    validateTaskInput(input)

    const store = getMockStore()
    const fields = toTaskFields(input)
    const now = new Date().toISOString()
    const record: TaskRecord = {
      id: nextMockId('t', store.tasks),
      ...fields,
      completedAt: fields.status === 'done' ? now : null,
      position: sortedColumn(store, fields.status).length,
    }
    store.tasks.push(record)

    const context = projectContext(record.projectId)
    recordMockActivity({
      type: 'task_created',
      actorId: userId,
      message: `menambahkan tugas “${record.title}”`,
      context: context.name,
      projectId: context.projectId,
    })

    return toTask(record)
  },

  async update(id: string, input: UpdateTaskInput): Promise<Task> {
    await runMockScenario('tasks')
    const userId = await requireSessionUserId()
    validateTaskInput(input)

    const store = getMockStore()
    const existing = requireTask(id)
    const fields = toTaskFields(input)
    const statusChanged = existing.status !== fields.status
    const assigneeChanged = existing.assigneeId !== fields.assigneeId
    const detailsChanged =
      existing.title !== fields.title ||
      existing.description !== fields.description ||
      existing.priority !== fields.priority ||
      existing.projectId !== fields.projectId ||
      existing.dueDate !== fields.dueDate

    const updated: TaskRecord = {
      ...existing,
      ...fields,
      completedAt: statusChanged
        ? fields.status === 'done'
          ? new Date().toISOString()
          : null
        : existing.completedAt,
    }
    let savedTask = updated
    store.tasks[store.tasks.indexOf(existing)] = updated
    if (statusChanged) {
      saveColumn(store, sortedColumn(store, existing.status))
      const target = sortedColumn(store, updated.status).filter((task) => task.id !== updated.id)
      const appended: TaskRecord = { ...updated, position: target.length }
      saveColumn(store, [...target, appended])
      savedTask = appended
    }

    const context = projectContext(savedTask.projectId)
    if (statusChanged) {
      logStatusChange(userId, savedTask, savedTask.title)
    } else if (assigneeChanged) {
      const assignee = findMockUserById(savedTask.assigneeId)
      recordMockActivity({
        type: 'task_assigned',
        actorId: userId,
        message: assignee
          ? `menugaskan “${savedTask.title}” kepada ${assignee.name}`
          : `melepas penugasan “${savedTask.title}”`,
        context: context.name,
        projectId: context.projectId,
      })
    } else if (detailsChanged) {
      recordMockActivity({
        type: 'task_updated',
        actorId: userId,
        message: `memperbarui tugas “${savedTask.title}”`,
        context: context.name,
        projectId: context.projectId,
      })
    }

    return toTask(savedTask)
  },

  async updateStatus(id: string, status: TaskStatus): Promise<Task> {
    await runMockScenario('tasks')
    const userId = await requireSessionUserId()

    if (!isTaskStatus(status)) {
      throw validationError({ status: 'Status tugas tidak dikenal.' })
    }

    const store = getMockStore()
    const existing = requireTask(id)
    if (existing.status === status) return toTask(existing)

    const moved = moveTaskRecord(
      store,
      userId,
      existing,
      status,
      sortedColumn(store, status).length,
    )
    return toTask(moved)
  },

  async move(id: string, input: MoveTaskInput): Promise<Task> {
    await runMockScenario('tasks')
    const userId = await requireSessionUserId()
    const status = input?.status
    const position = input?.position

    if (!isTaskStatus(status)) {
      throw validationError({ status: 'Status tugas tidak dikenal.' })
    }
    if (typeof position !== 'number' || !Number.isInteger(position) || position < 0) {
      throw validationError({ position: 'Posisi tugas tidak valid.' })
    }

    const store = getMockStore()
    const existing = requireTask(id)
    const moved = moveTaskRecord(store, userId, existing, status, position)
    return toTask(moved)
  },
}
