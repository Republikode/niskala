import { ApiError } from '@/lib/api/errors'
import { requireSessionUserId } from '@/lib/auth/guard'
import {
  FILE_KIND_LABEL,
  formatFileSize,
  getFileKind,
  isFileKind,
  sanitizeMimeType,
  validateUploadCandidate,
} from '@/lib/constants/library'
import { formatClockTime, formatLongDate } from '@/lib/format/date'
import type { FileRecord } from '@/mocks/fixtures/files'
import { findMockUserById } from '@/mocks/fixtures/users'
import { nextMockId } from '@/mocks/ids'
import { toFileItem } from '@/mocks/mappers'
import { runMockScenario } from '@/mocks/scenarios'
import { getMockStore, recordMockActivity } from '@/mocks/store'
import type { FileItem, Paginated } from '@/types'

import type { FileDownload, LibraryService, ListFilesParams, UploadFileInput } from './contract'

const DEFAULT_LIMIT = 50
const MAX_LIMIT = 100

function validationError(fieldErrors: Record<string, string>): ApiError {
  return new ApiError(422, {
    code: 'VALIDATION_ERROR',
    message: 'Data berkas tidak valid.',
    fieldErrors,
  })
}

function parseOffset(cursor: string | undefined): number {
  const parsed = Number.parseInt(cursor ?? '0', 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0
}

function findFile(id: string): FileRecord | undefined {
  return getMockStore().files.find((file) => file.id === id)
}

function requireFile(id: string): FileRecord {
  const file = findFile(id)
  if (!file) {
    throw new ApiError(404, { code: 'NOT_FOUND', message: 'Berkas tidak ditemukan.' })
  }
  return file
}

function validateUploadInput(input: UploadFileInput): void {
  const fieldErrors: Record<string, string> = {}
  const name = typeof input?.name === 'string' ? input.name.trim() : ''
  const mimeType = typeof input?.mimeType === 'string' ? input.mimeType : ''
  const size = typeof input?.size === 'number' ? input.size : Number.NaN

  const candidateError = validateUploadCandidate({ name, mimeType, size })
  if (candidateError) fieldErrors.file = candidateError

  if (input?.projectId) {
    const exists = getMockStore().projects.some((project) => project.id === input.projectId)
    if (!exists) fieldErrors.projectId = 'Proyek tidak ditemukan.'
  }

  if (Object.keys(fieldErrors).length > 0) throw validationError(fieldErrors)
}

function sampleDownload(record: FileRecord): FileDownload {
  const owner = findMockUserById(record.ownerId)
  const project = record.projectId
    ? getMockStore().projects.find((candidate) => candidate.id === record.projectId)
    : null
  const baseName = record.name.replace(/\.[^.]+$/, '') || record.name
  const safeName = baseName.replace(/[\\/:*?"<>|]+/g, '-').trim() || 'berkas'
  const kind = getFileKind(record.mimeType, record.name)

  const lines = [
    'Niskala — berkas contoh (mode mock)',
    '',
    `Nama berkas : ${record.name}`,
    `Jenis       : ${FILE_KIND_LABEL[kind]} (${record.mimeType})`,
    `Ukuran      : ${formatFileSize(record.size)}`,
    `Pemilik     : ${owner?.name ?? 'Anggota tim'}`,
    `Diunggah    : ${formatLongDate(record.uploadedAt)}, ${formatClockTime(record.uploadedAt)} WITA`,
    `Proyek      : ${project?.name ?? 'Tanpa proyek'}`,
    '',
    'Berkas ini dihasilkan sebagai contoh unduhan karena mode mock tidak menyimpan isi berkas.',
    'Setelah backend terhubung, unduhan akan berisi berkas asli.',
  ]

  return {
    fileName: `${safeName}-contoh.txt`,
    mimeType: 'text/plain;charset=utf-8',
    content: lines.join('\n'),
  }
}

export const mockLibraryService: LibraryService = {
  async listFiles(params?: ListFilesParams): Promise<Paginated<FileItem>> {
    const scenario = await runMockScenario('library')
    if (scenario === 'empty') return { data: [], meta: { nextCursor: null, total: 0 } }

    await requireSessionUserId()

    const limit = Math.min(Math.max(Math.trunc(params?.limit ?? DEFAULT_LIMIT), 1), MAX_LIMIT)
    const start = parseOffset(params?.cursor)
    const search = params?.search?.trim().toLowerCase()
    const kind = isFileKind(params?.kind) ? params.kind : undefined
    const projectId = params?.projectId?.trim() || undefined

    const filtered = getMockStore()
      .files.map(toFileItem)
      .filter((file) => !kind || file.kind === kind)
      .filter((file) => !projectId || file.projectId === projectId)
      .filter(
        (file) =>
          !search ||
          file.name.toLowerCase().includes(search) ||
          file.owner.name.toLowerCase().includes(search),
      )
      .sort(
        (a, b) =>
          new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime() ||
          a.id.localeCompare(b.id),
      )

    const page = filtered.slice(start, start + limit)
    const nextOffset = start + page.length

    return {
      data: page,
      meta: {
        nextCursor: nextOffset < filtered.length ? String(nextOffset) : null,
        total: filtered.length,
      },
    }
  },

  async getFile(id: string): Promise<FileItem> {
    await runMockScenario('library')
    await requireSessionUserId()
    return toFileItem(requireFile(id))
  },

  async uploadFile(input: UploadFileInput): Promise<FileItem> {
    await runMockScenario('library')
    const userId = await requireSessionUserId()
    validateUploadInput(input)

    const store = getMockStore()
    const name = input.name.trim()
    const projectId = input.projectId?.trim() || null
    const record: FileRecord = {
      id: nextMockId('f', store.files),
      name,
      mimeType: sanitizeMimeType(input.mimeType, name),
      size: Math.trunc(input.size),
      ownerId: userId,
      uploadedAt: new Date().toISOString(),
      projectId,
    }
    store.files.push(record)

    const project = projectId ? store.projects.find((candidate) => candidate.id === projectId) : null
    recordMockActivity({
      type: 'file_uploaded',
      actorId: userId,
      message: `mengunggah “${record.name}”`,
      context: project?.name ?? null,
      projectId,
    })

    return toFileItem(record)
  },

  async downloadFile(id: string): Promise<FileDownload> {
    await runMockScenario('library')
    await requireSessionUserId()
    return sampleDownload(requireFile(id))
  },

  async deleteFile(id: string): Promise<void> {
    await runMockScenario('library')
    await requireSessionUserId()
    const store = getMockStore()
    const existing = requireFile(id)
    store.files.splice(store.files.indexOf(existing), 1)
  },
}
