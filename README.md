# FlipPlay — Platform Hiburan Digital (Modul 1–6)

**FlipPlay** adalah aplikasi web dan API terpadu dalam satu proyek Laravel yang menggabungkan:
- **Modul 1 & 2**: Landing page (`public/flipplay/index.html`) dan **The Vibe Grid** (`public/flipplay/vibe-grid.html`) dengan pencarian real-time, filter Aura (`Semua Aura`, `High Energy`, `Melancholy`, `Binge Mode`), filter tipe media, dan integrasi API publik TVMaze.
- **Modul 3**: Simulasi PHP OOP murni di terminal (`cli/flipplay/index.php`) tanpa ketergantungan server Laravel atau database.
- **Modul 4**: REST API katalog media (`MediaController`, `UserController`, `MediaResource`, `UserResource`), relasi `media_user`, dan koleksi pengguna.
- **Modul 5 & 6**: Autentikasi JWT (`php-open-source-saver/jwt-auth`) dengan `token_version`, RBAC (`user` & `creator`), Creator Studio dengan upload cover `FormData`, halaman Masuk/Daftar/Studio, serta sinkronisasi katalog Laravel dan Koleksi Saya di frontend.

---

## Struktur Proyek

```text
flipplay/
├── app/
│   ├── Http/
│   │   ├── Controllers/         # AuthController, MediaController, UserController
│   │   ├── Middleware/          # RoleMiddleware, CheckTokenVersion
│   │   ├── Requests/            # LoginRequest, RegisterRequest, StoreMediaRequest, CollectionMediaRequest
│   │   └── Resources/           # MediaResource, UserResource
│   └── Models/                  # User (JWTSubject), Media
├── cli/
│   └── flipplay/                # Simulasi PHP OOP Modul 3 (index.php, Models/, Services/)
├── config/
│   ├── auth.php                 # Guard api -> jwt
│   ├── cors.php                 # Konfigurasi CORS
│   └── jwt.php                  # Konfigurasi JWT Auth
├── database/
│   ├── migrations/              # users, media, media_user, role, thumbnail_path, token_version
│   └── seeders/                 # DatabaseSeeder, CreatorSeeder, DemoUserSeeder
├── docs/
│   └── FlipPlay_API.postman_collection.json
├── public/
│   └── flipplay/                # Frontend aktif satu-server (HTML, Tailwind output.css, ES Modules)
│       ├── index.html
│       ├── vibe-grid.html
│       ├── login.html
│       ├── register.html
│       ├── creator.html
│       ├── config.js            # API_BASE_URL relatif (/api)
│       ├── script.js            # Logika The Vibe Grid (TVMaze + Laravel + Koleksi)
│       └── js/                  # api.js, auth.js, cards.js, home.js, login.js, register.js, creator.js
├── routes/api.php
├── API.md
└── README.md
```

---

## Instalasi & Menjalankan Aplikasi (Satu Server)

1. **Install dependency PHP**
   ```bash
   composer install
   ```
   *(Paket JWT `php-open-source-saver/jwt-auth` sudah terdaftar di `composer.json` dan `composer.lock`.)*

2. **Siapkan environment lokal**
   ```bash
   cp .env.example .env
   php artisan key:generate
   php artisan jwt:secret
   ```
   Jika memakai SQLite lokal, buat berkas `database/database.sqlite` terlebih dahulu (atau atur koneksi MySQL di `.env`).

3. **Jalankan migrasi dan seeder**
   ```bash
   php artisan migrate --seed
   ```

4. **Buat symbolic link storage publik** (wajib agar cover unggahan creator dapat dibuka lewat `/storage/thumbnails/...`)
   ```bash
   php artisan storage:link
   ```

5. **Jalankan server Laravel (Backend + Frontend sekaligus)**
   ```bash
   php artisan serve
   ```
   Frontend berkomunikasi dengan API menggunakan URL relatif `/api` sehingga tidak memerlukan server frontend kedua.

---

## Alamat Halaman Web

- **Landing Page (Modul 1 + Konten Terbaru API):** `http://127.0.0.1:8000/flipplay/index.html`
- **The Vibe Grid (TVMaze + Katalog Laravel + Koleksi):** `http://127.0.0.1:8000/flipplay/vibe-grid.html`
- **Masuk:** `http://127.0.0.1:8000/flipplay/login.html`
- **Daftar:** `http://127.0.0.1:8000/flipplay/register.html`
- **Creator Studio (khusus `creator`):** `http://127.0.0.1:8000/flipplay/creator.html`

---

## Akun Demo (Khusus Lokal & Pengujian)

`php artisan db:seed` (`CreatorSeeder` & `DemoUserSeeder`) menyiapkan akun demo berikut jika email belum ada di database (tanpa mengubah password/role akun yang sudah terdaftar):

| Role | Email | Password |
| :--- | :--- | :--- |
| `user` | `user@flipplay.com` | `User1234!` |
| `creator` | `creator@flipplay.com` | `Creator123!` |

Registrasi publik lewat `POST /api/auth/register` selalu membuat akun dengan role `user`.

---

## Menjalankan Simulasi CLI (Modul 3)

Simulasi PHP OOP murni tetap berjalan mandiri tanpa server Laravel maupun database:

```bash
php cli/flipplay/index.php
```

---

## Ringkasan Endpoint API

Dokumentasi detail request/response dan contoh error tersedia di [`API.md`](API.md) serta koleksi Postman di [`docs/FlipPlay_API.postman_collection.json`](docs/FlipPlay_API.postman_collection.json).

| Method | Endpoint | Auth | Role | Deskripsi |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Tidak | Publik | Registrasi pengguna baru (role selalu `user`) |
| `POST` | `/api/auth/login` | Tidak | Publik | Login dan menghasilkan JWT (`access_token`) |
| `GET` | `/api/me` | Ya (Bearer) | `user`, `creator` | Mengambil profil pengguna aktif (`token.version` tervalidasi) |
| `GET` | `/api/auth/me` | Ya (Bearer) | `user`, `creator` | Alias kompatibilitas untuk profil pengguna aktif |
| `POST` | `/api/auth/logout` | Ya (Bearer) | `user`, `creator` | Logout dan menaikkan `token_version` serta mem-blacklist token |
| `GET` | `/api/media` | Tidak | Publik | Daftar media dengan pagination, `?search=`, dan `?type=` |
| `GET` | `/api/media/{media}` | Tidak | Publik | Detail media beserta relasi `collected_by` dan `thumbnail_url` |
| `POST` | `/api/creator/media` | Ya (Bearer) | `creator` | Tambah media baru (mendukung upload `thumbnail` via `FormData`) |
| `PUT` / `PATCH` | `/api/creator/media/{media}` | Ya (Bearer) | `creator` | Ubah media (`POST` + `_method=PATCH` untuk upload `FormData`) |
| `DELETE` | `/api/creator/media/{media}` | Ya (Bearer) | `creator` | Hapus media beserta file cover terkait |
| `POST` | `/api/media` | Ya (Bearer) | `creator` | Alias kompatibilitas Modul 4 untuk tambah media (terlindungi) |
| `PUT` / `PATCH` | `/api/media/{media}` | Ya (Bearer) | `creator` | Alias kompatibilitas Modul 4 untuk ubah media (terlindungi) |
| `DELETE` | `/api/media/{media}` | Ya (Bearer) | `creator` | Alias kompatibilitas Modul 4 untuk hapus media (terlindungi) |
| `GET` | `/api/users/{user}/collection` | Ya (Bearer) | Owner (`user`/`creator`) | Lihat daftar koleksi milik pengguna sendiri |
| `POST` | `/api/users/{user}/collection` | Ya (Bearer) | Owner (`user`/`creator`) | Tambah media ke koleksi pengguna sendiri |
| `DELETE` | `/api/users/{user}/collection/{media}` | Ya (Bearer) | Owner (`user`/`creator`) | Hapus media dari koleksi pengguna sendiri |

---

## Pengujian Otomatis

```bash
php artisan test
```
