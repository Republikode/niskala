import { DEFAULT_NOTIFICATION_PREFERENCES } from '@/lib/constants/settings'
import { getPasswordError } from '@/lib/validation/password'
import type { NotificationPreferences } from '@/types'

export type PasswordFormValues = {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

export type PasswordField = 'currentPassword' | 'newPassword' | 'confirmPassword'

export type PasswordFieldErrors = Partial<Record<PasswordField, string>>

export function validatePasswordForm(values: PasswordFormValues): PasswordFieldErrors {
  const fieldErrors: PasswordFieldErrors = {}

  if (!values.currentPassword) {
    fieldErrors.currentPassword = 'Kata sandi saat ini wajib diisi.'
  }

  const newPasswordError = getPasswordError(values.newPassword, 'Kata sandi baru')
  if (newPasswordError) {
    fieldErrors.newPassword = newPasswordError
  } else if (values.newPassword === values.currentPassword) {
    fieldErrors.newPassword = 'Kata sandi baru harus berbeda dari kata sandi saat ini.'
  }

  if (!values.confirmPassword) {
    fieldErrors.confirmPassword = 'Konfirmasi kata sandi baru wajib diisi.'
  } else if (values.confirmPassword !== values.newPassword) {
    fieldErrors.confirmPassword = 'Konfirmasi kata sandi tidak cocok.'
  }

  return fieldErrors
}

// Only the known notification flags are accepted; anything else falls back to
// the default so an unexpected payload cannot inject extra keys.
export function normalizeNotificationPreferences(input: unknown): NotificationPreferences {
  const record =
    typeof input === 'object' && input !== null ? (input as Record<string, unknown>) : {}
  const defaults = DEFAULT_NOTIFICATION_PREFERENCES

  return {
    taskUpdates:
      typeof record.taskUpdates === 'boolean' ? record.taskUpdates : defaults.taskUpdates,
    chatMentions:
      typeof record.chatMentions === 'boolean' ? record.chatMentions : defaults.chatMentions,
    projectUpdates:
      typeof record.projectUpdates === 'boolean' ? record.projectUpdates : defaults.projectUpdates,
    fileUpdates:
      typeof record.fileUpdates === 'boolean' ? record.fileUpdates : defaults.fileUpdates,
    weeklyDigest:
      typeof record.weeklyDigest === 'boolean' ? record.weeklyDigest : defaults.weeklyDigest,
  }
}

export function normalizePasswordForm(input: unknown): PasswordFormValues {
  const record =
    typeof input === 'object' && input !== null ? (input as Record<string, unknown>) : {}

  return {
    currentPassword:
      typeof record.currentPassword === 'string' ? record.currentPassword.slice(0, 200) : '',
    newPassword: typeof record.newPassword === 'string' ? record.newPassword.slice(0, 200) : '',
    confirmPassword:
      typeof record.confirmPassword === 'string' ? record.confirmPassword.slice(0, 200) : '',
  }
}
