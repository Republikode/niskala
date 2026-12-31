import { isHttp } from '@/lib/api/config'

import type { TaskService } from './contract'
import { httpTaskService } from './http'
import { mockTaskService } from './mock'

export type * from './contract'

export const taskService: TaskService = isHttp('tasks') ? httpTaskService : mockTaskService
