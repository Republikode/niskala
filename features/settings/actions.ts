'use server'

import { revalidatePath } from 'next/cache'

import { toActionFailure, type ActionFailure } from '@/features/shared/action-error'
import { getApiMode, isHttp } from '@/lib/api/config'
import { authService } from '@/services/auth'
import { settingsService } from '@/services/settings'
import type { UserSettings } from '@/types'

import {
  normalizeNotificationPreferences,
  normalizePasswordForm,
  validatePasswordForm,
  type PasswordField,
} from './validation'

export type UpdatePreferencesActionState =
  | { ok: true; settings: UserSettings }
  | ActionFailure

export type ChangePasswordActionState = { ok: true } | ActionFailure<PasswordField>

export async function updateNotificationPreferencesAction(
  input: unknown,
): Promise<UpdatePreferencesActionState> {
  const preferences = normalizeNotificationPreferences(input)

  try {
    const settings = await settingsService.updateNotificationPreferences(preferences)
    revalidatePath('/settings')
    return { ok: true, settings }
  } catch (error) {
    return toActionFailure(
      error,
      'Preferensi notifikasi belum bisa disimpan. Coba lagi beberapa saat lagi.',
    )
  }
}

export async function changePasswordAction(input: unknown): Promise<ChangePasswordActionState> {
  const values = normalizePasswordForm(input)
  const fieldErrors = validatePasswordForm(values)
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, message: 'Periksa kembali isian kamu.', fieldErrors }
  }

  // The HTTP auth adapter is still a stub, so password changes only run against
  // the mock backend until the endpoint is integrated.
  if (isHttp('auth')) {
    return {
      ok: false,
      message: `Perubahan kata sandi belum tersedia di mode ${getApiMode()}.`,
    }
  }

  try {
    await authService.changePassword({
      currentPassword: values.currentPassword,
      newPassword: values.newPassword,
    })
    return { ok: true }
  } catch (error) {
    return toActionFailure<PasswordField>(
      error,
      'Kata sandi belum bisa diperbarui. Coba lagi beberapa saat lagi.',
    )
  }
}
