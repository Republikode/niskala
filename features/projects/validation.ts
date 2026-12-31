import { isProjectStatus } from '@/lib/constants/projects'
import type { CreateProjectInput } from '@/services/projects'
import type { ProjectStatus } from '@/types'

export const PROJECT_NAME_MIN = 3
export const PROJECT_NAME_MAX = 80
export const PROJECT_DESCRIPTION_MAX = 300

export type ProjectFormValues = {
  name: string
  description: string
  status: ProjectStatus
  progress: string
  ownerId: string
  memberIds: string[]
}

export type ProjectField = 'name' | 'description' | 'status' | 'progress' | 'ownerId' | 'memberIds'

export type ProjectFieldErrors = Partial<Record<ProjectField, string>>

export function validateProjectForm(values: ProjectFormValues): ProjectFieldErrors {
  const fieldErrors: ProjectFieldErrors = {}

  const name = values.name.trim()
  if (!name) fieldErrors.name = 'Nama proyek wajib diisi.'
  else if (name.length < PROJECT_NAME_MIN) {
    fieldErrors.name = `Nama proyek minimal ${PROJECT_NAME_MIN} karakter.`
  } else if (name.length > PROJECT_NAME_MAX) {
    fieldErrors.name = `Nama proyek maksimal ${PROJECT_NAME_MAX} karakter.`
  }

  if (values.description.trim().length > PROJECT_DESCRIPTION_MAX) {
    fieldErrors.description = `Deskripsi maksimal ${PROJECT_DESCRIPTION_MAX} karakter.`
  }

  if (!isProjectStatus(values.status)) {
    fieldErrors.status = 'Pilih status proyek yang tersedia.'
  }

  const progress = values.progress.trim()
  if (!/^\d+$/.test(progress) || Number(progress) > 100) {
    fieldErrors.progress = 'Progres harus berupa angka bulat 0–100.'
  }

  if (!values.ownerId) {
    fieldErrors.ownerId = 'Pemilik proyek wajib dipilih.'
  }

  if (values.memberIds.length === 0) {
    fieldErrors.memberIds = 'Pilih minimal satu anggota.'
  } else if (values.ownerId && !values.memberIds.includes(values.ownerId)) {
    fieldErrors.memberIds = 'Pemilik proyek harus termasuk dalam anggota.'
  }

  return fieldErrors
}

export function toProjectInput(values: ProjectFormValues): CreateProjectInput {
  const description = values.description.trim()
  return {
    name: values.name.trim(),
    description: description || null,
    status: values.status,
    progress: Number(values.progress.trim()),
    ownerId: values.ownerId,
    memberIds: Array.from(new Set(values.memberIds)),
  }
}

// Server actions receive untrusted payloads, so every field is coerced before
// validation; anything unexpected becomes an empty value and fails validation.
export function normalizeProjectForm(input: unknown): ProjectFormValues {
  const record = typeof input === 'object' && input !== null ? (input as Record<string, unknown>) : {}
  const rawStatus = record.status
  const rawProgress = record.progress
  const rawMembers = record.memberIds

  return {
    name: typeof record.name === 'string' ? record.name.slice(0, 500) : '',
    description: typeof record.description === 'string' ? record.description.slice(0, 2000) : '',
    status: (typeof rawStatus === 'string' ? rawStatus : '') as ProjectStatus,
    progress:
      typeof rawProgress === 'number' || typeof rawProgress === 'string'
        ? String(rawProgress).slice(0, 12)
        : '',
    ownerId: typeof record.ownerId === 'string' ? record.ownerId.slice(0, 100) : '',
    memberIds: Array.isArray(rawMembers)
      ? Array.from(
          new Set(rawMembers.filter((id): id is string => typeof id === 'string' && id.length > 0)),
        ).slice(0, 100)
      : [],
  }
}
