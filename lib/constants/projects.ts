import type { ProjectStatus } from '@/types'

export const PROJECT_STATUSES: readonly ProjectStatus[] = [
  'active',
  'on_hold',
  'completed',
  'archived',
]

export const PROJECT_STATUS_LABEL: Record<ProjectStatus, string> = {
  active: 'Aktif',
  on_hold: 'Ditunda',
  completed: 'Selesai',
  archived: 'Diarsipkan',
}

export const PROJECT_STATUS_BADGE_VARIANT: Record<
  ProjectStatus,
  'primary' | 'warning' | 'success' | 'neutral'
> = {
  active: 'primary',
  on_hold: 'warning',
  completed: 'success',
  archived: 'neutral',
}

export function isProjectStatus(value: unknown): value is ProjectStatus {
  return typeof value === 'string' && (PROJECT_STATUSES as readonly string[]).includes(value)
}
