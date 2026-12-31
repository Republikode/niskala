import { ApiError } from '@/lib/api/errors'
import { requireSessionUserId } from '@/lib/auth/guard'
import {
  PROFILE_BIO_MAX,
  PROFILE_JOB_TITLE_MAX,
  PROFILE_JOB_TITLE_MIN,
  PROFILE_NAME_MAX,
  PROFILE_NAME_MIN,
  isUserRole,
} from '@/lib/constants/team'
import {
  findMockUserById,
  getMockUsers,
  toUserProfile,
  toUserSummary,
  updateMockUser,
  type MockUserRecord,
} from '@/mocks/fixtures/users'
import { runMockScenario } from '@/mocks/scenarios'
import type { Paginated, UserProfile, UserSummary } from '@/types'

import type { UserService } from './contract'

const DEFAULT_LIMIT = 50
const MAX_LIMIT = 100

function parseOffset(cursor: string | undefined): number {
  const parsed = Number.parseInt(cursor ?? '0', 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0
}

function requireUserRecord(id: string): MockUserRecord {
  const user = findMockUserById(id)
  if (!user) {
    throw new ApiError(404, { code: 'NOT_FOUND', message: 'Anggota tidak ditemukan.' })
  }
  return user
}

export const mockUserService: UserService = {
  async list(params): Promise<Paginated<UserSummary>> {
    const scenario = await runMockScenario('users')
    if (scenario === 'empty') return { data: [], meta: { nextCursor: null, total: 0 } }

    await requireSessionUserId()

    const limit = Math.min(Math.max(Math.trunc(params?.limit ?? DEFAULT_LIMIT), 1), MAX_LIMIT)
    const start = parseOffset(params?.cursor)
    const search = params?.search?.trim().toLowerCase()
    const role = isUserRole(params?.role) ? params.role : undefined

    const filtered = getMockUsers()
      .filter((user) => !role || user.role === role)
      .filter(
        (user) =>
          !search ||
          user.name.toLowerCase().includes(search) ||
          user.email.toLowerCase().includes(search) ||
          user.jobTitle.toLowerCase().includes(search) ||
          user.roleLabel.toLowerCase().includes(search),
      )
      .map(toUserSummary)
      .sort((a, b) => a.name.localeCompare(b.name, 'id'))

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

  async getById(id: string): Promise<UserProfile> {
    await runMockScenario('users')
    await requireSessionUserId()

    const user = findMockUserById(id)
    if (!user) {
      throw new ApiError(404, { code: 'NOT_FOUND', message: 'Anggota tidak ditemukan.' })
    }
    return toUserProfile(user)
  },

  async getMe(): Promise<UserProfile> {
    await runMockScenario('users')
    const userId = await requireSessionUserId()
    return toUserProfile(requireUserRecord(userId))
  },

  async updateMe(input): Promise<UserProfile> {
    await runMockScenario('users')
    const userId = await requireSessionUserId()
    const existing = requireUserRecord(userId)

    const name = typeof input.name === 'string' ? input.name.trim() : ''
    const jobTitle = typeof input.jobTitle === 'string' ? input.jobTitle.trim() : ''
    const bio = typeof input.bio === 'string' ? input.bio.trim() : ''

    const fieldErrors: Record<string, string> = {}
    if (!name) fieldErrors.name = 'Nama lengkap wajib diisi.'
    else if (name.length < PROFILE_NAME_MIN) {
      fieldErrors.name = `Nama lengkap minimal ${PROFILE_NAME_MIN} karakter.`
    } else if (name.length > PROFILE_NAME_MAX) {
      fieldErrors.name = `Nama lengkap maksimal ${PROFILE_NAME_MAX} karakter.`
    }

    if (!jobTitle) fieldErrors.jobTitle = 'Jabatan wajib diisi.'
    else if (jobTitle.length < PROFILE_JOB_TITLE_MIN) {
      fieldErrors.jobTitle = `Jabatan minimal ${PROFILE_JOB_TITLE_MIN} karakter.`
    } else if (jobTitle.length > PROFILE_JOB_TITLE_MAX) {
      fieldErrors.jobTitle = `Jabatan maksimal ${PROFILE_JOB_TITLE_MAX} karakter.`
    }

    if (bio.length > PROFILE_BIO_MAX) {
      fieldErrors.bio = `Bio maksimal ${PROFILE_BIO_MAX} karakter.`
    }

    if (Object.keys(fieldErrors).length > 0) {
      throw new ApiError(422, {
        code: 'VALIDATION_ERROR',
        message: 'Data profil tidak valid.',
        fieldErrors,
      })
    }

    // Email, role, and password are not editable here; only these fields are applied.
    const updated = updateMockUser(existing.id, { name, jobTitle, bio: bio || null })
    if (!updated) {
      throw new ApiError(404, { code: 'NOT_FOUND', message: 'Anggota tidak ditemukan.' })
    }
    return toUserProfile(updated)
  },
}
