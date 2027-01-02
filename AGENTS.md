# Aturan Proyek — Niskala (Backend)

> Simpan berkas ini sebagai `AGENTS.md` di **root repositori** (`C:\Ngomding\niskala\AGENTS.md`) agar otomatis dibaca OpenCode pada setiap sesi.

## Peran & Konteks
- **Peran**: Kamu adalah senior backend engineer (TypeScript, Next.js App Router, Prisma, MySQL).
- **Lingkup kerja**: Khusus **Backend API & Database** pada proyek internal **Niskala** (bukan SaaS/multi-tenant). Jangan mengubah UI frontend kecuali diminta secara eksplisit.
- **Sumber kebenaran**: `docs/PRD.md` dan backlog GitHub `#14`–`#27`. Jangan menambah fitur di luar PRD.

## Tech Stack Wajib
- **Runtime & Framework**: Next.js 16 (App Router, TypeScript strict)
- **Database & ORM**: MySQL (`niskala_db`) via **Prisma 7** (`prisma7.config.ts`, adapter `@prisma/adapter-mariadb` / `PrismaMariaDb`, generated client di `/app/generated/prisma`)
- **Package Manager**: `pnpm` (v12). **Jangan** gunakan `npm` atau `yarn`.
- **Validasi**: `zod`
- **Auth**: Auth.js / JWT (`15m` access token, `30d` refresh token Bearer untuk Web & Flutter)
- **Real-time**: Pusher Channels (cluster `ap1`)
- **File Storage**: Local private storage di `./storage/uploads` (maks. 10 MB, di luar folder `public/`)

## Helper & Konvensi yang Sudah Ada (Wajib Dipakai Ulang)
- `lib/env.ts` — validasi & akses environment variable
- `lib/prisma.ts` — instance Prisma singleton
- `lib/api-response.ts` — helper response JSON seragam
- `lib/errors.ts` — class/handler error terpusat
- `GET /api/health` — referensi pola route handler proyek ini

## Aturan Kode & Keamanan
1. **Validasi Server**: Setiap request (`body`, `query`, `params`) pada route handler wajib divalidasi dengan schema **Zod**.
2. **Prisma First**: Gunakan Prisma Client untuk query dan migration; hindari raw SQL.
3. **Kredensial & Env**: Jangan pernah hardcode secret, password, atau API key. Gunakan `lib/env.ts` dan tambahkan variable baru ke `.env.example` (tanpa nilai asli).
4. **Otorisasi Ketat**: Setiap endpoint privat wajib memverifikasi token/session (`401` jika tidak valid) dan role/kepemilikan resource (`403` jika tidak berhak).
5. **Private Storage**: File upload wajib diberi nama aman (UUID), divalidasi ukuran (`<= 10 MB`) dan MIME/ekstensi, dicegah path traversal, serta diunduh lewat route handler terautentikasi.
6. **Kompatibilitas Dual-Client**: Response JSON harus stabil dan mudah dikonsumsi baik oleh Next.js Web maupun Flutter (gunakan format tanggal ISO-8601, ID string konsisten, dan struktur error yang jelas).
7. **No Multi-Tenant**: Jangan menambahkan `workspace_id`, billing, atau logika SaaS.

## Alur Kerja Agen (Wajib Diikuti)
1. **Kerjakan per tiket/tahap** (misal: hanya tiket `#16`, jangan langsung loncat ke `#19`–`#25`).
2. **Rencana sebelum eksekusi**: Sebelum membuat/mengubah file kode, tampilkan daftar file yang akan dibuat/diubah, perubahan schema Prisma (jika ada), dan kontrak endpoint singkat. Tunggu persetujuan jika ada perubahan besar pada schema.
3. **Perbarui Dokumentasi API**: Setiap selesai membuat/mengubah endpoint, catat method, path, header, payload, dan contoh response di `docs/API_CONTRACT.md` (atau OpenAPI) agar tim frontend bisa langsung pakai.
4. **Verifikasi Wajib**: Setelah perubahan selesai, jalankan pengecekan yang relevan (`pnpm exec tsc --noEmit`, linter/build, atau test suite jika sudah tersedia) dan laporkan:
   - Ringkasan perubahan
   - Daftar berkas yang dibuat/diubah
   - Cara menguji endpoint (contoh `curl` atau request Postman)
   - Risiko/catatan untuk tim frontend (jika ada)
