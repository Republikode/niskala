import { isApiError, toUserMessage } from '@/lib/api/errors'

export type ActionFailure<Field extends string = string> = {
  ok: false
  message?: string
  fieldErrors?: Partial<Record<Field, string>>
}

// Maps adapter errors to safe action results. Backend messages are never
// echoed verbatim; 422 field errors are forwarded so forms can highlight fields.
export function toActionFailure<Field extends string = string>(
  error: unknown,
  fallback: string,
): ActionFailure<Field> {
  if (isApiError(error)) {
    if (error.status === 422 && error.fieldErrors) {
      return {
        ok: false,
        message: toUserMessage(error),
        fieldErrors: error.fieldErrors as Partial<Record<Field, string>>,
      }
    }
    return { ok: false, message: toUserMessage(error, fallback) }
  }

  console.error('[niskala] action failed', error)
  return { ok: false, message: fallback }
}
