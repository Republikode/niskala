import { cookies } from 'next/headers'

import { requireSessionUserId } from '@/lib/auth/guard'
import { DEFAULT_NOTIFICATION_PREFERENCES } from '@/lib/constants/settings'
import { runMockScenario } from '@/mocks/scenarios'
import type { NotificationPreferences, UserSettings } from '@/types'

import type { SettingsService } from './contract'

// Mock preferences persist in an HttpOnly cookie so they survive a reload
// (PRD 7.4). Only non-secret UI preferences live here, keyed by user id.
const SETTINGS_COOKIE_NAME = 'niskala_mock_settings'
const SETTINGS_COOKIE_MAX_AGE = 60 * 60 * 24 * 365
const MAX_STORED_USERS = 20

type SettingsMap = Record<string, UserSettings>

function defaultSettings(): UserSettings {
  return { notificationPreferences: { ...DEFAULT_NOTIFICATION_PREFERENCES } }
}

function sanitizePreferences(input: unknown): NotificationPreferences {
  const source =
    typeof input === 'object' && input !== null ? (input as Partial<NotificationPreferences>) : {}
  const fallback = DEFAULT_NOTIFICATION_PREFERENCES

  return {
    taskUpdates:
      typeof source.taskUpdates === 'boolean' ? source.taskUpdates : fallback.taskUpdates,
    chatMentions:
      typeof source.chatMentions === 'boolean' ? source.chatMentions : fallback.chatMentions,
    projectUpdates:
      typeof source.projectUpdates === 'boolean' ? source.projectUpdates : fallback.projectUpdates,
    fileUpdates: typeof source.fileUpdates === 'boolean' ? source.fileUpdates : fallback.fileUpdates,
    weeklyDigest:
      typeof source.weeklyDigest === 'boolean' ? source.weeklyDigest : fallback.weeklyDigest,
  }
}

function parseSettingsMap(raw: string | undefined): SettingsMap {
  if (!raw) return {}

  try {
    const value: unknown = JSON.parse(decodeURIComponent(raw))
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return {}

    const map: SettingsMap = {}
    for (const [userId, entry] of Object.entries(value as Record<string, unknown>).slice(
      0,
      MAX_STORED_USERS,
    )) {
      if (typeof entry !== 'object' || entry === null) continue
      map[userId] = sanitizeSettings(entry)
    }
    return map
  } catch {
    return {}
  }
}

function sanitizeSettings(entry: unknown): UserSettings {
  const source = typeof entry === 'object' && entry !== null ? (entry as { notificationPreferences?: unknown }) : {}
  return { notificationPreferences: sanitizePreferences(source.notificationPreferences) }
}

export const mockSettingsService: SettingsService = {
  async get(): Promise<UserSettings> {
    const scenario = await runMockScenario('settings')
    if (scenario === 'empty') return { notificationPreferences: { ...DEFAULT_NOTIFICATION_PREFERENCES } }

    const userId = await requireSessionUserId()
    const store = await cookies()
    const map = parseSettingsMap(store.get(SETTINGS_COOKIE_NAME)?.value)
    return map[userId] ?? defaultSettings()
  },

  async updateNotificationPreferences(input: NotificationPreferences): Promise<UserSettings> {
    await runMockScenario('settings')

    const userId = await requireSessionUserId()
    const store = await cookies()
    const map = parseSettingsMap(store.get(SETTINGS_COOKIE_NAME)?.value)
    const settings: UserSettings = { notificationPreferences: sanitizePreferences(input) }
    const next: SettingsMap = { ...map, [userId]: settings }

    store.set(SETTINGS_COOKIE_NAME, encodeURIComponent(JSON.stringify(next)), {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: SETTINGS_COOKIE_MAX_AGE,
    })

    return settings
  },
}
