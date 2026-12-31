import type { FileKind } from '@/types'

export const FILE_KINDS: readonly FileKind[] = [
  'document',
  'spreadsheet',
  'presentation',
  'pdf',
  'image',
  'archive',
  'other',
]

export const FILE_KIND_LABEL: Record<FileKind, string> = {
  document: 'Dokumen',
  spreadsheet: 'Spreadsheet',
  presentation: 'Presentasi',
  pdf: 'PDF',
  image: 'Gambar',
  archive: 'Arsip',
  other: 'Lainnya',
}

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024
export const MAX_FILE_NAME_LENGTH = 180
const MAX_MIME_LENGTH = 120

export const ALLOWED_UPLOAD_EXTENSIONS = [
  'pdf',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'ppt',
  'pptx',
  'png',
  'jpg',
  'jpeg',
  'webp',
  'gif',
  'txt',
  'md',
  'csv',
  'zip',
] as const

export const ALLOWED_UPLOAD_ACCEPT = ALLOWED_UPLOAD_EXTENSIONS.map(
  (extension) => `.${extension}`,
).join(',')

const EXTENSION_MIME: Record<string, string> = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  txt: 'text/plain',
  md: 'text/markdown',
  csv: 'text/csv',
  zip: 'application/zip',
}

const SPREADSHEET_EXTENSIONS = new Set(['xls', 'xlsx', 'csv', 'ods'])
const PRESENTATION_EXTENSIONS = new Set(['ppt', 'pptx', 'odp'])
const DOCUMENT_EXTENSIONS = new Set(['doc', 'docx', 'txt', 'md', 'markdown', 'rtf', 'odt'])
const IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'avif'])
const ARCHIVE_EXTENSIONS = new Set(['zip', 'rar', '7z', 'tar', 'gz'])

const sizeFormatter = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 })
const SIZE_UNITS = ['B', 'KB', 'MB', 'GB'] as const

export function isFileKind(value: unknown): value is FileKind {
  return typeof value === 'string' && (FILE_KINDS as readonly string[]).includes(value)
}

// Lowercase extension without the dot; empty when the name has none.
export function getFileExtension(name: string): string {
  const trimmed = name.trim().toLowerCase()
  const dot = trimmed.lastIndexOf('.')
  if (dot <= 0 || dot === trimmed.length - 1) return ''
  return trimmed.slice(dot + 1)
}

export function inferMimeType(name: string): string {
  return EXTENSION_MIME[getFileExtension(name)] ?? 'application/octet-stream'
}

export function isAllowedUploadExtension(name: string): boolean {
  return (ALLOWED_UPLOAD_EXTENSIONS as readonly string[]).includes(getFileExtension(name))
}

export function sanitizeMimeType(mimeType: unknown, name: string): string {
  if (typeof mimeType === 'string') {
    const trimmed = mimeType.trim().toLowerCase()
    const safe = /^[a-z0-9.+-]+\/[a-z0-9.+-]+$/.test(trimmed)
    if (safe && trimmed.length <= MAX_MIME_LENGTH) return trimmed
  }
  return inferMimeType(name)
}

export function getFileKind(mimeType: string, name = ''): FileKind {
  const extension = getFileExtension(name)
  const mime = mimeType.toLowerCase()

  if (extension === 'pdf' || mime === 'application/pdf') return 'pdf'
  if (SPREADSHEET_EXTENSIONS.has(extension) || mime.includes('spreadsheet') || mime === 'text/csv') {
    return 'spreadsheet'
  }
  if (PRESENTATION_EXTENSIONS.has(extension) || mime.includes('presentation')) {
    return 'presentation'
  }
  if (IMAGE_EXTENSIONS.has(extension) || mime.startsWith('image/')) return 'image'
  if (ARCHIVE_EXTENSIONS.has(extension) || mime.includes('zip') || mime.includes('compressed')) {
    return 'archive'
  }
  if (DOCUMENT_EXTENSIONS.has(extension) || mime.startsWith('text/') || mime.includes('word')) {
    return 'document'
  }
  return 'other'
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    SIZE_UNITS.length - 1,
  )
  const value = bytes / 1024 ** exponent
  return `${sizeFormatter.format(exponent === 0 ? Math.round(value) : value)} ${SIZE_UNITS[exponent]}`
}

// Shared by the client picker (UX) and the server action/service (validation).
// Returns the first problem found, or null when the candidate looks acceptable.
export function validateUploadCandidate(input: {
  name: string
  mimeType: string
  size: number
}): string | null {
  const name = typeof input.name === 'string' ? input.name.trim() : ''
  if (!name) return 'Nama berkas wajib diisi.'
  if (name.length > MAX_FILE_NAME_LENGTH) {
    return `Nama berkas maksimal ${MAX_FILE_NAME_LENGTH} karakter.`
  }
  if (!isAllowedUploadExtension(name)) {
    return 'Jenis berkas tidak didukung. Gunakan PDF, dokumen, spreadsheet, presentasi, gambar, teks, atau ZIP.'
  }
  if (!Number.isFinite(input.size) || input.size <= 0) {
    return 'Berkas kosong tidak bisa diunggah.'
  }
  if (input.size > MAX_UPLOAD_BYTES) {
    return `Ukuran berkas maksimal ${formatFileSize(MAX_UPLOAD_BYTES)}.`
  }
  return null
}
