import { isHttp } from '@/lib/api/config'

import type { DashboardService } from './contract'
import { httpDashboardService } from './http'
import { mockDashboardService } from './mock'

export type { DashboardService } from './contract'

export const dashboardService: DashboardService = isHttp('dashboard')
  ? httpDashboardService
  : mockDashboardService
