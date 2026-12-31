import { isHttp } from '@/lib/api/config'

import type { UserService } from './contract'
import { httpUserService } from './http'
import { mockUserService } from './mock'

export type { ListUsersParams, UpdateProfileInput, UserService } from './contract'

export const userService: UserService = isHttp('users') ? httpUserService : mockUserService
