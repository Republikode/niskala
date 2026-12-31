import type { NotificationPreferences, UserSettings } from '@/types'

// Endpoints: GET /settings, PATCH /settings
export interface SettingsService {
  get(): Promise<UserSettings>
  updateNotificationPreferences(input: NotificationPreferences): Promise<UserSettings>
}
