# Kontrak API Niskala — Web & Flutter

## Status dan cakupan

Dokumen ini adalah **kontrak API aktual** untuk tiket #14–#25 dan telah disinkronkan dengan implementasi di `app/api`. Sumber: `doc/PRD.md`, `prisma/schema.prisma`, `lib/api-response.ts`, dan `lib/errors.ts`. `GET /api/health` (#14), autentikasi/akun (#16), RBAC (#17), dashboard (#18), chat & Pusher (#19–#20), file privat (#21), proyek (#22), task/logbook (#23), notifikasi (#24), dan tim (#25) sudah diimplementasikan dan diuji. Pengecualian: `POST /api/auth/register` dan route Auth.js catch-all (`/api/auth/[...nextauth]`) masih berupa placeholder `export {}` dan belum melayani request.

Base path: `/api`. ID adalah string; tanggal/waktu menggunakan ISO-8601 UTC. Request JSON memakai `Content-Type: application/json`; semua endpoint privat menggunakan `Authorization: Bearer <accessToken>`. Jangan kirim password hash, token internal, atau `storagePath` dalam respons. Contoh data dan token hanyalah ilustrasi.

## Format umum

Sesuai `lib/api-response.ts`, respons sukses memiliki `success`, `data`, dan `meta` opsional:

```json
{"success":true,"data":{"id":"cuser1","name":"Ayu"}}
```

Contoh list dengan metadata paginasi:

```json
{"success":true,"data":[{"id":"cproject1","name":"Niskala"}],"meta":{"page":1,"limit":20,"total":1,"hasMore":false}}
```

Ketentuan list: `page` integer >= 1, `limit` integer 1–100, default `page=1&limit=20`; `total` jumlah hasil setelah filter, `hasMore` menunjukkan halaman berikutnya. Helper `ok` tidak memvalidasi atau menghitung paginasi; setiap route memvalidasi query dengan Zod dan menolak query asing/bernilai tidak valid dengan `422`. Field `meta` bersifat opsional pada helper.

Format error:

```json
{"success":false,"error":{"code":"VALIDATION_ERROR","message":"Data yang dikirim tidak valid","details":{"issues":{"name":["Required"]}}}}
```

`details` opsional. `handleApiError` memetakan Zod ke **422** `VALIDATION_ERROR`, Prisma P2002 ke **409** `CONFLICT`, P2025 ke **404** `NOT_FOUND`, P2003 ke **400** `INVALID_REFERENCE`, dan error tak dikenal ke **500** `INTERNAL_SERVER_ERROR` tanpa membocorkan stack trace/pesan internal. `AppError` menentukan kode/status sendiri. Contoh error yang dapat dirujuk setiap endpoint:

| HTTP | Contoh respons JSON | Kapan |
|---|---|---|
| 400 | `{"success":false,"error":{"code":"BAD_REQUEST","message":"Permintaan tidak dapat diproses"}}` | Aturan bisnis/input tidak sesuai; referensi tidak valid dapat memakai `INVALID_REFERENCE` |
| 401 | `{"success":false,"error":{"code":"UNAUTHORIZED","message":"Autentikasi diperlukan"}}` | Token tidak ada, tidak valid, kedaluwarsa, atau telah dicabut |
| 403 | `{"success":false,"error":{"code":"FORBIDDEN","message":"Anda tidak memiliki akses"}}` | Tidak memiliki role, keanggotaan, atau kepemilikan yang diperlukan |
| 404 | `{"success":false,"error":{"code":"NOT_FOUND","message":"Data tidak ditemukan"}}` | Resource tidak ditemukan |
| 409 | `{"success":false,"error":{"code":"CONFLICT","message":"Data sudah ada (melanggar aturan unik)"}}` | Konflik data unik |
| 413 | `{"success":false,"error":{"code":"FILE_TOO_LARGE","message":"Ukuran file melebihi batas"}}` | File melebihi 10 MB |
| 422 | Contoh `VALIDATION_ERROR` di atas | Validasi Zod gagal |

`UNAUTHORIZED` (401) dan `FORBIDDEN` (403) dipakai oleh guard autentikasi/otorisasi melalui `AppError` dan envelope `fail` dari `lib/api-response.ts`, berbentuk `{"success":false,"error":{"code":"UNAUTHORIZED|FORBIDDEN","message":"..."}}`. Per endpoint, kolom error di bawah mengacu pada contoh ini; 422 juga berlaku untuk validasi body, query, dan parameter. Error lain seperti 409 dan 500 dapat terjadi bila relevan. Jangan mengasumsikan semua error berlaku pada endpoint publik atau tanpa ID.

## Health (#14)

Status: **diimplementasikan**. Endpoint publik untuk pengecekan layanan dan koneksi database.

| Method & path | Akses | Query / params | Body | Sukses contoh | Error relevan |
|---|---|---|---|---|---|
| GET `/api/health` | Publik | — | — | 200 `{"success":true,"data":{"status":"ok","database":"connected","timestamp":"2027-01-03T10:00:00.000Z"}}` | 500 |

## Autentikasi dan otorisasi (#16–#17)

Target dual-client: Web dan Flutter mengirim access token Bearer dengan masa berlaku **15 menit** pada request privat; refresh token JWT berlaku **30 hari** dan hanya dikirim ke endpoint refresh/logout, bukan sebagai access token. Login mengembalikan kedua token. Refresh memvalidasi token, mengonsumsi token lama, dan menerbitkan pasangan token baru dalam family yang sama. Pemakaian ulang refresh token yang sudah dikonsumsi menghasilkan `401` dan mencabut seluruh token aktif dalam family tersebut. Logout mencabut family refresh token milik pengguna.

Refresh token disimpan sebagai hash SHA-256 pada tabel `refresh_tokens` (model `RefreshToken`): `id`, `userId`, `tokenHash` unik, `familyId`, `expiresAt`, `createdAt`, dan `revokedAt`. Token mentah tidak disimpan di database. Password di-hash dengan Argon2id. Ganti password memverifikasi password lama, menyimpan hash baru, dan mencabut seluruh refresh token pengguna dalam satu transaksi. Access token yang sudah diterbitkan tetap valid hingga kedaluwarsa (maksimal 15 menit) setelah logout atau ganti password. Simpan token secara aman dan jangan mencatatnya di log.

Untuk #16, Web dan Flutter sama-sama memakai Bearer JSON. Integrasi cookie/session Auth.js dan perlindungan CSRF untuk alur cookie belum diterapkan dan masih perlu diputuskan. Semua endpoint #16 di bawah menolak parameter query maupun field body yang tidak dikenal. Body wajib memakai `Content-Type: application/json`; body JSON rusak menghasilkan `400`, sedangkan validasi Zod menghasilkan `422`.

Singkatan akses pada tabel: **Publik** = tanpa access token; **Login** = pengguna aktif terautentikasi; **Sendiri** = hanya pengguna/resource miliknya; **Tim** / **Proyek** = anggota yang bersangkutan; **Tim admin** = OWNER/ADMIN tim; **Proyek admin** = OWNER/ADMIN proyek; **Chat admin** = ADMIN percakapan grup. Keputusan #17: tidak ada role global di `User`; `TeamMember.role`, `ProjectMember.role`, dan `ConversationMemberRole` hanya berlaku pada scope masing-masing. Karena kebijakan penetapan admin global belum ditentukan, role tim/proyek tidak memberikan akses admin global dan pemeriksaan role global harus gagal tertutup sampai role global dimodelkan. Guard reusable `requireAuth` mengembalikan 401; `requireRole` dan `requireMembership` mengembalikan 403 bila hak yang diminta tidak dimiliki.

Contoh respons sesi untuk login dan refresh:

```json
{"success":true,"data":{"accessToken":"<access-token>","tokenType":"Bearer","expiresIn":900,"refreshToken":"<refresh-token>","refreshExpiresIn":2592000}}
```

| Method & path | Akses | Query / params | Body JSON contoh | Sukses contoh | Error relevan |
|---|---|---|---|---|---|
| POST `/api/auth/register` | **Placeholder — belum diimplementasikan** (route masih `export {}`) | — | `{"name":"Ayu","email":"ayu@example.test","password":"<password>","invitationToken":"<token>"}` | Rencana: 201 `{"success":true,"data":{"id":"cuser1","name":"Ayu","email":"ayu@example.test"}}` | — |
| POST `/api/auth/login` | Publik | — | `{"email":"ayu@example.test","password":"<password>"}` | 200 respons sesi di atas | 400, 401, 422 |
| POST `/api/auth/refresh` | Publik; refresh token valid dan belum dikonsumsi | — | `{"refreshToken":"<refresh-token>"}` | 200 respons sesi di atas dengan refresh token baru | 400, 401, 422 |
| POST `/api/auth/logout` | Login; refresh token milik sendiri | — | `{"refreshToken":"<refresh-token>"}` | 200 `{"success":true,"data":{"loggedOut":true}}` | 400, 401, 403, 422 |
| GET `/api/me` | Sendiri | — | — | 200 `{"success":true,"data":{"id":"cuser1","name":"Ayu","username":"ayu","email":"ayu@example.test","image":null,"status":"ACTIVE","createdAt":"2027-01-03T00:00:00.000Z","updatedAt":"2027-01-03T00:00:00.000Z"}}` | 401, 422 |
| PATCH `/api/me` | Sendiri; hanya `name`/`username` | — | `{"name":"Ayu Putri","username":"ayu"}` | 200 `{"success":true,"data":{"id":"cuser1","name":"Ayu Putri","username":"ayu"}}` | 400, 401, 409, 422 |
| PATCH `/api/me/password` | Sendiri | — | `{"currentPassword":"<password-lama>","newPassword":"<password-baru>"}` | 200 `{"success":true,"data":{"updated":true}}` | 400, 401, 422 |

Aturan field #16:
- Email login di-trim dan diubah ke huruf kecil. Email/password salah, akun tidak aktif, serta akun tanpa password sama-sama menghasilkan `401` generik.
- `name` 1–100 karakter; `username` 3–30 karakter dengan pola `^[a-z0-9_]+$` dan dinormalisasi ke huruf kecil. Username yang sudah dipakai menghasilkan `409`.
- Hanya `name` dan `username` yang dapat diubah lewat `PATCH /api/me`; `email`, `status`, `id`, dan `passwordHash` tidak dapat diubah melalui endpoint ini.
- `newPassword` 12–128 karakter dan wajib berbeda dari `currentPassword`. Password lama salah menghasilkan `401`. `400` dipakai bila akun belum memiliki password.
- Logout bersifat idempotent untuk token milik sendiri yang sudah dicabut, tetapi refresh token milik pengguna lain menghasilkan `403`.

Registrasi publik versus undangan wajib belum ditetapkan; `POST /api/auth/register` dan route Auth.js catch-all belum diimplementasikan pada #16. Semua endpoint #16 yang tersedia memakai Bearer JSON dan menolak query/field asing.

## Dashboard (#18)

Status: **diimplementasikan**.

`GET /api/dashboard` mengembalikan ringkasan milik pengguna yang login dalam satu request. Metrik dihitung di database dengan `count`, `groupBy`, dan `findMany` terbatas:

- `projectCount`: jumlah proyek aktif (`deletedAt = null`) tempat pengguna menjadi anggota `ProjectMember`.
- `tasksByStatus`: jumlah task per status (`TODO`, `IN_PROGRESS`, `REVIEW`, `DONE`, `BLOCKED`, selalu lengkap dengan nilai `0` bila kosong) dari proyek aktif yang dapat diakses pengguna. Task di proyek terhapus atau proyek yang bukan milik pengguna tidak dihitung.
- `unreadNotifications`: jumlah notifikasi milik pengguna dengan `isRead = false`.
- `recentActivity`: maksimal **5** task terbaru (`updatedAt desc`, lalu `id desc`) dari proyek aktif yang dapat diakses pengguna; field tiap item mengikuti bentuk task pada #23.

Endpoint tidak menerima query parameter; parameter apa pun ditolak `422`.

| Method & path | Akses | Query / params | Body | Sukses contoh | Error relevan |
|---|---|---|---|---|---|
| GET `/api/dashboard` | Login; data yang dapat diakses | — | — | 200 `{"success":true,"data":{"projectCount":2,"tasksByStatus":{"TODO":1,"IN_PROGRESS":2,"REVIEW":0,"DONE":3,"BLOCKED":0},"recentActivity":[{"id":"ctask1","projectId":"cproject1","title":"Tulis laporan","description":null,"status":"IN_PROGRESS","priority":"MEDIUM","position":0,"createdById":"cuser1","assigneeId":"cuser1","dueDate":null,"completedAt":null,"createdAt":"2027-01-03T10:00:00.000Z","updatedAt":"2027-01-03T10:00:00.000Z"}],"unreadNotifications":1}}` | 401, 422 |

Contoh uji:

```sh
# Ringkasan dashboard pengguna yang login
curl "$BASE_URL/api/dashboard" -H "Authorization: Bearer $ACCESS_TOKEN"

# Query asing ditolak 422
curl -i "$BASE_URL/api/dashboard?limit=10" -H "Authorization: Bearer $ACCESS_TOKEN"
```

## Personal & group chat (#19)

Status: **diimplementasikan** (REST). Event real-time `message.created` melalui Pusher dijelaskan pada bagian [#20](#real-time-pusher-20).

Daftar hanya menampilkan percakapan milik pengguna. Akses detail/pesan mensyaratkan keanggotaan: percakapan tidak ada menghasilkan `404`, sedangkan pengguna yang bukan anggota menghasilkan `403`. Group admin (`ConversationMemberRole.ADMIN`) mengelola anggota grup; direct selalu beranggotakan dua pengguna. `page` dan `limit` mengikuti paginasi umum (default `page=1&limit=20`). Enum `type` percakapan: `DIRECT`, `GROUP`; jenis pesan yang diterima lewat API saat ini hanya `TEXT` (`IMAGE`, `FILE`, `SYSTEM` belum dibuka).

Aturan validasi dan perilaku:
- Semua body wajib `Content-Type: application/json` (`400` bila tidak sesuai/JSON rusak); seluruh field asing pada body, query, maupun params ditolak `422`.
- **Direct:** body `{"type":"DIRECT","userId":"cuser2"}` atau `{"type":"DIRECT","memberIds":["cuser2"]}` (tepat satu ID selain pembuat). Pembuat dan target otomatis menjadi anggota `MEMBER`. Jika pasangan yang sama sudah memiliki room direct, endpoint mengembalikan room yang sudah ada dengan status `200` (tanpa membuat duplikat); room baru menghasilkan `201`. Direct dengan diri sendiri atau ID tidak ditemukan menghasilkan `400`/`404`.
- **Group:** body `{"type":"GROUP","name":"Tim","description":"opsional","memberIds":["cuser2"]}`. `name` 1–100 karakter, `description` opsional maks. 10000 karakter, `memberIds` wajib 1–100 ID unik selain pembuat (jika pembuat ikut dikirim, diabaikan). Pembuat otomatis anggota `ADMIN`, anggota lain `MEMBER`. Minimal harus ada satu anggota lain (`400`) dan semua ID pengguna harus ada (`404`).
- **Tambah anggota:** hanya untuk percakapan `GROUP` dan hanya `ADMIN` grup (`403` untuk anggota biasa, `400` untuk direct). Pengguna yang sudah menjadi anggota menghasilkan `409`; pengguna tidak ditemukan `404`.
- **Hapus anggota:** hanya untuk percakapan `GROUP`. `ADMIN` dapat menghapus anggota lain; setiap anggota dapat keluar sendiri. `ADMIN` terakhir tidak dapat dihapus/keluar (`400`) agar grup selalu memiliki admin. Direct chat tidak dapat diubah anggotanya (`400`).
- **Pesan:** body `{"type":"TEXT","content":"Halo"}`; `type` boleh dihilangkan dan default `TEXT`, sedangkan tipe lain ditolak `422`. `content` di-trim, 1–10000 karakter. Riwayat pesan diurutkan terbaru lebih dulu (`createdAt desc`) dengan paginasi halaman.

| Method & path | Akses | Query / params | Body JSON contoh | Sukses contoh | Error relevan |
|---|---|---|---|---|---|
| GET `/api/conversations` | Login; hanya percakapan yang diikuti | `page`, `limit` | — | 200 `{"success":true,"data":[{"id":"cconv1","type":"GROUP","name":"Tim","image":null,"description":null,"createdById":"cuser1","createdAt":"2027-01-03T10:00:00.000Z","updatedAt":"2027-01-03T10:00:00.000Z"}],"meta":{"page":1,"limit":20,"total":1,"hasMore":false}}` | 401, 422 |
| POST `/api/conversations` | Login | — | `{"type":"GROUP","name":"Tim","memberIds":["cuser2"]}` atau `{"type":"DIRECT","userId":"cuser2"}` | 201 `{"success":true,"data":{"id":"cconv1","type":"GROUP","name":"Tim"}}`; `200` room direct yang sudah ada | 400, 401, 404, 409, 422 |
| GET `/api/conversations/{conversationId}` | Anggota chat | `conversationId` | — | 200 `{"success":true,"data":{"id":"cconv1","type":"GROUP","name":"Tim","members":[{"userId":"cuser1","role":"ADMIN","joinedAt":"2027-01-03T10:00:00.000Z","lastReadAt":null}]}}` | 401, 403, 404, 422 |
| POST `/api/conversations/{conversationId}/members` | Chat admin (GROUP) | `conversationId` | `{"userId":"cuser2"}` | 201 `{"success":true,"data":{"userId":"cuser2","role":"MEMBER"}}` | 400, 401, 403, 404, 409, 422 |
| DELETE `/api/conversations/{conversationId}/members/{userId}` | Chat admin atau keluar sendiri (GROUP) | `conversationId`, `userId` | — | 200 `{"success":true,"data":{"removed":true}}` | 400, 401, 403, 404, 422 |
| GET `/api/conversations/{conversationId}/messages` | Anggota chat | `conversationId`, `page`, `limit` | — | 200 `{"success":true,"data":[{"id":"cmsg1","conversationId":"cconv1","senderId":"cuser1","type":"TEXT","content":"Halo","editedAt":null,"deletedAt":null,"createdAt":"2027-01-02T10:00:00.000Z","updatedAt":"2027-01-02T10:00:00.000Z"}],"meta":{"page":1,"limit":20,"total":1,"hasMore":false}}` | 401, 403, 404, 422 |
| POST `/api/conversations/{conversationId}/messages` | Anggota chat | `conversationId` | `{"type":"TEXT","content":"Halo"}` | 201 `{"success":true,"data":{"id":"cmsg1","conversationId":"cconv1","senderId":"cuser1","type":"TEXT","content":"Halo","editedAt":null,"deletedAt":null,"createdAt":"2027-01-02T10:00:00.000Z","updatedAt":"2027-01-02T10:00:00.000Z"}}` | 400, 401, 403, 404, 422 |

Contoh uji:

```sh
# Daftar room milik pengguna
curl "$BASE_URL/api/conversations?page=1&limit=20" -H "Authorization: Bearer $ACCESS_TOKEN"

# Direct chat (idempotent untuk pasangan yang sama)
curl -X POST "$BASE_URL/api/conversations" -H "Authorization: Bearer $ACCESS_TOKEN" -H "Content-Type: application/json" -d '{"type":"DIRECT","userId":"cuser2"}'

# Group chat
curl -X POST "$BASE_URL/api/conversations" -H "Authorization: Bearer $ACCESS_TOKEN" -H "Content-Type: application/json" -d '{"type":"GROUP","name":"Tim","memberIds":["cuser2","cuser3"]}'

# Detail room dan anggota
curl "$BASE_URL/api/conversations/cconv1" -H "Authorization: Bearer $ACCESS_TOKEN"

# Tambah dan hapus anggota grup (admin)
curl -X POST "$BASE_URL/api/conversations/cconv1/members" -H "Authorization: Bearer $ACCESS_TOKEN" -H "Content-Type: application/json" -d '{"userId":"cuser3"}'
curl -X DELETE "$BASE_URL/api/conversations/cconv1/members/cuser3" -H "Authorization: Bearer $ACCESS_TOKEN"

# Kirim pesan dan ambil riwayat
curl -X POST "$BASE_URL/api/conversations/cconv1/messages" -H "Authorization: Bearer $ACCESS_TOKEN" -H "Content-Type: application/json" -d '{"type":"TEXT","content":"Halo"}'
curl "$BASE_URL/api/conversations/cconv1/messages?page=1&limit=20" -H "Authorization: Bearer $ACCESS_TOKEN"
```

## Real-time Pusher (#20)

Status: **diimplementasikan**. Channel **private** `private-conversation-{conversationId}`, cluster default **`ap1`**. Klien menghubungkan Pusher dan meminta otorisasi subscribe melalui server; server memverifikasi Bearer dan keanggotaan percakapan setiap kali sebelum menandatangani channel. Jangan gunakan channel publik untuk isi chat. `PUSHER_SECRET` hanya ada di server; klien hanya memakai `NEXT_PUBLIC_PUSHER_KEY` dan `NEXT_PUBLIC_PUSHER_CLUSTER`.

Konfigurasi server: `PUSHER_APP_ID`, `PUSHER_KEY`, `PUSHER_SECRET`, dan `PUSHER_CLUSTER` (`ap1`). Jika kredensial server belum lengkap, pengiriman pesan tetap tersimpan dan mengembalikan `201`; event real-time dilewati (*no-op*) dan endpoint auth mengembalikan `503`.

| Method & path | Akses | Query / params | Request | Sukses contoh | Error relevan |
|---|---|---|---|---|---|
| POST `/api/pusher/auth` | Login dan anggota percakapan terkait | — | `application/x-www-form-urlencoded` + header `Authorization: Bearer <token>`: `socket_id=123.456&channel_name=private-conversation-cconv1` | 200 `{"auth":"<app-key>:<signature>"}` | 400, 401, 403, 404, 422, 503 |

Aturan auth channel:
- Content-Type selain `application/x-www-form-urlencoded` atau body tidak terbaca menghasilkan `400`; field hilang/tidak valid/asing/duplikat atau query apa pun menghasilkan `422`.
- `socket_id` berformat `angka.angka`; `channel_name` wajib `private-conversation-{conversationId}` dengan ID 1–191 karakter (`A-Z`, `a-z`, `0-9`, `_`, `-`).
- Percakapan tidak ditemukan menghasilkan `404`; pengguna yang bukan anggota menghasilkan `403`.
- Respons sukses mengikuti format otorisasi Pusher dan **bukan** envelope `success/data` agar kompatibel dengan SDK. Respons error tetap memakai envelope error API standar.

Event `message.created` dikirim ke channel `private-conversation-{conversationId}` setelah pesan berhasil disimpan. Payload event sama dengan `data` pada respons `POST /api/conversations/{conversationId}/messages`, dengan tanggal berformat ISO-8601:

```json
{
  "id": "cmsg1",
  "conversationId": "cconv1",
  "senderId": "cuser1",
  "type": "TEXT",
  "content": "Halo",
  "editedAt": null,
  "deletedAt": null,
  "createdAt": "2027-01-02T10:00:00.000Z",
  "updatedAt": "2027-01-02T10:00:00.000Z"
}
```

### Web (`pusher-js`)

Karena API memakai Bearer, gunakan authorizer kustom yang mengirim header `Authorization`:

```ts
const pusher = new Pusher(process.env.NEXT_PUBLIC_PUSHER_KEY!, {
  cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER ?? "ap1",
  authorizer: (channel) => ({
    authorize: (socketId, callback) => {
      fetch(`${BASE_URL}/api/pusher/auth`, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Authorization: `Bearer ${accessToken}`,
        },
        body: new URLSearchParams({
          socket_id: socketId,
          channel_name: channel.name,
        }),
      })
        .then(async (response) => {
          if (!response.ok) throw new Error("Otorisasi channel gagal");
          callback(null, await response.json());
        })
        .catch((error) => callback(error, null));
    },
  }),
});

const channel = pusher.subscribe(`private-conversation-${conversationId}`);
channel.bind("message.created", (message) => {
  // message berbentuk sama dengan data pesan REST di atas.
});
```

Contoh request auth dari Web/Flutter:

```sh
curl -X POST "$BASE_URL/api/pusher/auth" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  --data-urlencode "socket_id=123.456" \
  --data-urlencode "channel_name=private-conversation-cconv1"
```

### Flutter

Konfigurasikan klien Pusher Channels dengan endpoint auth `POST {BASE_URL}/api/pusher/auth`, cluster `ap1`, dan header `Authorization: Bearer <accessToken>`. Saat event `message.created` diterima pada `private-conversation-{conversationId}`, parse payload JSON di atas: `createdAt`/`updatedAt`/`editedAt`/`deletedAt` adalah string ISO-8601 atau `null`, `senderId` dapat `null` untuk pesan sistem di masa depan, dan `type` saat ini `TEXT`.

Klien perlu mengambil ulang riwayat melalui REST setelah reconnect; event bersifat best-effort dan bukan pengganti penyimpanan pesan. Typing/presence opsional dan belum ditetapkan.

## File privat (#21)

Status: **diimplementasikan**. Maksimum **10 MB (10 × 1024 × 1024 byte)**, mengikuti `MAX_FILE_SIZE_MB` (default `10`). File disimpan di `UPLOAD_DIR` (default `./storage/uploads`), di luar `public/`, dengan nama `UUID + ekstensi`. `storagePath` tidak pernah dikembalikan API. Semua endpoint memakai Bearer access token dan cek kepemilikan/keanggotaan.

Upload `multipart/form-data` memakai field `file`; field opsional `projectId` dan `visibility` (`PRIVATE` atau `PROJECT`). Aturan:

- Tanpa `projectId`, default `PRIVATE`; dengan `projectId`, default `PROJECT`.
- `visibility=PROJECT` wajib disertai `projectId`; jika tidak, `422`.
- Setiap `projectId` harus proyek aktif dan user wajib anggotanya (`404` bila proyek tidak ada/terhapus, `403` bila bukan anggota).
- `PRIVATE` + `projectId` diperbolehkan, tetapi file tetap hanya dapat diakses pemilik.
- `name` dan `originalName` disanitasi dari path/karakter kontrol; nama fisik selalu UUID.
- File kosong, nama >255 karakter, field asing, atau field duplikat ditolak `422`.
- File >10 MB ditolak `413` `FILE_TOO_LARGE`.
- MIME dan ekstensi wajib cocok. MIME dinormalisasi (case-insensitive, parameter `charset` diabaikan); `application/octet-stream` dan tipe di luar allowlist ditolak `422`.

Allowlist tipe file:

| Ekstensi | MIME yang diterima |
|---|---|
| `.pdf` | `application/pdf` |
| `.jpg`, `.jpeg` | `image/jpeg`, `image/jpg` |
| `.png` | `image/png` |
| `.gif` | `image/gif` |
| `.webp` | `image/webp` |
| `.txt` | `text/plain` |
| `.csv` | `text/csv`, `application/csv`, `text/plain` |
| `.md` | `text/markdown`, `text/x-markdown`, `text/plain` |
| `.docx` | `application/vnd.openxmlformats-officedocument.wordprocessingml.document` |
| `.xlsx` | `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` |
| `.pptx` | `application/vnd.openxmlformats-officedocument.presentationml.presentation` |

Ekstensi berbahaya seperti `.exe`, `.sh`, `.php`, `.js`, `.html`, `.svg`, `.bat`, `.cmd`, `.ps1`, `.jar`, dan `.msi` tidak termasuk allowlist dan ditolak `422`. Validasi ini berbasis ekstensi + MIME, bukan magic-byte/antivirus; download selalu dipaksa attachment dan `X-Content-Type-Options: nosniff`.

| Method & path | Akses | Query / params | Request | Sukses contoh | Error relevan |
|---|---|---|---|---|---|
| POST `/api/files` | Login; anggota proyek bila `projectId` diisi | — | multipart: `file=@laporan.pdf`, `projectId=cproject1`, `visibility=PROJECT` | 201 `{"success":true,"data":{"id":"cfile1","name":"laporan.pdf","originalName":"laporan.pdf","mimeType":"application/pdf","size":1024,"visibility":"PROJECT","ownerId":"cuser1","projectId":"cproject1","folderId":null,"createdAt":"2027-01-03T10:00:00.000Z","updatedAt":"2027-01-03T10:00:00.000Z"}}` | 400, 401, 403, 404, 413, 422 |
| GET `/api/files` | Login; hanya file milik sendiri atau file `PROJECT` di proyek aktif yang diikuti | `page` (default 1), `limit` (1–100, default 20), `projectId` opsional | — | 200 `{"success":true,"data":[{"id":"cfile1","name":"laporan.pdf","originalName":"laporan.pdf","mimeType":"application/pdf","size":1024,"visibility":"PROJECT","ownerId":"cuser1","projectId":"cproject1"}],"meta":{"page":1,"limit":20,"total":1,"hasMore":false}}` | 401, 403, 404, 422 |
| GET `/api/files/{fileId}` | Pemilik atau anggota proyek yang berhak | `fileId` | — | 200 `{"success":true,"data":{"id":"cfile1","name":"laporan.pdf","originalName":"laporan.pdf","mimeType":"application/pdf","size":1024,"visibility":"PROJECT","ownerId":"cuser1","projectId":"cproject1","folderId":null,"createdAt":"2027-01-03T10:00:00.000Z","updatedAt":"2027-01-03T10:00:00.000Z"}}` | 401, 403, 404, 422 |
| GET `/api/files/{fileId}/download` | Pemilik atau anggota proyek yang berhak | `fileId` | — | 200 body **biner**, `Content-Type` sesuai MIME tervalidasi, `Content-Length` dari file fisik, `Content-Disposition: attachment`; bukan envelope JSON | 401, 403, 404, 422 |
| DELETE `/api/files/{fileId}` | Pemilik atau `OWNER`/`ADMIN` proyek yang berhak | `fileId` | — | 200 `{"success":true,"data":{"deleted":true}}` | 400, 401, 403, 404, 422 |

File `PROJECT` dapat diakses semua anggota proyek aktif. File `PRIVATE` hanya pemilik, walaupun memiliki `projectId`. Penghapusan menghapus file fisik lebih dulu (ENOENT diabaikan), lalu record DB; jika file fisik tidak ada, record tetap dapat dihapus.

Contoh uji:

```sh
# Upload privat
curl -X POST "$BASE_URL/api/files" -H "Authorization: Bearer $ACCESS_TOKEN" -F "file=@laporan.pdf"

# Upload ke proyek
curl -X POST "$BASE_URL/api/files" -H "Authorization: Bearer $ACCESS_TOKEN" -F "file=@laporan.pdf" -F "projectId=cproject1" -F "visibility=PROJECT"

# Daftar dan metadata
curl "$BASE_URL/api/files?page=1&limit=20" -H "Authorization: Bearer $ACCESS_TOKEN"
curl "$BASE_URL/api/files/cfile1" -H "Authorization: Bearer $ACCESS_TOKEN"

# Download dan hapus
curl "$BASE_URL/api/files/cfile1/download" -H "Authorization: Bearer $ACCESS_TOKEN" -o laporan.pdf
curl -X DELETE "$BASE_URL/api/files/cfile1" -H "Authorization: Bearer $ACCESS_TOKEN"
```

Uji batas ukuran (11 MB) dan tipe berbahaya:

```sh
curl -i -X POST "$BASE_URL/api/files" -H "Authorization: Bearer $ACCESS_TOKEN" -F "file=@besar.pdf;type=application/pdf"
curl -i -X POST "$BASE_URL/api/files" -H "Authorization: Bearer $ACCESS_TOKEN" -F "file=@script.sh;type=text/x-shellscript"
```

## Proyek (#22)

Status: **diimplementasikan**. `GET /api/projects` hanya mengembalikan proyek aktif (`deletedAt = null`) tempat pengguna menjadi anggota, mendukung `page`, `limit`, dan `search` (nama). Skema `Project` belum memiliki kolom status; filter status proyek tidak tersedia. `slug` unik per pembuat sesuai skema, bukan global. Proyek terhapus (soft delete) tidak dianggap ada dan detail/patch/delete mengembalikan `404` bagi pengguna yang tidak berhak karena proyek tidak ada. Semua body wajib `Content-Type: application/json` (`400` bila salah/JSON rusak); query/body/params asing ditolak `422`. `PATCH` hanya untuk OWNER/ADMIN dan `DELETE` hanya untuk OWNER.

| Method & path | Akses | Query / params | Body JSON contoh | Sukses contoh | Error relevan |
|---|---|---|---|---|---|
| GET `/api/projects` | Login; hanya proyek tempat user menjadi anggota | `page`, `limit`, `search` (nama) | — | 200 `{"success":true,"data":[{"id":"cproject1","name":"Niskala","slug":"niskala","description":null,"createdById":"cuser1","createdAt":"2027-01-03T10:00:00.000Z","updatedAt":"2027-01-03T10:00:00.000Z"}],"meta":{"page":1,"limit":20,"total":1,"hasMore":false}}` | 401, 422 |
| POST `/api/projects` | Login; pembuat otomatis menjadi OWNER | — | `{"name":"Niskala","slug":"niskala","description":"Proyek internal"}` | 201 `{"success":true,"data":{"id":"cproject1","name":"Niskala","slug":"niskala","description":"Proyek internal","createdById":"cuser1","createdAt":"2027-01-03T10:00:00.000Z","updatedAt":"2027-01-03T10:00:00.000Z"}}` | 401, 409, 422 |
| GET `/api/projects/{projectId}` | Anggota proyek | `projectId` | — | 200 `{"success":true,"data":{"id":"cproject1","name":"Niskala","slug":"niskala","description":"Proyek internal","createdById":"cuser1","createdAt":"2027-01-03T10:00:00.000Z","updatedAt":"2027-01-03T10:00:00.000Z"}}` | 401, 403, 404, 422 |
| PATCH `/api/projects/{projectId}` | OWNER/ADMIN proyek | `projectId` | `{"name":"Niskala Baru"}` | 200 `{"success":true,"data":{"id":"cproject1","name":"Niskala Baru","slug":"niskala","description":"Proyek internal","createdById":"cuser1","createdAt":"2027-01-03T10:00:00.000Z","updatedAt":"2027-01-03T10:00:00.000Z"}}` | 401, 403, 404, 409, 422 |
| DELETE `/api/projects/{projectId}` | OWNER proyek; soft delete (`deletedAt`) | `projectId` | — | 200 `{"success":true,"data":{"deleted":true}}` | 401, 403, 404, 422 |
| GET `/api/projects/{projectId}/members` | Anggota proyek | `projectId`, `page`, `limit` | — | 200 `{"success":true,"data":[{"userId":"cuser1","name":"Ayu","username":"ayu","image":null,"role":"OWNER","joinedAt":"2027-01-03T10:00:00.000Z"}],"meta":{"page":1,"limit":20,"total":1,"hasMore":false}}` | 401, 403, 404, 422 |

## Task dan logbook (#23)

Status: **diimplementasikan**. Enum `status`: `TODO`, `IN_PROGRESS`, `REVIEW`, `DONE`, `BLOCKED`; `priority`: `LOW`, `MEDIUM`, `HIGH`, `URGENT`. Task memiliki satu `assigneeId` opsional; komentar berfungsi sebagai log progres. Semua endpoint memerlukan autentikasi dan keanggotaan pada proyek aktif (proyek dengan `deletedAt` tidak dianggap ada). `assigneeId` yang diisi wajib merupakan anggota proyek yang sama (`422` bila bukan). Semua body/query/params divalidasi Zod ketat; field asing ditolak `422`; body wajib `application/json` (`400` untuk Content-Type/JSON tidak valid).

Aturan akses: anggota proyek dapat melihat task dan komentar serta membuat task/komentar. PATCH mengizinkan `OWNER`/`ADMIN` proyek atau pembuat/assignee task. DELETE mengizinkan `OWNER`/`ADMIN` proyek atau pembuat task. Saat status diubah menjadi `DONE`, `completedAt` diisi otomatis; status lain mengosongkannya. Path detail task tersedia baik bersarang (`/api/projects/{projectId}/tasks/{taskId}`) maupun alias datar (`/api/tasks/{taskId}`) dengan perilaku sama.

Daftar task mendukung `page` (default 1), `limit` (1–100, default 20), filter `status`, `priority`, `assigneeId`, `search` (judul/deskripsi), serta `sortBy` (`createdAt`, `updatedAt`, `dueDate`, `title`, `position`; default `createdAt`) dan `sortOrder` (`asc`/`desc`; default `desc`). `meta` berisi `page`, `limit`, `total`, `hasMore`.

| Method & path | Akses | Query / params | Body JSON contoh | Sukses contoh | Error relevan |
|---|---|---|---|---|---|
| GET `/api/projects/{projectId}/tasks` | Proyek | `projectId`, `page`, `limit`, `status`, `priority`, `assigneeId`, `search`, `sortBy`, `sortOrder` | — | 200 `{"success":true,"data":[{"id":"ctask1","projectId":"cproject1","title":"Tulis laporan","description":null,"status":"TODO","priority":"MEDIUM","position":0,"createdById":"cuser1","assigneeId":"cuser1","dueDate":null,"completedAt":null,"createdAt":"2027-01-03T10:00:00.000Z","updatedAt":"2027-01-03T10:00:00.000Z"}],"meta":{"page":1,"limit":20,"total":1,"hasMore":false}}` | 401, 403, 404, 422 |
| POST `/api/projects/{projectId}/tasks` | Anggota proyek | `projectId` | `{"title":"Tulis laporan","description":"Detail","assigneeId":"cuser1","priority":"HIGH","dueDate":"2027-01-10T00:00:00.000Z"}` | 201 `{"success":true,"data":{"id":"ctask1","projectId":"cproject1","title":"Tulis laporan","description":"Detail","status":"TODO","priority":"HIGH","position":0,"createdById":"cuser1","assigneeId":"cuser1","dueDate":"2027-01-10T00:00:00.000Z","completedAt":null,"createdAt":"2027-01-03T10:00:00.000Z","updatedAt":"2027-01-03T10:00:00.000Z"}}` | 400, 401, 403, 404, 422 |
| GET `/api/projects/{projectId}/tasks/{taskId}` atau `/api/tasks/{taskId}` | Anggota proyek | `projectId` (opsional untuk path datar), `taskId` | — | 200 `{"success":true,"data":{"id":"ctask1","projectId":"cproject1","title":"Tulis laporan","status":"TODO","priority":"MEDIUM","assigneeId":"cuser1","dueDate":null,"completedAt":null,"createdAt":"2027-01-03T10:00:00.000Z","updatedAt":"2027-01-03T10:00:00.000Z"}}` | 401, 403, 404, 422 |
| PATCH `/api/projects/{projectId}/tasks/{taskId}` atau `/api/tasks/{taskId}` | OWNER/ADMIN proyek atau pembuat/assignee task | `projectId` (opsional untuk path datar), `taskId` | `{"title":"Tulis laporan baru","description":null,"status":"IN_PROGRESS","priority":"HIGH","assigneeId":"cuser1","dueDate":"2027-01-10T00:00:00.000Z","position":1}` | 200 `{"success":true,"data":{"id":"ctask1","projectId":"cproject1","title":"Tulis laporan baru","status":"IN_PROGRESS","priority":"HIGH","assigneeId":"cuser1","dueDate":"2027-01-10T00:00:00.000Z","completedAt":null}}` | 400, 401, 403, 404, 422 |
| DELETE `/api/projects/{projectId}/tasks/{taskId}` atau `/api/tasks/{taskId}` | OWNER/ADMIN proyek atau pembuat task | `projectId` (opsional untuk path datar), `taskId` | — | 200 `{"success":true,"data":{"deleted":true}}` | 400, 401, 403, 404, 422 |
| GET `/api/projects/{projectId}/tasks/{taskId}/comments` | Anggota proyek | `projectId`, `taskId`, `page`, `limit` | — | 200 `{"success":true,"data":[{"id":"ccomment1","taskId":"ctask1","userId":"cuser1","content":"Sedang dikerjakan","createdAt":"2027-01-03T10:00:00.000Z","updatedAt":"2027-01-03T10:00:00.000Z"}],"meta":{"page":1,"limit":20,"total":1,"hasMore":false}}` | 401, 403, 404, 422 |
| POST `/api/projects/{projectId}/tasks/{taskId}/comments` | Anggota proyek | `projectId`, `taskId` | `{"content":"Sedang dikerjakan"}` | 201 `{"success":true,"data":{"id":"ccomment1","taskId":"ctask1","userId":"cuser1","content":"Sedang dikerjakan","createdAt":"2027-01-03T10:00:00.000Z","updatedAt":"2027-01-03T10:00:00.000Z"}}` | 400, 401, 403, 404, 422 |

## Notifikasi (#24)

Status: **diimplementasikan**. Notifikasi dibuat server dari aksi yang relevan; tidak ada endpoint publik untuk membuat notifikasi arbitrer. Enum tipe mengikuti skema: `TASK_ASSIGNED`, `TASK_UPDATED`, `TASK_COMMENTED`, `PROJECT_INVITATION`, `TEAM_INVITATION`, `NEW_MESSAGE`, `FILE_SHARED`, `SYSTEM`.

Aturan perilaku:
- Semua endpoint wajib Bearer access token (`401`) dan hanya mengakses notifikasi milik pengguna yang login.
- `GET /api/notifications` mendukung `page` (default 1), `limit` (1–100, default 20), dan `isRead` opsional (`true`/`false`; `isRead=false` untuk filter belum dibaca). Query asing, `isRead` selain `true`/`false`, atau nilai paginasi tidak valid ditolak `422`. Urutan terbaru lebih dulu (`createdAt desc`). Field data: `id`, `type`, `title`, `message`, `link`, `isRead`, `readAt`, `createdAt`.
- `GET /api/notifications/unread-count` tidak menerima query (`422` bila ada) dan mengembalikan jumlah notifikasi `isRead=false` milik pengguna.
- `PATCH /api/notifications/{notificationId}/read` dan `PATCH /api/notifications/read-all` mewajibkan `Content-Type: application/json` dan body objek kosong `{}` (`400` untuk Content-Type/JSON tidak valid; `422` untuk field asing, query, atau params tidak valid). Mark-read bersifat idempotent: notifikasi yang sudah dibaca mengembalikan `readAt` yang sama. Notifikasi tidak ada menghasilkan `404`; notifikasi milik pengguna lain menghasilkan `403`.
- Pembuatan notifikasi bersifat best-effort dan tidak menggagalkan aksi utama bila gagal: `TASK_ASSIGNED` saat task dibuat/di-assign ke pengguna lain, `NEW_MESSAGE` untuk anggota lain saat pesan baru dikirim, serta `TEAM_INVITATION` untuk pengguna terdaftar saat undangan tim dibuat dan untuk pengundang saat undangan diterima.

| Method & path | Akses | Query / params | Body JSON contoh | Sukses contoh | Error relevan |
|---|---|---|---|---|---|
| GET `/api/notifications` | Sendiri | `page`, `limit`, `isRead` opsional | — | 200 `{"success":true,"data":[{"id":"cnotif1","type":"TASK_ASSIGNED","title":"Task baru","message":"Anda mendapat task","link":"/tasks/ctask1","isRead":false,"readAt":null,"createdAt":"2027-01-02T10:00:00.000Z"}],"meta":{"page":1,"limit":20,"total":1,"hasMore":false}}` | 401, 422 |
| GET `/api/notifications/unread-count` | Sendiri | — | — | 200 `{"success":true,"data":{"count":1}}` | 401, 422 |
| PATCH `/api/notifications/{notificationId}/read` | Pemilik notifikasi | `notificationId` | `{}` | 200 `{"success":true,"data":{"id":"cnotif1","isRead":true,"readAt":"2027-01-02T11:00:00.000Z"}}` | 400, 401, 403, 404, 422 |
| PATCH `/api/notifications/read-all` | Sendiri | — | `{}` | 200 `{"success":true,"data":{"updatedCount":1}}` | 400, 401, 422 |

Contoh uji:

```sh
# Daftar notifikasi (semua / belum dibaca) dengan paginasi
curl "$BASE_URL/api/notifications?page=1&limit=20" -H "Authorization: Bearer $ACCESS_TOKEN"
curl "$BASE_URL/api/notifications?isRead=false&page=1&limit=20" -H "Authorization: Bearer $ACCESS_TOKEN"

# Jumlah notifikasi belum dibaca
curl "$BASE_URL/api/notifications/unread-count" -H "Authorization: Bearer $ACCESS_TOKEN"

# Tandai satu dan semua notifikasi sudah dibaca
curl -X PATCH "$BASE_URL/api/notifications/cnotif1/read" -H "Authorization: Bearer $ACCESS_TOKEN" -H "Content-Type: application/json" -d '{}'
curl -X PATCH "$BASE_URL/api/notifications/read-all" -H "Authorization: Bearer $ACCESS_TOKEN" -H "Content-Type: application/json" -d '{}'
```

## Tim dan anggota (#25)

Status: **diimplementasikan**. Role keanggotaan tim: `OWNER`, `ADMIN`, `MEMBER`. Hanya OWNER yang dapat menetapkan role OWNER atau menghapus/menurunkan anggota OWNER, dan OWNER terakhir tidak dapat diturunkan atau dihapus (`400`) agar tim selalu memiliki OWNER. Undangan OWNER hanya dapat dibuat OWNER. Accept invitation membutuhkan akun dengan email yang sama (case-insensitive); undangan berlaku 7 hari, token dikembalikan sekali pada respons pembuatan undangan, dan undangan yang sudah diterima/kedaluwarsa menghasilkan `404`. Semua body wajib `Content-Type: application/json`; query/body/params asing ditolak `422`. Menonaktifkan akun global berbeda dari menghapus keanggotaan tim; endpoint ini tidak mengubah `User.status`. Tim bukan tenant.

| Method & path | Akses | Query / params | Body JSON contoh | Sukses contoh | Error relevan |
|---|---|---|---|---|---|
| GET `/api/teams` | Login; tim yang diikuti | `page`, `limit` | — | 200 `{"success":true,"data":[{"id":"cteam1","name":"Tim Internal","slug":"tim-internal"}],"meta":{"page":1,"limit":20,"total":1,"hasMore":false}}` | 401, 422 |
| GET `/api/teams/{teamId}/members` | Tim | `teamId`, `page`, `limit`, `search` | — | 200 `{"success":true,"data":[{"userId":"cuser1","name":"Ayu","role":"OWNER"}],"meta":{"page":1,"limit":20,"total":1,"hasMore":false}}` | 401, 403, 404, 422 |
| GET `/api/teams/{teamId}/members/{userId}` | Tim | `teamId`, `userId` | — | 200 `{"success":true,"data":{"userId":"cuser1","name":"Ayu","role":"OWNER"}}` | 401, 403, 404, 422 |
| POST `/api/teams/{teamId}/invitations` | OWNER/ADMIN; hanya OWNER boleh mengundang OWNER | `teamId` | `{"email":"baru@example.test","role":"MEMBER"}` | 201 `{"success":true,"data":{"id":"cinvite1","email":"baru@example.test","role":"MEMBER","token":"<invitation-token>","expiresAt":"2027-01-09T00:00:00.000Z"}}` (`token` hanya dikembalikan sekali di respons ini) | 400, 401, 403, 404, 409, 422 |
| POST `/api/team-invitations/accept` | Login; email sesuai undangan | — | `{"token":"<invitation-token>"}` | 200 `{"success":true,"data":{"teamId":"cteam1","role":"MEMBER"}}` | 400, 401, 403, 404, 422 |
| PATCH `/api/teams/{teamId}/members/{userId}` | Tim admin; batas OWNER berlaku | `teamId`, `userId` | `{"role":"ADMIN"}` | 200 `{"success":true,"data":{"userId":"cuser2","role":"ADMIN"}}` | 400, 401, 403, 404, 422 |
| DELETE `/api/teams/{teamId}/members/{userId}` | Tim admin; batas OWNER berlaku | `teamId`, `userId` | — | 200 `{"success":true,"data":{"removed":true}}` | 400, 401, 403, 404, 422 |

PRD juga menyebut nonaktifkan anggota. Karena `User.status` bersifat global dan role global belum dimodelkan, endpoint penonaktifan akun tidak ditetapkan sebelum otorisasi global disepakati. Penghapusan keanggotaan di atas tidak menonaktifkan akun.

## Keputusan Terbuka / Catatan Tiket #16–#17

1. **Role global vs keanggotaan:** PRD menyebut Admin/Lead dan Member secara global, tetapi `User` tidak memiliki role global. `TeamRole` dan `ProjectRole` (`OWNER`, `ADMIN`, `MEMBER`) berlaku dalam masing-masing keanggotaan; `ConversationMemberRole` berbeda lagi. Representasi admin global, aturan lintas resource, hak assignee, dan apakah Viewer diperlukan ditunda ke #17. Jangan menyamakan admin satu tim dengan admin seluruh aplikasi.
2. **Refresh token — diputuskan dan diimplementasikan pada #16:** refresh token Bearer disimpan sebagai hash SHA-256 pada model `RefreshToken`/tabel `refresh_tokens`, dikelompokkan per `familyId`, dirotasi pada setiap refresh, dan dicabut per family saat logout, pemakaian ulang, akun tidak aktif, atau ganti password. Masa berlaku mengikuti `JWT_REFRESH_EXPIRES_IN` (default `30d`). Migrasi `20270103000000_add_refresh_tokens` menambahkan tabel dan relasi cascade ke `User`. Rotasi/replay/logout diuji melalui integration test pada database test terpisah.
3. **`sanitizeBigInt`:** helper saat ini mengubah `bigint` menjadi JavaScript `Number`, bukan string; angka di luar rentang integer aman berisiko kehilangan presisi. ID skema saat ini bertipe string, sedangkan `File.size` bertipe `BigInt`. Batas upload 10 MB aman untuk `Number`, sehingga `size` pada respons #21 diserialisasi sebagai number. Kontrak BigInt umum di luar batas upload masih perlu diputuskan sebelum menerima nilai besar.
4. **Web dan Flutter:** #16 menggunakan envelope JSON proyek dan Bearer access/refresh token untuk kedua klien, dengan masa berlaku 15 menit/30 hari. Integrasi cookie/session Auth.js, strategi penyimpanan token di klien, dan CSRF bila cookie digunakan masih perlu diputuskan.
5. **Kebijakan lain:** registrasi undangan dan integrasi Auth.js catch-all masih placeholder; cakupan anggota proyek yang berasal dari tim belum diotomatiskan; status proyek belum ada pada skema; pagination memakai halaman (`page`/`limit`), bukan cursor. Allowlist upload #21 dan aturan OWNER terakhir sudah ditetapkan pada bagian terkait. Setiap perubahan endpoint wajib memperbarui `doc/API_CONTRACT.md` dan Postman collection `doc/niskala-api.postman_collection.json`.
