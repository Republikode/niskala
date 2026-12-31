'use server'

import { redirect } from 'next/navigation'

import { getApiMode, isHttp } from '@/lib/api/config'
import { isApiError } from '@/lib/api/errors'
import { sanitizeNextPath } from '@/lib/auth/redirect'
import { createSession, destroySession } from '@/lib/auth/session'
import { PROFILE_NAME_MAX, PROFILE_NAME_MIN } from '@/lib/constants/team'
import { getPasswordError } from '@/lib/validation/password'
import { authService } from '@/services/auth'

export type LoginActionInput = {
  email: string
  password: string
  next?: string
}

export type LoginActionState =
  | { ok: true }
  | { ok: false; message?: string; fieldErrors?: Record<string, string> }

export type RegisterActionInput = {
  name: string
  email: string
  password: string
  confirmPassword: string
}

export type RegisterActionState =
  | { ok: true }
  | { ok: false; message?: string; fieldErrors?: Record<string, string> }

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validateLoginInput(input: LoginActionInput) {
  const fieldErrors: Record<string, string> = {}
  const email = input.email.trim()

  if (!email) fieldErrors.email = 'Email wajib diisi.'
  else if (!EMAIL_PATTERN.test(email)) fieldErrors.email = 'Format email tidak valid.'

  if (!input.password) fieldErrors.password = 'Kata sandi wajib diisi.'

  return { fieldErrors, email }
}

function validateRegisterInput(input: RegisterActionInput) {
  const fieldErrors: Record<string, string> = {}
  const name = input.name.trim()
  const email = input.email.trim()

  if (!name) fieldErrors.name = 'Nama lengkap wajib diisi.'
  else if (name.length < PROFILE_NAME_MIN) {
    fieldErrors.name = `Nama lengkap minimal ${PROFILE_NAME_MIN} karakter.`
  } else if (name.length > PROFILE_NAME_MAX) {
    fieldErrors.name = `Nama lengkap maksimal ${PROFILE_NAME_MAX} karakter.`
  }

  if (!email) fieldErrors.email = 'Email wajib diisi.'
  else if (!EMAIL_PATTERN.test(email)) fieldErrors.email = 'Format email tidak valid.'

  const passwordError = getPasswordError(input.password)
  if (passwordError) fieldErrors.password = passwordError

  if (!input.confirmPassword) fieldErrors.confirmPassword = 'Konfirmasi kata sandi wajib diisi.'
  else if (input.confirmPassword !== input.password) {
    fieldErrors.confirmPassword = 'Konfirmasi kata sandi tidak cocok.'
  }

  return { fieldErrors, name, email }
}

export async function loginAction(input: LoginActionInput): Promise<LoginActionState> {
  const { fieldErrors, email } = validateLoginInput(input)
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, message: 'Periksa kembali isian kamu.', fieldErrors }
  }

  let token: string
  let expiresAt: string

  try {
    const result = await authService.login({ email, password: input.password })
    token = result.token
    expiresAt = result.expiresAt
  } catch (error) {
    if (isApiError(error)) {
      // Always answer failed sign-ins with the same generic copy so the form
      // cannot be used to probe which emails exist.
      if (error.status === 401) {
        return { ok: false, message: 'Email atau kata sandi tidak sesuai.' }
      }
      if (error.status === 422) {
        return {
          ok: false,
          message: 'Periksa kembali isian kamu.',
          fieldErrors: error.fieldErrors,
        }
      }
      if (error.status === 0) {
        return {
          ok: false,
          message: 'Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.',
        }
      }
    }

    console.error('[niskala] login request failed', error)
    return {
      ok: false,
      message: 'Terjadi kesalahan saat masuk. Coba lagi beberapa saat lagi.',
    }
  }

  await createSession(token, expiresAt)
  redirect(sanitizeNextPath(input.next))
}

export async function registerAction(input: RegisterActionInput): Promise<RegisterActionState> {
  const { fieldErrors, name, email } = validateRegisterInput(input)
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, message: 'Periksa kembali isian kamu.', fieldErrors }
  }

  // The HTTP auth adapter is still a stub, so self-service sign-up only runs
  // against the mock backend until the endpoint is integrated.
  if (isHttp('auth')) {
    return {
      ok: false,
      message: `Pendaftaran mandiri belum tersedia di mode ${getApiMode()}. Hubungi admin workspace untuk mendapatkan akun.`,
    }
  }

  let token: string
  let expiresAt: string

  try {
    const result = await authService.register({ name, email, password: input.password })
    token = result.token
    expiresAt = result.expiresAt
  } catch (error) {
    if (isApiError(error)) {
      if (error.status === 409) {
        const message = 'Email ini sudah terdaftar. Gunakan email lain atau masuk.'
        return { ok: false, message, fieldErrors: { email: message } }
      }
      if (error.status === 422) {
        return {
          ok: false,
          message: 'Periksa kembali isian kamu.',
          fieldErrors: error.fieldErrors,
        }
      }
      if (error.status === 0) {
        return {
          ok: false,
          message: 'Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.',
        }
      }
    }

    console.error('[niskala] register request failed', error)
    return {
      ok: false,
      message: 'Terjadi kesalahan saat mendaftar. Coba lagi beberapa saat lagi.',
    }
  }

  await createSession(token, expiresAt)
  redirect('/dashboard')
}

export async function logoutAction(): Promise<void> {
  try {
    await authService.logout()
  } catch (error) {
    // The local session is cleared regardless so the user is never trapped.
    console.error('[niskala] logout request failed', error)
  }

  await destroySession()
  redirect('/login')
}
