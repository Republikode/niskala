import type { ConversationType } from '@/types'

import { daysAgo, hoursAgo } from '../clock'

export type ConversationRecord = {
  id: string
  type: ConversationType
  // Only groups carry a stored title; personal titles come from the other participant.
  title: string | null
  participantIds: string[]
  unreadCount: number
  updatedAt: string
}

export type MessageRecord = {
  id: string
  conversationId: string
  senderId: string
  content: string
  createdAt: string
}

export function createMockChat(): {
  conversations: ConversationRecord[]
  messages: MessageRecord[]
} {
  const t = {
    web1: hoursAgo(26),
    web2: hoursAgo(25),
    web3: hoursAgo(24),
    web4: hoursAgo(6),
    web5: hoursAgo(5.5),
    web6: hoursAgo(5),
    web7: hoursAgo(0.6),
    web8: hoursAgo(0.3),
    rilis1: hoursAgo(20),
    rilis2: hoursAgo(19),
    rilis3: hoursAgo(8),
    rilis4: hoursAgo(2),
    api1: daysAgo(1.2),
    api2: daysAgo(1.1),
    api3: daysAgo(1),
    design1: daysAgo(2.1),
    design2: daysAgo(2),
    design3: daysAgo(2),
    dewi1: hoursAgo(23),
    dewi2: hoursAgo(22.5),
    dewi3: hoursAgo(1.6),
    dewi4: hoursAgo(1.5),
    sari1: daysAgo(1.6),
    sari2: daysAgo(1.55),
    sari3: daysAgo(1.5),
    nadia1: daysAgo(4.1),
    nadia2: daysAgo(4),
    mobile1: daysAgo(3),
    mobile2: daysAgo(2.9),
  }

  const conversations: ConversationRecord[] = [
    {
      id: 'c_niskala_web',
      type: 'group',
      title: 'Tim Niskala Web',
      participantIds: ['u_rahul', 'u_sari', 'u_dewi', 'u_yusuf'],
      unreadCount: 2,
      updatedAt: t.web8,
    },
    {
      id: 'c_dewi',
      type: 'personal',
      title: null,
      participantIds: ['u_rahul', 'u_dewi'],
      unreadCount: 2,
      updatedAt: t.dewi4,
    },
    {
      id: 'c_rilis_12',
      type: 'group',
      title: 'Rilis 1.2',
      participantIds: ['u_rahul', 'u_sari', 'u_bima', 'u_nadia'],
      unreadCount: 1,
      updatedAt: t.rilis4,
    },
    {
      id: 'c_integrasi_api',
      type: 'group',
      title: 'Integrasi API',
      participantIds: ['u_rahul', 'u_bima', 'u_sari'],
      unreadCount: 0,
      updatedAt: t.api3,
    },
    {
      id: 'c_sari',
      type: 'personal',
      title: null,
      participantIds: ['u_rahul', 'u_sari'],
      unreadCount: 0,
      updatedAt: t.sari3,
    },
    {
      id: 'c_design_system',
      type: 'group',
      title: 'Design System Niskala',
      participantIds: ['u_rahul', 'u_dewi', 'u_sari'],
      unreadCount: 0,
      updatedAt: t.design3,
    },
    {
      id: 'c_nadia',
      type: 'personal',
      title: null,
      participantIds: ['u_rahul', 'u_nadia'],
      unreadCount: 0,
      updatedAt: t.nadia2,
    },
    {
      id: 'c_mobile',
      type: 'group',
      title: 'Tim Mobile',
      participantIds: ['u_nadia', 'u_bima', 'u_dewi'],
      unreadCount: 1,
      updatedAt: t.mobile2,
    },
  ]

  const messages: MessageRecord[] = [
    {
      id: 'm_001',
      conversationId: 'c_niskala_web',
      senderId: 'u_sari',
      content:
        'Halo semua, sprint 12 resmi dimulai hari ini. Fokus kita: halaman login dan perbaikan sidebar tablet.',
      createdAt: t.web1,
    },
    {
      id: 'm_002',
      conversationId: 'c_niskala_web',
      senderId: 'u_rahul',
      content: 'Siap. Aku mulai dari validasi formulir login dulu ya.',
      createdAt: t.web2,
    },
    {
      id: 'm_003',
      conversationId: 'c_niskala_web',
      senderId: 'u_dewi',
      content:
        'Aku kabari kalau token warna sudah dirapikan. Sidebar tinggal pakai token yang sama.',
      createdAt: t.web3,
    },
    {
      id: 'm_004',
      conversationId: 'c_niskala_web',
      senderId: 'u_yusuf',
      content: 'Laporan QA Sprint 12 sudah aku unggah ke Pustaka. Ada 3 temuan minor.',
      createdAt: t.web4,
    },
    {
      id: 'm_005',
      conversationId: 'c_niskala_web',
      senderId: 'u_sari',
      content:
        'Terima kasih, Yusuf. Rahul, tolong cek temuan soal fokus keyboard di form login.',
      createdAt: t.web5,
    },
    {
      id: 'm_006',
      conversationId: 'c_niskala_web',
      senderId: 'u_rahul',
      content:
        'Sudah aku cek, ternyata urutan fokus di dialog belum terkunci. Aku perbaiki sekarang.',
      createdAt: t.web6,
    },
    {
      id: 'm_007',
      conversationId: 'c_niskala_web',
      senderId: 'u_dewi',
      content: 'Untuk sidebar tablet, tooltip-nya aku buat hanya muncul di ikon yang terpotong.',
      createdAt: t.web7,
    },
    {
      id: 'm_008',
      conversationId: 'c_niskala_web',
      senderId: 'u_sari',
      content: 'Bagus. Besok pagi kita review bersama sebelum rilis 1.2.',
      createdAt: t.web8,
    },
    {
      id: 'm_009',
      conversationId: 'c_rilis_12',
      senderId: 'u_nadia',
      content: 'Checklist rilis 1.2 sudah aku buat di tugas. Tolong dicek kelengkapannya.',
      createdAt: t.rilis1,
    },
    {
      id: 'm_010',
      conversationId: 'c_rilis_12',
      senderId: 'u_bima',
      content: 'Dari sisi backend, endpoint dashboard sudah siap di staging.',
      createdAt: t.rilis2,
    },
    {
      id: 'm_011',
      conversationId: 'c_rilis_12',
      senderId: 'u_rahul',
      content: 'Catatan rilisnya aku update di Pustaka ya.',
      createdAt: t.rilis3,
    },
    {
      id: 'm_012',
      conversationId: 'c_rilis_12',
      senderId: 'u_sari',
      content: 'Kalau tidak ada ganjalan, jadwal rilis tetap Kamis sore.',
      createdAt: t.rilis4,
    },
    {
      id: 'm_013',
      conversationId: 'c_integrasi_api',
      senderId: 'u_bima',
      content: 'Kontrak tasks sudah aku sesuaikan dengan yang dipakai papan Kanban.',
      createdAt: t.api1,
    },
    {
      id: 'm_014',
      conversationId: 'c_integrasi_api',
      senderId: 'u_sari',
      content:
        'Mantap. Tinggal notifikasi dan pustaka yang belum ada adapter HTTP-nya.',
      createdAt: t.api2,
    },
    {
      id: 'm_015',
      conversationId: 'c_integrasi_api',
      senderId: 'u_rahul',
      content: 'Nanti aku cek lagi bentuk fieldErrors dari 422 ya.',
      createdAt: t.api3,
    },
    {
      id: 'm_016',
      conversationId: 'c_design_system',
      senderId: 'u_dewi',
      content:
        'Token warna di mode terang sudah final. Merah tetap khusus untuk aksi utama.',
      createdAt: t.design1,
    },
    {
      id: 'm_017',
      conversationId: 'c_design_system',
      senderId: 'u_sari',
      content: 'Aku setuju. Jangan lupa state fokus tetap terlihat di semua komponen.',
      createdAt: t.design2,
    },
    {
      id: 'm_018',
      conversationId: 'c_design_system',
      senderId: 'u_rahul',
      content: 'Siap, nanti aku tambahkan catatan itu di dokumentasi komponen.',
      createdAt: t.design3,
    },
    {
      id: 'm_019',
      conversationId: 'c_dewi',
      senderId: 'u_dewi',
      content: 'Rahul, kamu sudah lihat komponen badge yang baru?',
      createdAt: t.dewi1,
    },
    {
      id: 'm_020',
      conversationId: 'c_dewi',
      senderId: 'u_rahul',
      content: 'Belum, kirim saja tautannya nanti aku lihat.',
      createdAt: t.dewi2,
    },
    {
      id: 'm_021',
      conversationId: 'c_dewi',
      senderId: 'u_dewi',
      content: 'Ini contoh pemakaiannya di halaman Warta. Varian netralnya lebih pelan.',
      createdAt: t.dewi3,
    },
    {
      id: 'm_022',
      conversationId: 'c_dewi',
      senderId: 'u_dewi',
      content: 'Kalau setuju, aku terapkan juga di tabel Pustaka.',
      createdAt: t.dewi4,
    },
    {
      id: 'm_023',
      conversationId: 'c_sari',
      senderId: 'u_sari',
      content: 'Besok pagi jadi review sidebar kan?',
      createdAt: t.sari1,
    },
    {
      id: 'm_024',
      conversationId: 'c_sari',
      senderId: 'u_rahul',
      content: 'Jadi. Aku ajak Dewi juga biar sekalian cek tampilan tabletnya.',
      createdAt: t.sari2,
    },
    {
      id: 'm_025',
      conversationId: 'c_sari',
      senderId: 'u_sari',
      content: 'Oke, aku siapkan agendanya.',
      createdAt: t.sari3,
    },
    {
      id: 'm_026',
      conversationId: 'c_nadia',
      senderId: 'u_nadia',
      content: 'Untuk rilis 1.2, kamu mau ikut menyusun catatan rilisnya?',
      createdAt: t.nadia1,
    },
    {
      id: 'm_027',
      conversationId: 'c_nadia',
      senderId: 'u_rahul',
      content: 'Boleh. Kirim saja draf poin-poinnya nanti aku rapikan.',
      createdAt: t.nadia2,
    },
    {
      id: 'm_028',
      conversationId: 'c_mobile',
      senderId: 'u_bima',
      content: 'Aplikasi mobile butuh endpoint ringkasan yang sama dengan dashboard.',
      createdAt: t.mobile1,
    },
    {
      id: 'm_029',
      conversationId: 'c_mobile',
      senderId: 'u_nadia',
      content: 'Nanti kita bahas di sesi perencanaan minggu depan.',
      createdAt: t.mobile2,
    },
  ]

  return { conversations, messages }
}
