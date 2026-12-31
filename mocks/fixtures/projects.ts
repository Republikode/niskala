import type { ProjectStatus } from '@/types'

import { daysAgo, hoursAgo } from '../clock'

export type ProjectRecord = {
  id: string
  name: string
  description: string | null
  status: ProjectStatus
  progress: number
  ownerId: string
  memberIds: string[]
  updatedAt: string
}

export function createMockProjects(): ProjectRecord[] {
  return [
    {
      id: 'p_niskala_web',
      name: 'Niskala Web Revamp',
      description: 'Membangun ulang antarmuka web Niskala agar lebih cepat dan ramah aksesibilitas.',
      status: 'active',
      progress: 62,
      ownerId: 'u_sari',
      memberIds: ['u_rahul', 'u_sari', 'u_dewi', 'u_yusuf'],
      updatedAt: hoursAgo(3),
    },
    {
      id: 'p_design_system',
      name: 'Design System Niskala',
      description: 'Menyeragamkan token warna, tipografi, dan komponen dasar di seluruh produk.',
      status: 'active',
      progress: 48,
      ownerId: 'u_dewi',
      memberIds: ['u_rahul', 'u_dewi', 'u_sari'],
      updatedAt: daysAgo(1),
    },
    {
      id: 'p_integrasi_api',
      name: 'Integrasi API Backend',
      description: 'Menyambungkan modul inti ke layanan backend dan menyiapkan kontrak API.',
      status: 'active',
      progress: 35,
      ownerId: 'u_sari',
      memberIds: ['u_rahul', 'u_bima', 'u_sari'],
      updatedAt: daysAgo(2),
    },
    {
      id: 'p_mobile',
      name: 'Aplikasi Mobile Niskala',
      description: 'Aplikasi pendamping untuk memantau tugas dan Warta saat bepergian.',
      status: 'active',
      progress: 18,
      ownerId: 'u_rahul',
      memberIds: ['u_rahul', 'u_nadia', 'u_bima'],
      updatedAt: daysAgo(3),
    },
    {
      id: 'p_onboarding',
      name: 'Onboarding Tim Baru',
      description: 'Panduan, checklist, dan sesi pengenalan untuk anggota yang baru bergabung.',
      status: 'on_hold',
      progress: 15,
      ownerId: 'u_nadia',
      memberIds: ['u_nadia', 'u_sari'],
      updatedAt: daysAgo(5),
    },
    {
      id: 'p_riset_q4',
      name: 'Riset Pengguna Q4',
      description: 'Wawancara dan analisis kebiasaan kerja tim untuk menentukan prioritas kuartal depan.',
      status: 'completed',
      progress: 100,
      ownerId: 'u_nadia',
      memberIds: ['u_nadia', 'u_dewi'],
      updatedAt: daysAgo(9),
    },
  ]
}
