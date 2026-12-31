import type { ActivityType } from '@/types'

import { daysAgo, hoursAgo } from '../clock'

export type ActivityRecord = {
  id: string
  type: ActivityType
  actorId: string
  message: string
  context: string | null
  projectId: string | null
  createdAt: string
}

export function createMockActivities(): ActivityRecord[] {
  return [
    {
      id: 'a_001',
      type: 'task_moved',
      actorId: 'u_dewi',
      message: 'memindahkan tugas “Rapikan token warna dan tipografi” ke Done',
      context: 'Design System Niskala',
      projectId: 'p_design_system',
      createdAt: hoursAgo(1),
    },
    {
      id: 'a_002',
      type: 'comment',
      actorId: 'u_bima',
      message:
        'mengomentari “Tinjau kontrak API modul Dashboard”: bentuk responsnya sudah sesuai mock',
      context: 'Integrasi API Backend',
      projectId: 'p_integrasi_api',
      createdAt: hoursAgo(3),
    },
    {
      id: 'a_003',
      type: 'task_created',
      actorId: 'u_rahul',
      message: 'menambahkan tugas “Evaluasi aksesibilitas navigasi utama”',
      context: 'Niskala Web Revamp',
      projectId: 'p_niskala_web',
      createdAt: hoursAgo(6),
    },
    {
      id: 'a_004',
      type: 'task_assigned',
      actorId: 'u_sari',
      message: 'menugaskan “Perbaiki tata letak sidebar di layar tablet” kepada Rahul Aminu',
      context: 'Niskala Web Revamp',
      projectId: 'p_niskala_web',
      createdAt: hoursAgo(26),
    },
    {
      id: 'a_005',
      type: 'file_uploaded',
      actorId: 'u_yusuf',
      message: 'mengunggah “Laporan QA Sprint 12.pdf”',
      context: 'Niskala Web Revamp',
      projectId: 'p_niskala_web',
      createdAt: hoursAgo(29),
    },
    {
      id: 'a_006',
      type: 'project_updated',
      actorId: 'u_nadia',
      message: 'mengubah status proyek menjadi Ditunda',
      context: 'Onboarding Tim Baru',
      projectId: 'p_onboarding',
      createdAt: daysAgo(2),
    },
    {
      id: 'a_007',
      type: 'task_completed',
      actorId: 'u_dewi',
      message: 'menyelesaikan “Eksplorasi ikon navigasi”',
      context: 'Design System Niskala',
      projectId: 'p_design_system',
      createdAt: daysAgo(3),
    },
    {
      id: 'a_008',
      type: 'task_moved',
      actorId: 'u_bima',
      message: 'memindahkan “Siapkan dokumentasi endpoint auth” ke In Progress',
      context: 'Integrasi API Backend',
      projectId: 'p_integrasi_api',
      createdAt: daysAgo(4),
    },
  ]
}
