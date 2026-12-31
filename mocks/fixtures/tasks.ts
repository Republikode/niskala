import type { TaskPriority, TaskStatus } from '@/types'

import { daysAgo, witaDayAt } from '../clock'

export type TaskRecord = {
  id: string
  title: string
  description: string | null
  status: TaskStatus
  priority: TaskPriority
  assigneeId: string | null
  projectId: string
  dueDate: string | null
  completedAt: string | null
  // Zero-based order within the task's status column.
  position: number
}

type TaskSeed = Omit<TaskRecord, 'position'>

const PRIORITY_ORDER: Record<TaskPriority, number> = { high: 0, medium: 1, low: 2 }

// Due dates are anchored to the day the mock loads so the demo user always
// has a realistic mix of overdue, due-today and upcoming tasks.
export function createMockTasks(): TaskRecord[] {
  const seeds: TaskSeed[] = [
    {
      id: 't_001',
      title: 'Selesaikan halaman login dan validasi formulir',
      description: 'Lengkapi validasi server, pesan galat, dan alur pengalihan setelah masuk.',
      status: 'in_progress',
      priority: 'high',
      assigneeId: 'u_rahul',
      projectId: 'p_niskala_web',
      dueDate: witaDayAt(0, 17),
      completedAt: null,
    },
    {
      id: 't_002',
      title: 'Tinjau kontrak API modul Dashboard',
      description: 'Cocokkan bentuk respons ringkasan dan aktivitas dengan mock yang sudah ada.',
      status: 'todo',
      priority: 'high',
      assigneeId: 'u_rahul',
      projectId: 'p_integrasi_api',
      dueDate: witaDayAt(1, 12),
      completedAt: null,
    },
    {
      id: 't_003',
      title: 'Perbaiki tata letak sidebar di layar tablet',
      description: 'Sidebar ringkas 640–1023 px, termasuk tooltip untuk ikon navigasi.',
      status: 'todo',
      priority: 'medium',
      assigneeId: 'u_rahul',
      projectId: 'p_niskala_web',
      dueDate: witaDayAt(-1, 16),
      completedAt: null,
    },
    {
      id: 't_004',
      title: 'Evaluasi aksesibilitas navigasi utama',
      description: 'Periksa urutan fokus, nama aksesibel, dan kontras pada semua item navigasi.',
      status: 'in_progress',
      priority: 'medium',
      assigneeId: 'u_rahul',
      projectId: 'p_niskala_web',
      dueDate: witaDayAt(0, 15),
      completedAt: null,
    },
    {
      id: 't_005',
      title: 'Siapkan catatan rilis 1.2',
      description: 'Rangkum perubahan modul Dashboard dan perbaikan tata letak.',
      status: 'todo',
      priority: 'low',
      assigneeId: 'u_rahul',
      projectId: 'p_mobile',
      dueDate: witaDayAt(4, 10),
      completedAt: null,
    },
    {
      id: 't_006',
      title: 'Susun skenario mock untuk modul Chat',
      description: 'Daftar skenario kosong, lambat, dan galat server sebelum modul dibangun.',
      status: 'todo',
      priority: 'low',
      assigneeId: 'u_rahul',
      projectId: 'p_integrasi_api',
      dueDate: witaDayAt(6, 10),
      completedAt: null,
    },
    {
      id: 't_007',
      title: 'Rapikan token warna dan tipografi',
      description: 'Tetapkan token final dan terapkan pada komponen dasar.',
      status: 'done',
      priority: 'high',
      assigneeId: 'u_rahul',
      projectId: 'p_design_system',
      dueDate: witaDayAt(-2, 17),
      completedAt: daysAgo(2),
    },
    {
      id: 't_008',
      title: 'Isi konten halaman kosong Pustaka',
      description: 'Tulis pesan kosong dan contoh agar pengguna tahu langkah berikutnya.',
      status: 'done',
      priority: 'medium',
      assigneeId: 'u_rahul',
      projectId: 'p_niskala_web',
      dueDate: witaDayAt(-4, 17),
      completedAt: daysAgo(4),
    },
    {
      id: 't_009',
      title: 'Siapkan dokumentasi endpoint auth',
      description: 'Catat kontrak masuk, keluar, dan sesi aktif untuk tim backend.',
      status: 'in_progress',
      priority: 'medium',
      assigneeId: 'u_bima',
      projectId: 'p_integrasi_api',
      dueDate: witaDayAt(2, 17),
      completedAt: null,
    },
    {
      id: 't_010',
      title: 'Eksplorasi ikon navigasi',
      description: 'Pilih ikon yang konsisten untuk delapan tujuan navigasi utama.',
      status: 'done',
      priority: 'low',
      assigneeId: 'u_dewi',
      projectId: 'p_design_system',
      dueDate: witaDayAt(-3, 17),
      completedAt: daysAgo(3),
    },
    {
      id: 't_011',
      title: 'Audit performa halaman daftar proyek',
      description: 'Ukur LCP dan CLS pada koneksi lambat, lalu catat temuan.',
      status: 'todo',
      priority: 'medium',
      assigneeId: 'u_yusuf',
      projectId: 'p_niskala_web',
      dueDate: witaDayAt(3, 17),
      completedAt: null,
    },
    {
      id: 't_012',
      title: 'Rancang alur onboarding anggota baru',
      description: 'Tentukan langkah wajib dan siapa yang menandai langkah selesai.',
      status: 'in_progress',
      priority: 'high',
      assigneeId: 'u_nadia',
      projectId: 'p_onboarding',
      dueDate: witaDayAt(5, 17),
      completedAt: null,
    },
    {
      id: 't_013',
      title: 'Riset kebutuhan fitur Warta',
      description: 'Kumpulkan masukan anggota tim soal jenis notifikasi yang paling berguna.',
      status: 'done',
      priority: 'medium',
      assigneeId: 'u_nadia',
      projectId: 'p_riset_q4',
      dueDate: witaDayAt(-6, 17),
      completedAt: daysAgo(6),
    },
    {
      id: 't_014',
      title: 'Siapkan lingkungan staging',
      description: 'Sediakan basis data dan variabel lingkungan untuk pengujian bersama.',
      status: 'todo',
      priority: 'high',
      assigneeId: 'u_bima',
      projectId: 'p_integrasi_api',
      dueDate: witaDayAt(2, 12),
      completedAt: null,
    },
    {
      id: 't_015',
      title: 'Tulis pengumuman rilis Q1',
      description: 'Ringkas capaian kuartal dan rencana berikutnya untuk seluruh tim.',
      status: 'todo',
      priority: 'low',
      assigneeId: 'u_sari',
      projectId: 'p_mobile',
      dueDate: witaDayAt(7, 10),
      completedAt: null,
    },
  ]

  // Seed positions follow the previous default sort (priority, due date, id)
  // so the board looks the same on first load while now having a stored order.
  const nextPosition: Record<TaskStatus, number> = { todo: 0, in_progress: 0, done: 0 }
  return [...seeds]
    .sort((a, b) => {
      const priority = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
      if (priority !== 0) return priority
      const aDue = a.dueDate ? new Date(a.dueDate).getTime() : Number.POSITIVE_INFINITY
      const bDue = b.dueDate ? new Date(b.dueDate).getTime() : Number.POSITIVE_INFINITY
      if (aDue !== bDue) return aDue - bDue
      return a.id.localeCompare(b.id)
    })
    .map((task) => ({ ...task, position: nextPosition[task.status]++ }))
}
