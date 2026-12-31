import type { NotificationType } from '@/types'

import { daysAgo, hoursAgo } from '../clock'

export type NotificationRecord = {
  id: string
  type: NotificationType
  title: string
  message: string | null
  isRead: boolean
  createdAt: string
  targetUrl: string | null
}

export function createMockNotifications(): NotificationRecord[] {
  return [
    {
      id: 'n_001',
      type: 'task',
      title: 'Tugas baru untukmu',
      message: 'Sari Wulandari menugaskan “Selesaikan halaman login dan validasi formulir” kepadamu.',
      isRead: false,
      createdAt: hoursAgo(0.5),
      targetUrl: '/tasks?task=t_001',
    },
    {
      id: 'n_002',
      type: 'chat',
      title: 'Pesan baru di Tim Niskala Web',
      message: 'Sari Wulandari: “Bagus. Besok pagi kita review bersama sebelum rilis 1.2.”',
      isRead: false,
      createdAt: hoursAgo(0.35),
      targetUrl: '/chat/c_niskala_web',
    },
    {
      id: 'n_003',
      type: 'file',
      title: 'Berkas baru di Pustaka',
      message: 'Dewi Lestari mengunggah “Wireframe Dashboard v3.png” ke Niskala Web Revamp.',
      isRead: false,
      createdAt: hoursAgo(7),
      targetUrl: '/library?file=f_002',
    },
    {
      id: 'n_004',
      type: 'task',
      title: 'Tenggat mendekat',
      message: '“Tinjau kontrak API modul Dashboard” jatuh tempo besok pukul 12.00 WITA.',
      isRead: false,
      createdAt: hoursAgo(10),
      targetUrl: '/tasks?task=t_002',
    },
    {
      id: 'n_005',
      type: 'chat',
      title: 'Pesan baru dari Dewi Lestari',
      message: '“Kalau setuju, aku terapkan juga di tabel Pustaka.”',
      isRead: false,
      createdAt: hoursAgo(1.6),
      targetUrl: '/chat/c_dewi',
    },
    {
      id: 'n_006',
      type: 'project',
      title: 'Progres proyek diperbarui',
      message: 'Niskala Web Revamp kini berada di 62% dengan tiga tugas selesai.',
      isRead: false,
      createdAt: daysAgo(1),
      targetUrl: '/projects/p_niskala_web',
    },
    {
      id: 'n_007',
      type: 'file',
      title: 'Berkas dibagikan',
      message: 'Rahul Aminu membagikan “Catatan Rilis 1.2.md” untuk seluruh tim.',
      isRead: true,
      createdAt: hoursAgo(8),
      targetUrl: '/library?file=f_003',
    },
    {
      id: 'n_008',
      type: 'task',
      title: 'Komentar baru',
      message: 'Bima Pratama mengomentari “Evaluasi aksesibilitas navigasi utama”.',
      isRead: true,
      createdAt: hoursAgo(26),
      targetUrl: '/tasks?task=t_004',
    },
    {
      id: 'n_009',
      type: 'project',
      title: 'Proyek ditunda',
      message: 'Onboarding Tim Baru diubah statusnya menjadi Ditunda.',
      isRead: true,
      createdAt: daysAgo(2),
      targetUrl: '/projects/p_onboarding',
    },
    {
      id: 'n_010',
      type: 'system',
      title: 'Pemeliharaan terjadwal',
      message: 'Layanan akan dimulai ulang Sabtu pukul 22.00 WITA. Simpan pekerjaanmu lebih awal.',
      isRead: true,
      createdAt: daysAgo(3),
      targetUrl: null,
    },
    {
      id: 'n_011',
      type: 'system',
      title: 'Selamat datang di Niskala',
      message: 'Kenali pintasan navigasi dan cara mengatur tugas pertamamu.',
      isRead: true,
      createdAt: daysAgo(9),
      targetUrl: '/dashboard',
    },
    {
      id: 'n_012',
      type: 'file',
      title: 'Berkas baru di Pustaka',
      message: 'Yusuf Hidayat mengunggah “Laporan QA Sprint 12.pdf”.',
      isRead: true,
      createdAt: hoursAgo(29),
      targetUrl: '/library?file=f_001',
    },
  ]
}
