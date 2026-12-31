import type { NotificationType } from '@/types'

export const NOTIFICATION_TYPES: readonly NotificationType[] = [
  'task',
  'chat',
  'project',
  'file',
  'system',
]

export const NOTIFICATION_TYPE_LABEL: Record<NotificationType, string> = {
  task: 'Tugas',
  chat: 'Pesan',
  project: 'Proyek',
  file: 'Berkas',
  system: 'Sistem',
}

export function isNotificationType(value: unknown): value is NotificationType {
  return (
    typeof value === 'string' && (NOTIFICATION_TYPES as readonly string[]).includes(value)
  )
}

export function formatUnreadBadge(count: number): string {
  const safe = Math.max(0, Math.trunc(count))
  return safe > 99 ? '99+' : String(safe)
}
