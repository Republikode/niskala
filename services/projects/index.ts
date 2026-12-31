import { isHttp } from '@/lib/api/config'

import type { ProjectService } from './contract'
import { httpProjectService } from './http'
import { mockProjectService } from './mock'

export type * from './contract'

export const projectService: ProjectService = isHttp('projects')
  ? httpProjectService
  : mockProjectService
