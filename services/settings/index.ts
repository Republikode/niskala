import { isHttp } from '@/lib/api/config'

import type { SettingsService } from './contract'
import { httpSettingsService } from './http'
import { mockSettingsService } from './mock'

export type { SettingsService } from './contract'

export const settingsService: SettingsService = isHttp('settings')
  ? httpSettingsService
  : mockSettingsService
