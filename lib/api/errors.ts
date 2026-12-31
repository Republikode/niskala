import type { ApiErrorResponse } from '@/types'

// Shared error shape thrown by both the mock and HTTP adapters.
// status 0 means the request failed without a response (network failure).
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly fieldErrors?: Record<string, string>

  constructor(status: number, body: ApiErrorResponse) {
    super(body.message)
    this.name = 'ApiError'
    this.status = status
    this.code = body.code
    this.fieldErrors = body.fieldErrors
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError
}

// Errors thrown in Server Components reach a client error.tsx as a plain Error:
// class instances and custom fields are dropped during serialization. The status
// is carried in an explicit digest so the boundary can pick the right copy
// without echoing any server message.
const ROUTE_ERROR_DIGEST_PREFIX = 'NISKALA_API_'

export function toRouteError(error: unknown): unknown {
  if (!isApiError(error)) return error
  const wrapped: Error & { digest?: string } = new Error('Permintaan data gagal.')
  wrapped.digest = `${ROUTE_ERROR_DIGEST_PREFIX}${error.status}`
  return wrapped
}

export function getRouteErrorStatus(error: unknown): number | null {
  if (isApiError(error)) return error.status
  if (error && typeof error === 'object' && 'digest' in error) {
    const digest = (error as { digest?: unknown }).digest
    if (typeof digest === 'string' && digest.startsWith(ROUTE_ERROR_DIGEST_PREFIX)) {
      const parsed = Number.parseInt(digest.slice(ROUTE_ERROR_DIGEST_PREFIX.length), 10)
      if (Number.isFinite(parsed)) return parsed
    }
  }
  return null
}

// Maps any thrown value to safe, user-facing Indonesian copy.
// Server messages are never echoed back verbatim so internal details cannot leak.
export function toUserMessage(error: unknown, fallback = 'Terjadi kesalahan. Coba lagi.'): string {
  const status = getRouteErrorStatus(error)
  if (status === null) return fallback

  switch (status) {
    case 0:
      return 'Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.'
    case 401:
      return 'Sesi kamu sudah berakhir. Silakan masuk kembali.'
    case 403:
      return 'Kamu tidak memiliki akses ke data ini.'
    case 404:
      return 'Data yang kamu cari tidak ditemukan.'
    case 422:
      return isApiError(error) && error.fieldErrors
        ? 'Periksa kembali isian kamu.'
        : 'Data yang dikirim tidak valid.'
    default:
      return status >= 500 ? 'Terjadi kesalahan pada server. Coba lagi beberapa saat lagi.' : fallback
  }
}
