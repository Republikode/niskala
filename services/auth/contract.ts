import type { UserSummary } from '@/types'

export type LoginInput = {
  email: string
  password: string
}

export type RegisterInput = {
  name: string
  email: string
  password: string
}

export type ChangePasswordInput = {
  currentPassword: string
  newPassword: string
}

export type LoginResult = {
  user: UserSummary
  token: string
  expiresAt: string
}

// Endpoints: POST /auth/login, POST /auth/register, POST /auth/logout, GET /auth/me,
// POST /auth/change-password
export interface AuthService {
  login(input: LoginInput): Promise<LoginResult>
  register(input: RegisterInput): Promise<LoginResult>
  logout(): Promise<void>
  me(): Promise<UserSummary>
  changePassword(input: ChangePasswordInput): Promise<void>
}
