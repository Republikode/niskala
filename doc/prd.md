# PRD Backend — Niskala (Internal Team Logbook & Real-Time Chat)

> Simpan berkas ini di `docs/PRD.md` pada root repositori `niskala`. Dokumen ini menjadi **sumber kebenaran tunggal** untuk pengembangan backend (Web & Flutter API).

## 1. Latar Belakang dan Tujuan
**Niskala** adalah aplikasi internal tim (3 orang) untuk mencatat progres kerja (logbook/task), mengelola proyek, berbagi berkas secara privat, dan berkomunikasi secara real-time melalui personal/group chat di klien **Web** dan **Flutter (mobile)**.

Tujuan backend adalah menyediakan REST API yang aman, konsisten, terdokumentasi, dan teruji agar integrasi klien Web maupun Flutter dapat berjalan paralel tanpa saling menunggu.

## 2. Pengguna & Peran (RBAC)
Aplikasi ini bersifat **internal-only** (bukan SaaS/multi-tenant).
- **Admin / Lead**: mengelola tim, pengguna, peran, seluruh proyek, task, file, dan audit/pengaturan dasar.
- **Member**: mengelola task/logbook yang ditugaskan, berpartisipasi dalam proyek terkait, menggunakan personal & group chat, mengunggah/mengakses file yang berhak diakses, dan menerima notifikasi.
- *(Opsional sesuai kesepakatan tim saat tiket #17)* **Viewer / Observer**: hanya membaca dashboard, proyek, dan task tanpa hak ubah.

## 3. Modul & Fitur Backend (Sesuai Backlog GitHub)

| Tiket | Modul | Deskripsi Fitur |
| :--- | :--- | :--- |
| `#14` | Setup & Env | Struktur backend Next.js 16 (App Router), konfigurasi `.env`, `lib/env.ts`, `lib/prisma.ts`, `lib/api-response.ts`, `lib/errors.ts`, dan endpoint `/api/health`. *(Status: In Review / Fondasi siap)* |
| `#16` | Auth & Account Management | Register (opsional/undangan admin), login, logout, refresh token (`15m` access / `30d` refresh JWT untuk mobile + cookie/session untuk web), profil akun (`/api/me`), update profil, dan ganti password. |
| `#17` | RBAC | Middleware/guard autentikasi & otorisasi berbasis peran (`ADMIN`, `MEMBER`, dst.) pada setiap route handler privat dan pengecekan kepemilikan resource. |
| `#18` | API Dashboard | Ringkasan statistik proyek, jumlah task berdasarkan status, aktivitas/logbook terbaru, dan notifikasi belum dibaca untuk pengguna yang login. |
| `#19` | Personal & Group Chat | Pembuatan room chat (direct 1-on-1 & group), daftar room milik pengguna, detail anggota, tambah/hapus anggota group, kirim pesan, riwayat pesan dengan paginasi cursor/halaman. |
| `#20` | Real-Time Messaging | Integrasi **Pusher Channels** (cluster `ap1`) untuk broadcast pesan baru, update status/typing (bila perlu), dan endpoint autentikasi private/presence channel. |
| `#21` | File Management | Upload, daftar, download, dan hapus file menggunakan **private server-side storage** (`./storage/uploads`, maks. **10 MB**). File tidak diekspos langsung lewat `public/`; akses wajib lewat endpoint terautentikasi & terotorisasi. |
| `#22` | API Project Management | CRUD proyek, daftar anggota proyek, status proyek, filter & pencarian, serta paginasi. |
| `#23` | API Task Management | CRUD task/logbook di dalam proyek, assign member, ubah status/prioritas/deadline, komentar/log progres (jika masuk skema), filter, dan paginasi. |
| `#24` | Notification System | Pembuatan notifikasi otomatis pada aksi penting (task di-assign, pesan baru/mention, perubahan proyek), daftar notifikasi, hitung unread, tandai satu/semua telah dibaca. |
| `#25` | API Team Management | Daftar anggota tim, detail profil anggota, tambah/undang anggota, ubah peran (`ADMIN`/`MEMBER`), dan nonaktifkan/hapus anggota. |
| `#26` | Validasi & Error Handling | Validasi input di server menggunakan **Zod** untuk semua payload/query/params, plus format error & response JSON seragam (`lib/api-response.ts`, `lib/errors.ts`). |
| `#27` | Testing & Keamanan API | Unit/integration tests untuk endpoint inti & RBAC, audit keamanan dasar (hash password, JWT secret di `.env`, sanitasi file upload, rate limiting dasar jika dibutuhkan). |

## 4. Fitur Khas Niskala (Internal Logbook + Dual-Client)
1. **Dukungan Dual-Client (Web & Flutter)**: Auth.js/JWT mengeluarkan `accessToken` (`15m`) dan `refreshToken` (`30d`) via Bearer token untuk mobile, sekaligus tetap kompatibel dengan klien web.
2. **Private Server-Side File Streaming**: Berkas disimpan di `./storage/uploads` (di luar `public/`) dengan nama file aman (UUID/random) dan hanya di-stream lewat API setelah cek JWT + hak akses.

## 5. Data Inti (Konseptual Prisma / MySQL)
Seluruh tabel bersifat **single-team internal** (tanpa `workspace_id`). Entitas utama yang digunakan/disiapkan:
- `users` (akun, password hash, role, status aktif)
- `refresh_tokens` / session (penyimpanan/rotasi refresh token)
- `projects` & `project_members`
- `tasks` (termasuk status, prioritas, assignee, creator, due date, logbook notes)
- `conversations` / `chat_rooms`, `conversation_members`, `messages`
- `files` (metadata path lokal, original name, mime type, size, uploader, relasi task/message/project)
- `notifications` (user_id, type, title, body, is_read, reference)

> Catatan: Nama tabel/kolom final wajib mengikuti `prisma/schema.prisma` yang sedang aktif di repositori.

## 6. Kebutuhan Non-Fungsional
- **Keamanan**: Hash password (bcrypt/argon2), secret di `.env`, validasi Zod di server, pengecekan RBAC di setiap endpoint privat, proteksi path traversal & batas ukuran **10 MB** pada upload file.
- **Portabilitas & Konsistensi**: Gunakan Prisma Client (ORM); hindari raw SQL kecuali benar-benar terpaksa.
- **Format API Seragam**: Semua endpoint mengembalikan struktur JSON konsisten lewat `lib/api-response.ts` dan kode HTTP yang tepat (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `413`, `422`, `500`).
- **Paginasi & Performa**: Endpoint list (`projects`, `tasks`, `messages`, `notifications`, `users`, `files`) wajib mendukung paginasi.

## 7. Teknologi
- **Framework**: Next.js 16 (App Router, TypeScript)
- **ORM & DB**: Prisma 7 (`prisma7.config.ts`, `@prisma/adapter-mariadb`, generated client di `/app/generated/prisma`), MySQL (`niskala_db` lokal via Laragon)
- **Package Manager**: `pnpm` (v12)
- **Validasi**: `zod`
- **Auth**: Auth.js / JWT (`15m` access token, `30d` refresh token Bearer)
- **Real-time**: Pusher Channels (cluster `ap1`)
- **Storage**: Local private filesystem (`./storage/uploads`, maks. 10 MB)

## 8. Di Luar Lingkup (Out of Scope)
- Arsitektur SaaS / multi-tenant (`workspace_id`, langganan, billing, payment gateway).
- White-labeling dan halaman marketing/landing page publik.
- Implementasi UI Frontend Web maupun Flutter (di luar penyediaan kontrak API & data seed untuk tim frontend).
- Penyimpanan file cloud eksternal (S3/GCS/Cloudinary) — cukup private local storage untuk scope saat ini.

## 9. Kriteria Selesai (Acceptance Criteria)
1. **#14 Health**: `GET /api/health` mengembalikan `200 OK` dengan `status: "ok"` dan `database: "connected"`. *(Sudah terverifikasi)*
2. **#16 Auth**: User bisa login dan menerima token; akses endpoint privat tanpa token/token kedaluwarsa mengembalikan `401`; refresh token valid menghasilkan access token baru; logout mencabut token.
3. **#17 RBAC**: User dengan role `MEMBER` mendapat `403 Forbidden` saat memanggil endpoint khusus `ADMIN` (misal ubah role user atau hapus akun anggota lain).
4. **#18 Dashboard**: `GET /api/dashboard` mengembalikan angka ringkasan yang akurat sesuai data di MySQL untuk user yang login.
5. **#19–#20 Chat & Real-time**: Dua user dalam satu room bisa bertukar pesan via API; pesan tersimpan di DB; event Pusher terkirim ke channel privat yang hanya bisa di-subscribe oleh anggota room.
6. **#21 File**: Upload > 10 MB atau tipe file terlarang ditolak (`400`/`413`); file tersimpan di `./storage/uploads`; user non-anggota ditolak (`403`) saat mencoba mengunduh.
7. **#22–#25 Project, Task, Notifikasi, Team**: Seluruh operasi CRUD berhasil tersimpan di MySQL, mendukung filter/paginasi, dan aksi assign task/kirim pesan memicu record notifikasi baru.
8. **#26–#27 Validasi & Test**: Payload tidak valid ditolak dengan status `400`/`422` beserta detail field error dari Zod; suite test backend lulus tanpa error dan `pnpm build` / `tsc --noEmit` bersih.
