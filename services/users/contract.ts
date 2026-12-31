import type { ListParams, Paginated, UserProfile, UserRole, UserSummary } from '@/types'

export type ListUsersParams = ListParams & {
  role?: UserRole
}

export type UpdateProfileInput = {
  name: string
  jobTitle: string
  bio?: string | null
}

// Endpoints: GET /users, GET /users/{id}, GET /users/me, PATCH /users/me
export interface UserService {
  list(params?: ListUsersParams): Promise<Paginated<UserSummary>>
  getById(id: string): Promise<UserProfile>
  getMe(): Promise<UserProfile>
  updateMe(input: UpdateProfileInput): Promise<UserProfile>
}
