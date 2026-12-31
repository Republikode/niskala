import type { UserRole } from '@/types'

export const USER_ROLES: readonly UserRole[] = ['admin', 'manager', 'member']

export const USER_ROLE_LABEL: Record<UserRole, string> = {
  admin: 'Admin',
  manager: 'Manajer Proyek',
  member: 'Anggota',
}

export const PROFILE_NAME_MIN = 2
export const PROFILE_NAME_MAX = 80
export const PROFILE_JOB_TITLE_MIN = 2
export const PROFILE_JOB_TITLE_MAX = 60
export const PROFILE_BIO_MAX = 280

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === 'string' && (USER_ROLES as readonly string[]).includes(value)
}
