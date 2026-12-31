import { daysAgo, hoursAgo } from '../clock'

export type FileRecord = {
  id: string
  name: string
  mimeType: string
  size: number
  ownerId: string
  uploadedAt: string
  projectId: string | null
}

const PDF = 'application/pdf'
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
const PPTX = 'application/vnd.openxmlformats-officedocument.presentationml.presentation'

export function createMockFiles(): FileRecord[] {
  return [
    {
      id: 'f_001',
      name: 'Laporan QA Sprint 12.pdf',
      mimeType: PDF,
      size: 2_480_000,
      ownerId: 'u_yusuf',
      uploadedAt: hoursAgo(29),
      projectId: 'p_niskala_web',
    },
    {
      id: 'f_002',
      name: 'Wireframe Dashboard v3.png',
      mimeType: 'image/png',
      size: 1_820_000,
      ownerId: 'u_dewi',
      uploadedAt: hoursAgo(7),
      projectId: 'p_niskala_web',
    },
    {
      id: 'f_003',
      name: 'Catatan Rilis 1.2.md',
      mimeType: 'text/markdown',
      size: 6_400,
      ownerId: 'u_rahul',
      uploadedAt: hoursAgo(8),
      projectId: 'p_niskala_web',
    },
    {
      id: 'f_004',
      name: 'Token Warna dan Tipografi.pdf',
      mimeType: PDF,
      size: 4_100_000,
      ownerId: 'u_dewi',
      uploadedAt: daysAgo(2),
      projectId: 'p_design_system',
    },
    {
      id: 'f_005',
      name: 'Anggaran Riset Q1 2027.xlsx',
      mimeType: XLSX,
      size: 542_000,
      ownerId: 'u_nadia',
      uploadedAt: daysAgo(3),
      projectId: 'p_riset_q4',
    },
    {
      id: 'f_006',
      name: 'Presentasi Kickoff Mobile.pptx',
      mimeType: PPTX,
      size: 8_930_000,
      ownerId: 'u_nadia',
      uploadedAt: daysAgo(4),
      projectId: 'p_mobile',
    },
    {
      id: 'f_007',
      name: 'Panduan Onboarding Anggota Baru.docx',
      mimeType: DOCX,
      size: 430_000,
      ownerId: 'u_nadia',
      uploadedAt: daysAgo(5),
      projectId: 'p_onboarding',
    },
    {
      id: 'f_008',
      name: 'Daftar Endpoint API.csv',
      mimeType: 'text/csv',
      size: 18_400,
      ownerId: 'u_bima',
      uploadedAt: hoursAgo(12),
      projectId: 'p_integrasi_api',
    },
    {
      id: 'f_009',
      name: 'Aset Ikon Navigasi.zip',
      mimeType: 'application/zip',
      size: 12_600_000,
      ownerId: 'u_dewi',
      uploadedAt: daysAgo(6),
      projectId: 'p_design_system',
    },
    {
      id: 'f_010',
      name: 'Dokumentasi Sesi Wawancara.docx',
      mimeType: DOCX,
      size: 320_000,
      ownerId: 'u_nadia',
      uploadedAt: daysAgo(9),
      projectId: 'p_riset_q4',
    },
    {
      id: 'f_011',
      name: 'Foto Sesi Lokakarya.jpg',
      mimeType: 'image/jpeg',
      size: 3_450_000,
      ownerId: 'u_sari',
      uploadedAt: daysAgo(7),
      projectId: 'p_onboarding',
    },
    {
      id: 'f_012',
      name: 'Ringkasan Riset Pengguna Q4.pdf',
      mimeType: PDF,
      size: 1_960_000,
      ownerId: 'u_nadia',
      uploadedAt: daysAgo(10),
      projectId: 'p_riset_q4',
    },
    {
      id: 'f_013',
      name: 'Sketsa Papan Kanban.png',
      mimeType: 'image/png',
      size: 945_000,
      ownerId: 'u_rahul',
      uploadedAt: daysAgo(1),
      projectId: 'p_design_system',
    },
    {
      id: 'f_014',
      name: 'Catatan Rapat Umum.txt',
      mimeType: 'text/plain',
      size: 2_800,
      ownerId: 'u_rahul',
      uploadedAt: hoursAgo(30),
      projectId: null,
    },
    {
      id: 'f_015',
      name: 'Laporan performa halaman daftar proyek - audit kuartal keempat 2026.xlsx',
      mimeType: XLSX,
      size: 780_000,
      ownerId: 'u_yusuf',
      uploadedAt: daysAgo(8),
      projectId: 'p_niskala_web',
    },
  ]
}
