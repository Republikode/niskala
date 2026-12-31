import { sanitizeMimeType, validateUploadCandidate } from '@/lib/constants/library'

export type UploadField = 'file' | 'projectId'

export type UploadFieldErrors = Partial<Record<UploadField, string>>

export type UploadFormValues = {
  name: string
  mimeType: string
  size: number
  projectId: string
}

export function validateUploadForm(
  values: UploadFormValues,
  projectIds: readonly string[],
): UploadFieldErrors {
  const fieldErrors: UploadFieldErrors = {}

  const candidateError = validateUploadCandidate({
    name: values.name,
    mimeType: values.mimeType,
    size: values.size,
  })
  if (candidateError) fieldErrors.file = candidateError

  if (values.projectId && !projectIds.includes(values.projectId)) {
    fieldErrors.projectId = 'Proyek tidak ditemukan.'
  }

  return fieldErrors
}

export function toUploadInput(values: UploadFormValues) {
  return {
    name: values.name.trim(),
    mimeType: values.mimeType,
    size: Math.trunc(values.size),
    projectId: values.projectId || null,
  }
}

// Server actions receive untrusted payloads, so every field is coerced before
// validation; anything unexpected becomes an empty value and fails validation.
export function normalizeUploadForm(input: unknown): UploadFormValues {
  const record = typeof input === 'object' && input !== null ? (input as Record<string, unknown>) : {}
  const name = typeof record.name === 'string' ? record.name.slice(0, 500).trim() : ''
  const rawMime = typeof record.mimeType === 'string' ? record.mimeType.slice(0, 200) : ''
  const rawSize = record.size
  const size =
    typeof rawSize === 'number'
      ? rawSize
      : typeof rawSize === 'string' && rawSize.trim()
        ? Number(rawSize)
        : Number.NaN

  return {
    name,
    mimeType: sanitizeMimeType(rawMime, name),
    size,
    projectId: typeof record.projectId === 'string' ? record.projectId.slice(0, 100).trim() : '',
  }
}
