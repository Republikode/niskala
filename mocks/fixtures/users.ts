import type { UserProfile, UserRole, UserSummary } from '@/types'

export type MockRole = UserRole

export type MockUserRecord = {
  id: string
  name: string
  email: string
  password: string
  role: MockRole
  roleLabel: string
  jobTitle: string
  bio: string | null
  joinedAt: string
}

// Fictional people with fictional passwords — mock mode only.
export const MOCK_USERS: MockUserRecord[] = [
  {
    id: 'u_rahul',
    name: 'Rahul Aminu',
    email: 'demo@niskala.test',
    password: 'password123',
    role: 'admin',
    roleLabel: 'Admin',
    jobTitle: 'Product Lead',
    bio: 'Menyusun arah produk dan menjaga alur kerja tim tetap sederhana.',
    joinedAt: '2023-02-14T02:00:00.000Z',
  },
  {
    id: 'u_sari',
    name: 'Sari Wulandari',
    email: 'sari@niskala.test',
    password: 'password123',
    role: 'manager',
    roleLabel: 'Manajer Proyek',
    jobTitle: 'Project Manager',
    bio: 'Mengoordinasikan jadwal, prioritas, dan komunikasi lintas tim.',
    joinedAt: '2023-04-03T02:00:00.000Z',
  },
  {
    id: 'u_bima',
    name: 'Bima Pratama',
    email: 'bima@niskala.test',
    password: 'password123',
    role: 'member',
    roleLabel: 'Anggota',
    jobTitle: 'Backend Engineer',
    bio: 'Membangun layanan backend dan menjaga kualitas data tetap rapi.',
    joinedAt: '2023-08-21T02:00:00.000Z',
  },
  {
    id: 'u_dewi',
    name: 'Dewi Lestari',
    email: 'dewi@niskala.test',
    password: 'password123',
    role: 'member',
    roleLabel: 'Anggota',
    jobTitle: 'Product Designer',
    bio: 'Merancang antarmuka yang tenang dan mudah dipahami pengguna.',
    joinedAt: '2023-09-11T02:00:00.000Z',
  },
  {
    id: 'u_yusuf',
    name: 'Yusuf Hidayat',
    email: 'yusuf@niskala.test',
    password: 'password123',
    role: 'member',
    roleLabel: 'Anggota',
    jobTitle: 'QA Engineer',
    bio: 'Menguji alur utama dan memastikan setiap rilis siap dipakai.',
    joinedAt: '2024-01-08T02:00:00.000Z',
  },
  {
    id: 'u_nadia',
    name: 'Nadia Kusuma',
    email: 'nadia@niskala.test',
    password: 'password123',
    role: 'manager',
    roleLabel: 'Manajer Proyek',
    jobTitle: 'Program Manager',
    bio: 'Menjaga program lintas proyek tetap selaras dengan tujuan tim.',
    joinedAt: '2024-03-18T02:00:00.000Z',
  },
]

export const DEMO_ACCOUNT = {
  email: 'demo@niskala.test',
  password: 'password123',
} as const

// The registry lives on globalThis so server actions, route rendering, and hot
// reloads share one copy. Passwords stay in memory on the server only.
const globalForMockUsers = globalThis as typeof globalThis & {
  __niskalaMockUsers?: MockUserRecord[]
}

export function createMockUsers(): MockUserRecord[] {
  return MOCK_USERS.map((user) => ({ ...user }))
}

export function getMockUsers(): MockUserRecord[] {
  if (!globalForMockUsers.__niskalaMockUsers) {
    globalForMockUsers.__niskalaMockUsers = createMockUsers()
  }
  return globalForMockUsers.__niskalaMockUsers
}

export function resetMockUsers(): void {
  globalForMockUsers.__niskalaMockUsers = createMockUsers()
}

export function findMockUserById(id: string | null | undefined): MockUserRecord | undefined {
  if (!id) return undefined
  return getMockUsers().find((user) => user.id === id)
}

export function findMockUserByEmail(email: string): MockUserRecord | undefined {
  const normalized = email.trim().toLowerCase()
  if (!normalized) return undefined
  return getMockUsers().find((user) => user.email.toLowerCase() === normalized)
}

export function addMockUser(user: MockUserRecord): MockUserRecord {
  getMockUsers().push(user)
  return user
}

export function updateMockUser(
  id: string,
  patch: Partial<Omit<MockUserRecord, 'id'>>,
): MockUserRecord | undefined {
  const users = getMockUsers()
  const index = users.findIndex((user) => user.id === id)
  if (index === -1) return undefined

  const updated = { ...users[index], ...patch }
  users[index] = updated
  return updated
}

// DTO projection: never exposes the mock password outside the mock layer.
export function toUserSummary(user: MockUserRecord): UserSummary {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: null,
    role: user.roleLabel,
    jobTitle: user.jobTitle,
  }
}

export function toUserProfile(user: MockUserRecord): UserProfile {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: null,
    role: user.roleLabel,
    jobTitle: user.jobTitle,
    bio: user.bio,
    joinedAt: user.joinedAt,
  }
}
