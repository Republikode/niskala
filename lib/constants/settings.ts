import type { NotificationPreferences } from '@/types'

export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 72

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  taskUpdates: true,
  chatMentions: true,
  projectUpdates: true,
  fileUpdates: false,
  weeklyDigest: true,
}

export type NotificationPreferenceKey = keyof NotificationPreferences

export const NOTIFICATION_PREFERENCE_OPTIONS: {
  key: NotificationPreferenceKey
  label: string
  description: string
}[] = [
  {
    key: 'taskUpdates',
    label: 'Pembaruan tugas',
    description: 'Tugas baru, perubahan status, dan tenggat yang mendekat.',
  },
  {
    key: 'chatMentions',
    label: 'Sebutan di chat',
    description: 'Pesan pribadi dan sebutan di percakapan grup.',
  },
  {
    key: 'projectUpdates',
    label: 'Aktivitas proyek',
    description: 'Perubahan anggota, status, dan arsip proyek yang kamu ikuti.',
  },
  {
    key: 'fileUpdates',
    label: 'Berkas baru di pustaka',
    description: 'Saat anggota tim mengunggah atau menghapus berkas.',
  },
  {
    key: 'weeklyDigest',
    label: 'Ringkasan mingguan',
    description: 'Rekap tugas dan proyek setiap awal pekan.',
  },
]
