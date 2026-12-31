import { ApiError } from '@/lib/api/errors'
import { getSessionToken } from '@/lib/auth/session'
import { decodeSessionToken, issueSessionToken } from '@/lib/auth/token'
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@/lib/constants/settings'
import {
  addMockUser,
  findMockUserByEmail,
  findMockUserById,
  getMockUsers,
  toUserSummary,
  updateMockUser,
  type MockUserRecord,
} from '@/mocks/fixtures/users'
import { nextMockId } from '@/mocks/ids'
import { runMockScenario } from '@/mocks/scenarios'

import type { AuthService } from './contract'

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

function validationError(fieldErrors: Record<string, string>): ApiError {
  return new ApiError(422, {
    code: 'VALIDATION_ERROR',
    message: 'Data akun tidak valid.',
    fieldErrors,
  })
}

export const mockAuthService: AuthService = {
  async login(input) {
    await runMockScenario('auth')

    const user = findMockUserByEmail(input.email)
    if (!user || user.password !== input.password) {
      throw new ApiError(401, {
        code: 'INVALID_CREDENTIALS',
        message: 'Email atau kata sandi tidak sesuai.',
      })
    }

    const { token, expiresAt } = issueSessionToken(user.id)
    return { user: toUserSummary(user), token, expiresAt }
  },

  async register(input) {
    await runMockScenario('auth')

    const name = typeof input.name === 'string' ? input.name.trim() : ''
    const email = normalizeEmail(typeof input.email === 'string' ? input.email : '')
    const password = typeof input.password === 'string' ? input.password : ''

    const fieldErrors: Record<string, string> = {}
    if (!name) fieldErrors.name = 'Nama lengkap wajib diisi.'
    if (!email) fieldErrors.email = 'Email wajib diisi.'
    if (password.length < PASSWORD_MIN_LENGTH) {
      fieldErrors.password = `Kata sandi minimal ${PASSWORD_MIN_LENGTH} karakter.`
    } else if (password.length > PASSWORD_MAX_LENGTH) {
      fieldErrors.password = `Kata sandi maksimal ${PASSWORD_MAX_LENGTH} karakter.`
    }
    if (Object.keys(fieldErrors).length > 0) throw validationError(fieldErrors)

    if (findMockUserByEmail(email)) {
      throw new ApiError(409, {
        code: 'EMAIL_TAKEN',
        message: 'Email sudah terdaftar.',
        fieldErrors: { email: 'Email ini sudah terdaftar. Gunakan email lain atau masuk.' },
      })
    }

    const user: MockUserRecord = {
      id: nextMockId('u', getMockUsers()),
      name,
      email,
      password,
      role: 'member',
      roleLabel: 'Anggota',
      jobTitle: 'Anggota baru',
      bio: null,
      joinedAt: new Date().toISOString(),
    }
    addMockUser(user)

    const { token, expiresAt } = issueSessionToken(user.id)
    return { user: toUserSummary(user), token, expiresAt }
  },

  async logout() {
    await runMockScenario('auth')
  },

  async me() {
    await runMockScenario('auth')

    const payload = decodeSessionToken(await getSessionToken())
    const user = findMockUserById(payload?.sub)
    if (!payload || !user) {
      throw new ApiError(401, { code: 'UNAUTHORIZED', message: 'Sesi tidak valid atau sudah berakhir.' })
    }

    return toUserSummary(user)
  },

  async changePassword(input) {
    await runMockScenario('auth')

    const payload = decodeSessionToken(await getSessionToken())
    const user = findMockUserById(payload?.sub)
    if (!payload || !user) {
      throw new ApiError(401, { code: 'UNAUTHORIZED', message: 'Sesi tidak valid atau sudah berakhir.' })
    }

    const currentPassword = typeof input.currentPassword === 'string' ? input.currentPassword : ''
    const newPassword = typeof input.newPassword === 'string' ? input.newPassword : ''
    const fieldErrors: Record<string, string> = {}

    if (user.password !== currentPassword) {
      fieldErrors.currentPassword = 'Kata sandi saat ini tidak sesuai.'
    }
    if (newPassword.length < PASSWORD_MIN_LENGTH) {
      fieldErrors.newPassword = `Kata sandi baru minimal ${PASSWORD_MIN_LENGTH} karakter.`
    } else if (newPassword.length > PASSWORD_MAX_LENGTH) {
      fieldErrors.newPassword = `Kata sandi baru maksimal ${PASSWORD_MAX_LENGTH} karakter.`
    } else if (newPassword === currentPassword) {
      fieldErrors.newPassword = 'Kata sandi baru harus berbeda dari kata sandi saat ini.'
    }
    if (Object.keys(fieldErrors).length > 0) throw validationError(fieldErrors)

    updateMockUser(user.id, { password: newPassword })
  },
}
