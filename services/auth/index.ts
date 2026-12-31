import { isHttp } from '@/lib/api/config'

import type { AuthService } from './contract'
import { httpAuthService } from './http'
import { mockAuthService } from './mock'

export type {
  AuthService,
  ChangePasswordInput,
  LoginInput,
  LoginResult,
  RegisterInput,
} from './contract'

export const authService: AuthService = isHttp('auth') ? httpAuthService : mockAuthService
