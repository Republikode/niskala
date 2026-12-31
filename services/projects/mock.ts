import { ApiError } from '@/lib/api/errors'
import { requireSessionUserId } from '@/lib/auth/guard'
import { isProjectStatus } from '@/lib/constants/projects'
import type { ProjectRecord } from '@/mocks/fixtures/projects'
import { findMockUserById } from '@/mocks/fixtures/users'
import { nextMockId } from '@/mocks/ids'
import { toActivityItem, toProject } from '@/mocks/mappers'
import { runMockScenario } from '@/mocks/scenarios'
import { getMockStore, recordMockActivity } from '@/mocks/store'
import type { ActivityItem, ListParams, Paginated, Project } from '@/types'

import type {
  CreateProjectInput,
  ListProjectsParams,
  ProjectService,
  UpdateProjectInput,
} from './contract'

const DEFAULT_LIMIT = 12
const MAX_LIMIT = 50
const DEFAULT_ACTIVITY_LIMIT = 10
const MAX_ACTIVITY_LIMIT = 50
const NAME_MAX_LENGTH = 80
const DESCRIPTION_MAX_LENGTH = 300

function validationError(fieldErrors: Record<string, string>): ApiError {
  return new ApiError(422, {
    code: 'VALIDATION_ERROR',
    message: 'Data proyek tidak valid.',
    fieldErrors,
  })
}

// The mock adapter enforces the same reference rules as the real API so the
// service stays correct even when called outside the form.
function validateProjectInput(input: CreateProjectInput): void {
  const fieldErrors: Record<string, string> = {}

  const name = typeof input.name === 'string' ? input.name.trim() : ''
  if (!name) fieldErrors.name = 'Nama proyek wajib diisi.'
  else if (name.length > NAME_MAX_LENGTH) {
    fieldErrors.name = `Nama proyek maksimal ${NAME_MAX_LENGTH} karakter.`
  }

  const description = typeof input.description === 'string' ? input.description.trim() : ''
  if (description.length > DESCRIPTION_MAX_LENGTH) {
    fieldErrors.description = `Deskripsi maksimal ${DESCRIPTION_MAX_LENGTH} karakter.`
  }

  if (!isProjectStatus(input.status)) {
    fieldErrors.status = 'Status proyek tidak dikenal.'
  }

  if (!Number.isInteger(input.progress) || input.progress < 0 || input.progress > 100) {
    fieldErrors.progress = 'Progres harus berupa angka bulat 0–100.'
  }

  if (!input.ownerId || !findMockUserById(input.ownerId)) {
    fieldErrors.ownerId = 'Pemilik proyek tidak ditemukan.'
  }

  const memberIds = Array.isArray(input.memberIds) ? input.memberIds : []
  if (memberIds.length === 0) {
    fieldErrors.memberIds = 'Pilih minimal satu anggota.'
  } else if (memberIds.some((memberId) => !findMockUserById(memberId))) {
    fieldErrors.memberIds = 'Ada anggota yang tidak ditemukan.'
  } else if (input.ownerId && !memberIds.includes(input.ownerId)) {
    fieldErrors.memberIds = 'Pemilik proyek harus termasuk dalam anggota.'
  }

  if (Object.keys(fieldErrors).length > 0) throw validationError(fieldErrors)
}

function toProjectFields(input: CreateProjectInput) {
  const description = typeof input.description === 'string' ? input.description.trim() : ''
  return {
    name: input.name.trim(),
    description: description || null,
    status: input.status,
    progress: input.progress,
    ownerId: input.ownerId,
    memberIds: Array.from(new Set(input.memberIds)),
  }
}

function findProject(id: string): ProjectRecord | undefined {
  return getMockStore().projects.find((project) => project.id === id)
}

function requireProject(id: string): ProjectRecord {
  const project = findProject(id)
  if (!project) {
    throw new ApiError(404, { code: 'NOT_FOUND', message: 'Proyek tidak ditemukan.' })
  }
  return project
}

export const mockProjectService: ProjectService = {
  async list(params?: ListProjectsParams): Promise<Paginated<Project>> {
    const scenario = await runMockScenario('projects')
    if (scenario === 'empty') return { data: [], meta: { nextCursor: null, total: 0 } }

    await requireSessionUserId()

    const limit = Math.min(Math.max(Math.trunc(params?.limit ?? DEFAULT_LIMIT), 1), MAX_LIMIT)
    const parsedOffset = Number.parseInt(params?.cursor ?? '0', 10)
    const start = Number.isFinite(parsedOffset) && parsedOffset > 0 ? parsedOffset : 0
    const search = params?.search?.trim().toLowerCase()
    const status = isProjectStatus(params?.status) ? params.status : undefined

    const filtered = [...getMockStore().projects]
      .filter((project) => !status || project.status === status)
      .filter(
        (project) =>
          !search ||
          project.name.toLowerCase().includes(search) ||
          (project.description ?? '').toLowerCase().includes(search),
      )
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())

    const page = filtered.slice(start, start + limit)
    const nextOffset = start + page.length

    return {
      data: page.map(toProject),
      meta: {
        nextCursor: nextOffset < filtered.length ? String(nextOffset) : null,
        total: filtered.length,
      },
    }
  },

  async getById(id: string): Promise<Project> {
    await runMockScenario('projects')
    await requireSessionUserId()
    return toProject(requireProject(id))
  },

  async create(input: CreateProjectInput): Promise<Project> {
    await runMockScenario('projects')
    const userId = await requireSessionUserId()
    validateProjectInput(input)

    const store = getMockStore()
    const fields = toProjectFields(input)
    const record: ProjectRecord = {
      id: nextMockId('p', store.projects),
      ...fields,
      updatedAt: new Date().toISOString(),
    }
    store.projects.push(record)

    recordMockActivity({
      type: 'project_created',
      actorId: userId,
      message: `membuat proyek “${record.name}”`,
      context: record.name,
      projectId: record.id,
    })

    return toProject(record)
  },

  async update(id: string, input: UpdateProjectInput): Promise<Project> {
    await runMockScenario('projects')
    const userId = await requireSessionUserId()
    validateProjectInput(input)

    const store = getMockStore()
    const existing = requireProject(id)
    const fields = toProjectFields(input)
    const updated: ProjectRecord = {
      ...existing,
      ...fields,
      updatedAt: new Date().toISOString(),
    }
    store.projects[store.projects.indexOf(existing)] = updated

    recordMockActivity({
      type: 'project_updated',
      actorId: userId,
      message: `memperbarui proyek “${updated.name}”`,
      context: updated.name,
      projectId: updated.id,
    })

    return toProject(updated)
  },

  async archive(id: string): Promise<void> {
    await runMockScenario('projects')
    const userId = await requireSessionUserId()

    const store = getMockStore()
    const existing = requireProject(id)
    if (existing.status === 'archived') return

    const archived: ProjectRecord = {
      ...existing,
      status: 'archived',
      updatedAt: new Date().toISOString(),
    }
    store.projects[store.projects.indexOf(existing)] = archived

    recordMockActivity({
      type: 'project_archived',
      actorId: userId,
      message: `mengarsipkan proyek “${archived.name}”`,
      context: archived.name,
      projectId: archived.id,
    })
  },

  async listActivity(id: string, params?: ListParams): Promise<Paginated<ActivityItem>> {
    const scenario = await runMockScenario('projects')
    if (scenario === 'empty') return { data: [], meta: { nextCursor: null, total: 0 } }

    await requireSessionUserId()
    requireProject(id)

    const limit = Math.min(
      Math.max(Math.trunc(params?.limit ?? DEFAULT_ACTIVITY_LIMIT), 1),
      MAX_ACTIVITY_LIMIT,
    )
    const parsedOffset = Number.parseInt(params?.cursor ?? '0', 10)
    const start = Number.isFinite(parsedOffset) && parsedOffset > 0 ? parsedOffset : 0

    const sorted = getMockStore()
      .activities.filter((activity) => activity.projectId === id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    const page = sorted.slice(start, start + limit)
    const nextOffset = start + page.length

    return {
      data: page.map(toActivityItem),
      meta: {
        nextCursor: nextOffset < sorted.length ? String(nextOffset) : null,
        total: sorted.length,
      },
    }
  },
}
