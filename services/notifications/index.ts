import { isHttp } from '@/lib/api/config'

import type { NotificationService } from './contract'
import { httpNotificationService } from './http'
import { mockNotificationService } from './mock'

export type * from './contract'

export const notificationService: NotificationService = isHttp('notifications')
  ? httpNotificationService
  : mockNotificationService
