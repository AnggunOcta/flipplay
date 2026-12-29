# FlipPlay — Platform Katalog & Eksplorasi Hiburan Digital (Modul 1–6)

**FlipPlay** adalah aplikasi web dan REST API terintegrasi hasil pengerjaan praktikum Pemrograman Web **Modul 1 sampai Modul 6**. Repositori ini dipisahkan menjadi dua direktori utama — **`Backend-Flipplay/`** (Laravel 13 REST API, JWT Auth, Upload Storage, dan Simulasi PHP OOP Modul 3) dan **`Frontend-Flipplay/`** (HTML5, Tailwind CSS, dan JavaScript ES Modules) — yang saling terhubung melalui konfigurasi terpusat dan CORS.

---

## 1. Deskripsi Singkat Proyek

### Tujuan & Jenis Konten
FlipPlay menyediakan katalog hiburan digital lintas format (**Movie**, **Series**, **Music**, **Novel**, dan **Komik**) yang memadukan katalog lokal dari database Laravel dan pencarian tayangan *real-time* dari API publik TVMaze dalam satu halaman eksplorasi (**The Vibe Grid**).

### Teknologi yang Digunakan
- **Backend (`Backend-Flipplay/`):** PHP `^8.3`, Laravel `^13.17` (`13.44.1`), `php-open-source-saver/jwt-auth` (`^2.10`), SQLite / MySQL, Eloquent ORM, Form Request Validation, API Resource, dan PHPUnit `^12.5`.
- **Frontend (`Frontend-Flipplay/`):** HTML5 semantik, Tailwind CSS (`output.css`), dan Vanilla JavaScript (ES Modules + `apiFetch()` terpusat melalui `config.js`).
- **API Eksternal:** TVMaze API (`https://api.tvmaze.com/search/shows`) tanpa pernah menerima token JWT aplikasi.
- **CLI OOP (Modul 3):** PHP CLI murni di `Backend-Flipplay/cli/flipplay/`.

### Penjelasan Modul 1 sampai Modul 6
| Modul | Kontribusi Utama pada Proyek |
| :--- | :--- |
| **Modul 1** | Landing page FlipPlay (`Frontend-Flipplay/index.html`) dengan navbar, hero section beserta tombol **Ayo jelajahi Sekarang**, katalog 4 layanan, dan footer. |
| **Modul 2** | **The Vibe Grid** (`Frontend-Flipplay/vibe-grid.html` & `script.js`) dengan pencarian real-time, filter **Semua Aura**, **High Energy**, **Melancholy**, **Binge Mode**, serta Fetch API TVMaze. |
| **Modul 3** | Simulasi PHP OOP murni di terminal (`Backend-Flipplay/cli/flipplay/`) menggunakan namespace, inheritance (`Media` → `Movie` & `Series`), `User`, `Library`, type hinting, dan `readline()`. |
| **Modul 4** | REST API Laravel katalog media (`GET/POST/PUT/PATCH/DELETE /api/media*`), relasi *many-to-many* `media_user`, serta endpoint koleksi pengguna (`/api/users/{user}/collection*`). |
| **Modul 5** | Autentikasi JWT (`register`, `login`, `me`, `logout`), `token_version` untuk sesi aktif tunggal & pencabutan token, middleware `token.version` & `role:creator`, serta pembatasan akses pemilik koleksi. |
| **Modul 6** | Halaman **Masuk** (`login.html`), **Daftar** (`register.html`), dan **Creator Studio** (`creator.html`) dengan upload *cover* `FormData`, bagian **Konten Terbaru** di Home, filter tipe + modal **Detail** / **+ Koleksi** di The Vibe Grid, serta penanganan sesi kedaluwarsa (`401`). |

---

## 2. Struktur Folder Terbaru

```text
flipplay/
├── Backend-Flipplay/                         # Backend Laravel REST API & Simulasi PHP OOP
│   ├── app/
│   │   ├── Http/
│   │   │   ├── Controllers/                  # AuthController, MediaController, UserController
│   │   │   ├── Middleware/                   # CheckTokenVersion, RoleMiddleware
│   │   │   ├── Requests/                     # LoginRequest, RegisterRequest, StoreMediaRequest, CollectionMediaRequest
│   │   │   └── Resources/                    # MediaResource, UserResource
│   │   └── Models/                           # User (JWTSubject), Media
│   ├── bootstrap/                            # Bootstrap Laravel & alias middleware (app.php)
│   ├── cli/
│   │   └── flipplay/                         # Simulasi PHP OOP Modul 3 (index.php, Models/, Services/)
│   ├── config/                               # auth.php (guard jwt), cors.php, filesystems.php, jwt.php, dll.
│   ├── database/
│   │   ├── migrations/                       # Skema users, media, media_user, role, thumbnail_path, token_version
│   │   └── seeders/                          # DatabaseSeeder, CreatorSeeder, DemoUserSeeder
│   ├── docs/
│   │   └── FlipPlay_API.postman_collection.json
│   ├── public/                               # Entry point backend Laravel (index.php, .htaccess, symlink storage)
│   ├── resources/                            # Aset & view bawaan Laravel
│   ├── routes/                               # api.php, web.php, console.php
│   ├── storage/                              # File log, cache, dan upload cover (app/public/thumbnails)
│   ├── tests/                                # Feature & Unit tests (FlipPlayDemoFlowTest, JwtTokenVersionTest)
│   ├── .env.example                          # Template environment backend
│   ├── API.md                                # Dokumentasi detail endpoint REST API
│   ├── artisan
│   ├── composer.json
│   ├── composer.lock
│   ├── package.json                          # Konfigurasi Vite/Tailwind milik Laravel
│   ├── phpunit.xml
│   └── vite.config.js
├── Frontend-Flipplay/                        # Frontend HTML, Tailwind CSS & ES Modules
│   ├── index.html                            # Landing page + Konten Terbaru
│   ├── vibe-grid.html                        # The Vibe Grid (TVMaze + Laravel + Koleksi Saya)
│   ├── login.html                            # Halaman Masuk + Quick Fill akun demo
│   ├── register.html                         # Halaman Daftar akun baru (role: user)
│   ├── creator.html                          # Creator Studio (CRUD + upload cover FormData)
│   ├── config.js                             # Konfigurasi terpusat API_BASE_URL (http://127.0.0.1:8000/api)
│   ├── main.css
│   ├── output.css                            # CSS Tailwind hasil build
│   ├── script.js                             # Logika The Vibe Grid & Koleksi Saya
│   └── js/
│       ├── api.js                            # apiFetch(), 401 handler, validasi 422 per field, toast, escapeHtml
│       ├── auth.js                           # loginRequest, registerRequest, verifySession, logout, renderNavigation
│       ├── cards.js                          # Pemetaan Aura & renderer kartu bersama
│       ├── creator.js                        # Route guard creator & CRUD + FormData upload
│       ├── home.js                           # Sinkronisasi sesi /api/me & Konten Terbaru di index.html
│       ├── login.js                          # Form masuk & notifikasi redirect
│       └── register.js                       # Form pendaftaran akun
├── .gitignore                                # Aturan ignore utama untuk Backend-Flipplay & Frontend-Flipplay
└── README.md
```

---

## 3. Persyaratan & Instalasi

### Prasyarat
- **PHP `^8.3`** (CLI aktif) dengan ekstensi `pdo_sqlite` atau `pdo_mysql`, `fileinfo`, `mbstring`, `openssl`, `json`, `ctype`, `tokenizer`.
- **Composer** (mengacu pada [`Backend-Flipplay/composer.json`](Backend-Flipplay/composer.json) dan [`Backend-Flipplay/composer.lock`](Backend-Flipplay/composer.lock)).
- **Database:** SQLite (default di `.env.example`) atau MySQL.
- **Koneksi Internet:** Dibutuhkan oleh The Vibe Grid untuk mengambil data tayangan dari API publik TVMaze.
- **Node.js / npm (Opsional):** Hanya diperlukan jika Anda mengubah class HTML/JS dan ingin membangun ulang CSS Tailwind (`output.css`).

### A. Clone Repository
```powershell
git clone https://github.com/AnggunOcta/flipplay.git
cd flipplay
```

### B. Instalasi & Konfigurasi Backend (Setup Pertama Kali)
Masuk ke folder `Backend-Flipplay` dari root repository:

```powershell
cd Backend-Flipplay
composer install
```

1. **Siapkan `.env`** (salin `.env.example` **hanya jika `.env` belum ada**):
   ```powershell
   if (-not (Test-Path .env)) { Copy-Item .env.example .env }
   ```
2. **Generate `APP_KEY` dan `JWT_SECRET`** (hanya untuk instalasi baru yang nilainya di `.env` masih kosong):
   ```powershell
   php artisan key:generate
   php artisan jwt:secret
   ```
3. **Konfigurasi Database & CORS di `Backend-Flipplay/.env`:**
   - Pastikan URL dan origin frontend lokal sesuai:
     ```env
     APP_URL=http://127.0.0.1:8000
     FILESYSTEM_DISK=public
     CORS_ALLOWED_ORIGINS=http://127.0.0.1:5500,http://localhost:5500,http://127.0.0.1:8000,http://localhost:8000
     ```
   - **SQLite (disarankan untuk lokal):** Pastikan `DB_CONNECTION=sqlite`, lalu buat file kosong **hanya jika belum ada**:
     ```powershell
     if (-not (Test-Path database\database.sqlite)) { New-Item -ItemType File -Path database\database.sqlite | Out-Null }
     ```
   - **Alternatif MySQL:** Ubah di `.env` (pastikan database `flipplay_db` sudah dibuat di MySQL):
     ```env
     DB_CONNECTION=mysql
     DB_HOST=127.0.0.1
     DB_PORT=3306
     DB_DATABASE=flipplay_db
     DB_USERNAME=root
     DB_PASSWORD=
     ```
4. **Jalankan Migration & Seeder akun demo:**
   ```powershell
   php artisan migrate --seed
   ```
5. **Buat Storage Link** (wajib agar cover unggahan creator dapat diakses via `http://127.0.0.1:8000/storage/...`):
   ```powershell
   if (-not (Test-Path public\storage)) { php artisan storage:link }
   ```

---

## 4. Cara Menjalankan Aplikasi

Jalankan **Backend** dan **Frontend** pada dua terminal terpisah dari root repository (`flipplay/`):

### Terminal 1 — Menjalankan Backend Laravel (`http://127.0.0.1:8000`)
```powershell
cd Backend-Flipplay
php artisan serve
```
*(Jika belum pernah menginstal dependensi di mesin tersebut, jalankan `composer install` terlebih dahulu sebelum `php artisan serve`.)*

### Terminal 2 — Menjalankan Frontend (`http://127.0.0.1:5500`)
```powershell
cd Frontend-Flipplay
php -S 127.0.0.1:5500
```
**Alternatif VS Code Live Server:** Buka folder `Frontend-Flipplay` di VS Code (atau arahkan root Live Server ke `Frontend-Flipplay`), klik kanan `index.html`, lalu pilih **Open with Live Server**.

Frontend terhubung ke backend melalui konfigurasi terpusat [`Frontend-Flipplay/config.js`](Frontend-Flipplay/config.js) (`DEFAULT_API_BASE_URL = 'http://127.0.0.1:8000/api'`). Jika backend dijalankan di host/port berbeda, cukup ubah satu nilai di `Frontend-Flipplay/config.js` (atau `localStorage.setItem('flipplay_api_base_url', '...')`) dan pastikan origin frontend terdaftar di `CORS_ALLOWED_ORIGINS` pada `Backend-Flipplay/.env`.

### Alamat Halaman Web
- **Landing Page (Home + Konten Terbaru):** <http://127.0.0.1:5500/index.html>
- **The Vibe Grid:** <http://127.0.0.1:5500/vibe-grid.html>
- **Masuk:** <http://127.0.0.1:5500/login.html>
- **Daftar:** <http://127.0.0.1:5500/register.html>
- **Creator Studio (khusus `creator`):** <http://127.0.0.1:5500/creator.html>

### Menjalankan Simulasi PHP OOP Modul 3 (Terminal)
Dari root repository (`flipplay/`), jalankan:
```powershell
php Backend-Flipplay/cli/flipplay/index.php
```
Contoh alur uji: masukkan nama (mis. `Budi`) → ketik `n` saat ditanya tambah Movie → ketik `Suzume` untuk melihat detail → ketik `y` untuk menyimpan ke koleksi OOP.

---

## 5. Akun Demo & Pengujian

### Akun Demo Lokal
`php artisan migrate --seed` (`CreatorSeeder` & `DemoUserSeeder`) membuat akun berikut apabila belum ada di database (tidak menimpa password/role akun yang sudah terdaftar):

| Role | Email | Password |
| :--- | :--- | :--- |
| `user` | `user@flipplay.com` | `User1234!` |
| `creator` | `creator@flipplay.com` | `Creator123!` |

### Menguji dengan Postman
1. Buka Postman → **Import** → pilih [`Backend-Flipplay/docs/FlipPlay_API.postman_collection.json`](Backend-Flipplay/docs/FlipPlay_API.postman_collection.json).
2. Pastikan variabel koleksi `base_url` bernilai `http://127.0.0.1:8000/api`.
3. Jalankan **Login User Demo** atau **Login Creator Demo** di folder **1. Auth**. Skrip *Tests* otomatis mengisi `{{token}}` dan `{{user_id}}`.
4. Jalankan endpoint protected (`GET /api/me`, `Creator Studio`, `User Collection`) dengan header `Authorization: Bearer {{token}}`.

### Pengujian Otomatis Backend (Terisolasi)
Dari folder `Backend-Flipplay/`:
```powershell
php artisan route:list --path=api
php artisan test
```
*(Konfigurasi [`Backend-Flipplay/phpunit.xml`](Backend-Flipplay/phpunit.xml) memakai SQLite `:memory:`, sehingga aman tanpa menyentuh database lokal.)*

---

## 6. Daftar Fitur & Cara Menggunakannya

| Fitur | Hak akses | Langkah penggunaan | Hasil yang diharapkan |
| :--- | :--- | :--- | :--- |
| **Landing Page & Navigasi** | Tamu, `user`, `creator` | 1. Buka `http://127.0.0.1:5500/index.html`.<br>2. Lihat bagian **Katalog Layanan** dan **Konten Terbaru** dari API Laravel.<br>3. Klik **Ayo jelajahi Sekarang** atau **ayo jelajahi**, lalu klik **Home** untuk kembali. | Desain biru-putih tampil rapi; 4 media terbaru Laravel tampil beserta cover-nya; navigasi antarhalaman berjalan lancar. |
| **The Vibe Grid (TVMaze + Laravel, Search, Aura & Tipe)** | Tamu, `user`, `creator` | 1. Buka `vibe-grid.html`.<br>2. Ketik judul pada kolom pencarian.<br>3. Klik tombol Aura (**Semua Aura**, **High Energy**, **Melancholy**, **Binge Mode**) dan/atau filter tipe (**Semua Tipe**, **Movie**, **Series**, **Music**, **Novel**, **Komik**). | Grid menampilkan gabungan katalog Laravel (diprioritaskan bila judul sama) dan TVMaze tanpa duplikat; pencarian dan filter berjalan bersamaan. |
| **Registrasi, Login, Verifikasi Sesi & Logout** | Tamu / `user` / `creator` | 1. Daftar akun baru di `register.html` (otomatis `user`).<br>2. Masuk di `login.html` (atau klik **Isi** pada Akun Demo).<br>3. Cek menu navbar di `index.html`.<br>4. Klik **Keluar** untuk logout. | Navbar memverifikasi sesi via `GET /api/me`, menampilkan nama & role, **Koleksi Saya**, serta **Creator Studio** (khusus `creator`). Token invalid/kedaluwarsa (`401`) otomatis membersihkan sesi dan mengarahkan ke `login.html?reason=expired`. |
| **Detail Media & Koleksi Saya** | Detail: Semua;<br>Koleksi: `user`, `creator` (pemilik) | 1. Pada kartu katalog Laravel di `vibe-grid.html`, klik **Detail**.<br>2. Setelah login, klik **+ Koleksi** / **✓ Di Koleksi**.<br>3. Buka tab atau menu **Koleksi Saya**. | Modal detail menampilkan metadata & tautan cover backend (`http://127.0.0.1:8000/storage/...`). Koleksi tersimpan per akun; item TVMaze tidak memiliki tombol koleksi/detail lokal karena tidak masuk database. |
| **Creator Studio (CRUD & Upload Cover)** | Khusus `creator` | 1. Login sebagai `creator@flipplay.com` lalu buka `creator.html`.<br>2. Isi judul, tipe, genre, tahun, deskripsi, dan pilih file cover (`JPG`/`JPEG`/`PNG`/`WEBP`, maks `2 MB`), lalu klik **Simpan Konten**.<br>3. Gunakan tombol **Edit** dan **Hapus** pada daftar konten. | Tamu/role `user` dialihkan ke `login.html`. Input tidak valid menampilkan error `422` per field. Cover tersimpan di `Backend-Flipplay/storage/app/public/thumbnails/` dan langsung tampil di Home & The Vibe Grid. |
| **Simulasi CLI PHP OOP Modul 3** | Lokal via terminal | Jalankan `php Backend-Flipplay/cli/flipplay/index.php`, masukkan nama, cari `Suzume`, dan simpan ke koleksi. | Detail media dan daftar koleksi OOP ditampilkan di terminal tanpa server Laravel/database. |

---

## 7. Dokumentasi Endpoint REST API

Dokumentasi lengkap request/response dan contoh error tersedia di [`Backend-Flipplay/API.md`](Backend-Flipplay/API.md).

| Method | Endpoint | Auth | Role | Deskripsi |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Tidak | Publik | Registrasi pengguna baru (role selalu `user`) |
| `POST` | `/api/auth/login` | Tidak | Publik | Login dan menghasilkan JWT `access_token` |
| `GET` | `/api/me` | Ya (Bearer) | `user`, `creator` | Mengambil profil pengguna aktif (`token.version` tervalidasi) |
| `GET` | `/api/auth/me` | Ya (Bearer) | `user`, `creator` | Alias kompatibilitas untuk profil pengguna aktif |
| `POST` | `/api/auth/logout` | Ya (Bearer) | `user`, `creator` | Logout dan membatalkan token aktif di server |
| `GET` | `/api/media` | Tidak | Publik | Daftar media paginasi (`?page=`, `?search=`, `?type=`) |
| `GET` | `/api/media/{media}` | Tidak | Publik | Detail satu media beserta `collected_by` & `thumbnail_url` |
| `POST` | `/api/creator/media` | Ya (Bearer) | `creator` | Tambah media baru + upload `thumbnail` (`FormData`) |
| `PUT` / `PATCH` | `/api/creator/media/{media}` | Ya (Bearer) | `creator` | Ubah media (`POST` + `_method=PATCH` untuk upload file) |
| `DELETE` | `/api/creator/media/{media}` | Ya (Bearer) | `creator` | Hapus media beserta file cover terkait |
| `POST` | `/api/media` | Ya (Bearer) | `creator` | Alias terlindungi Modul 4 untuk tambah media |
| `PUT` / `PATCH` | `/api/media/{media}` | Ya (Bearer) | `creator` | Alias terlindungi Modul 4 untuk ubah media |
| `DELETE` | `/api/media/{media}` | Ya (Bearer) | `creator` | Alias terlindungi Modul 4 untuk hapus media |
| `GET` | `/api/users/{user}/collection` | Ya (Bearer) | Owner | Melihat daftar koleksi milik pengguna sendiri |
| `POST` | `/api/users/{user}/collection` | Ya (Bearer) | Owner | Menambahkan `media_id` ke koleksi pengguna sendiri |
| `DELETE` | `/api/users/{user}/collection/{media}` | Ya (Bearer) | Owner | Menghapus media dari koleksi pengguna sendiri |

---

## 8. Troubleshooting

- **Error CORS / gagal terhubung ke API:** Pastikan backend berjalan di `http://127.0.0.1:8000`, frontend dibuka lewat HTTP (`http://127.0.0.1:5500`, bukan `file://`), `CORS_ALLOWED_ORIGINS` di `Backend-Flipplay/.env` memuat origin frontend Anda, dan `Frontend-Flipplay/config.js` mengarah ke `http://127.0.0.1:8000/api`. Jika baru mengubah `.env`, jalankan `php artisan config:clear`.
- **Gambar cover tidak tampil (`404`):** Jalankan `php artisan storage:link` di dalam `Backend-Flipplay/`, pastikan `FILESYSTEM_DISK=public`, dan `APP_URL=http://127.0.0.1:8000` di `Backend-Flipplay/.env`.
- **Error `401 Unauthorized` / diarahkan ke `login.html?reason=expired`:** Token JWT kedaluwarsa, sudah logout, atau akun yang sama baru login di sesi lain (`token_version` berubah). Masuk ulang lewat `login.html`.
- **Error `403 Forbidden`:** Akun `user` mencoba mengakses Creator Studio atau mengakses koleksi milik `user_id` lain.
- **Error `422 Unprocessable Entity`:** Cek pesan validasi per field (kolom wajib kosong, judul sudah terdaftar, tahun di luar `1900–2030`, atau file bukan `jpg`/`jpeg`/`png`/`webp` ≤ `2048 KB`).
