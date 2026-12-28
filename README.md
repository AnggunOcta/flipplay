# FlipPlay — Platform Katalog & Eksplorasi Hiburan Digital (Modul 1–6)

**FlipPlay** adalah aplikasi web dan REST API terpadu dalam satu proyek Laravel yang menggabungkan halaman web statis-interaktif, eksplorasi katalog media publik & lokal, autentikasi JWT berbasis peran (*Role-Based Access Control*), pengelolaan konten creator dengan unggah gambar sampul, serta simulasi PHP OOP di terminal.

---

## 1. Deskripsi Singkat Proyek

### Tujuan & Jenis Konten
FlipPlay menyediakan katalog hiburan digital lintas format — meliputi **Movie**, **Series**, **Music**, **Novel**, dan **Komik** — sekaligus pencarian tayangan anime/acara secara *real-time* dari API publik TVMaze dalam satu antarmuka yang sama.

### Peran Pengguna
- **Tamu (Belum Login):** Dapat membuka landing page, melihat **Konten Terbaru** dari database Laravel, menjelajahi **The Vibe Grid** (hasil gabungan TVMaze dan katalog Laravel), mencari judul, memfilter tipe maupun Aura, dan melihat detail media lokal. Tidak dapat menyimpan koleksi atau membuka Creator Studio.
- **User (`role: user`):** Memiliki seluruh akses tamu, ditambah fitur **Koleksi Saya** (menambah, melihat, dan menghapus media lokal pada daftar koleksi pribadi). Registrasi publik selalu menghasilkan role `user`.
- **Creator (`role: creator`):** Memiliki seluruh akses `user`, ditambah akses ke **Creator Studio** (`creator.html`) untuk menambah, mengubah, menghapus konten katalog, serta mengunggah dan mengganti gambar *cover*/*thumbnail*.

### Arsitektur & Kontribusi Modul 1–6
Semua modul berjalan dalam satu repositori dan dilayani dari satu server Laravel:
- **Frontend (`public/flipplay/`):** HTML5 semantik, Tailwind CSS (`output.css`), dan JavaScript modular (ES Modules) dengan base URL API relatif `/api`.
- **API Publik Eksternal (TVMaze):** Mengambil data tayangan langsung dari `https://api.tvmaze.com/search/shows` tanpa pernah mengirimkan token JWT aplikasi.
- **Backend Laravel (`app/`, `routes/api.php`, `database/`):** REST API menggunakan **Laravel 13**, **JWT Auth (`php-open-source-saver/jwt-auth`)** dengan validasi `token_version`, middleware `role:creator` & `token.version`, Form Request validation, API Resource (`MediaResource`, `UserResource`), dan penyimpanan file di disk `public`.
- **Simulasi PHP OOP Terminal (`cli/flipplay/`):** Implementasi OOP murni yang tetap berjalan mandiri via PHP CLI tanpa server Laravel maupun database.

| Modul | Kontribusi Utama pada Proyek |
| :--- | :--- |
| **Modul 1** | Landing page FlipPlay (`public/flipplay/index.html`) berisi navbar, hero dengan tombol **Ayo jelajahi Sekarang**, katalog 4 layanan, dan footer. |
| **Modul 2** | **The Vibe Grid** (`public/flipplay/vibe-grid.html` & `script.js`) dengan pencarian langsung, filter **Semua Aura**, **High Energy**, **Melancholy**, **Binge Mode**, serta integrasi TVMaze API. |
| **Modul 3** | Simulasi PHP OOP di `cli/flipplay/` (`index.php`, `Models/Media.php`, `Movie.php`, `Series.php`, `User.php`, `Services/Library.php`) memakai namespace, inheritance, type hinting, dan `readline()`. |
| **Modul 4** | REST API Laravel untuk katalog media (`GET/POST/PUT/PATCH/DELETE /api/media*`), relasi *many-to-many* `media_user`, dan endpoint koleksi pengguna (`/api/users/{user}/collection*`). |
| **Modul 5** | Autentikasi JWT (`register`, `login`, `me`, `logout`), `token_version` untuk sesi aktif tunggal & pencabutan token, serta pembatasan akses pemilik koleksi dan role `creator`. |
| **Modul 6** | Antarmuka autentikasi (`login.html`, `register.html`), **Creator Studio** (`creator.html`) dengan upload *cover* `FormData`, tampilan **Konten Terbaru** di Home, filter tipe + tombol **Detail** / **+ Koleksi** di The Vibe Grid, serta penanganan sesi kedaluwarsa (`401`). |

---

## 2. Instalasi, Konfigurasi, dan Cara Menjalankan

### Prasyarat
- **PHP `^8.3`** (CLI aktif) dengan ekstensi standar Laravel serta driver database (`pdo_sqlite` atau `pdo_mysql`), `fileinfo`, `mbstring`, `openssl`, `json`, `ctype`, `tokenizer`.
- **Composer** (mengacu pada [`composer.json`](composer.json) dan [`composer.lock`](composer.lock) dengan paket `laravel/framework` `^13.17` dan `php-open-source-saver/jwt-auth` `^2.10`).
- **Database:** SQLite (paling praktis untuk lokal) atau MySQL.
- **Koneksi Internet:** Diperlukan oleh The Vibe Grid untuk mengambil hasil tayangan dari API publik TVMaze.
- **Node.js / npm (Opsional):** Hanya diperlukan jika Anda mengubah class HTML/JS dan perlu membangun ulang CSS Tailwind (`npm install` lalu `npm run build` / Tailwind CLI). Tidak diperlukan untuk sekadar menjalankan server web atau API Laravel.

### A. Setup Pertama Kali (Instalasi Baru)

Jalankan perintah berikut di **PowerShell** (dari folder tempat Anda ingin menyimpan proyek):

```powershell
# 1. Clone repositori (atau ekstrak arsip proyek), lalu masuk ke folder yang memuat file artisan
git clone https://github.com/AnggunOcta/flipplay.git
cd flipplay

# 2. Instal dependensi PHP sesuai composer.lock
composer install

# 3. Salin .env.example menjadi .env HANYA jika file .env belum ada
if (-not (Test-Path .env)) { Copy-Item .env.example .env }

# 4. Generate APP_KEY dan JWT_SECRET HANYA jika nilainya di .env masih kosong
php artisan key:generate
php artisan jwt:secret
```

Selanjutnya atur konfigurasi dasar di `.env`:
- Pastikan `APP_URL=http://127.0.0.1:8000` (atau sesuai port yang dipakai) dan `FILESYSTEM_DISK=public`.
- **Jika memakai SQLite (default di `.env.example`):**
  Pastikan `DB_CONNECTION=sqlite`, lalu buat berkas kosong **hanya jika belum ada** agar tidak menimpa database lama:
  ```powershell
  if (-not (Test-Path database\database.sqlite)) { New-Item -ItemType File -Path database\database.sqlite | Out-Null }
  ```
- **Alternatif jika memakai MySQL:**
  Ubah baris database di `.env`:
  ```env
  DB_CONNECTION=mysql
  DB_HOST=127.0.0.1
  DB_PORT=3306
  DB_DATABASE=flipplay_db
  DB_USERNAME=root
  DB_PASSWORD=
  ```
  *(Pastikan database `flipplay_db` sudah dibuat di MySQL sebelum migrasi.)*

Jalankan migrasi, seeder akun demo, symbolic link storage, lalu nyalakan server:

```powershell
# 5. Jalankan migrasi skema & seeder akun demo pada database lokal
php artisan migrate --seed

# 6. Buat symbolic link public/storage (jika belum ada) agar cover upload bisa diakses lewat /storage/...
if (-not (Test-Path public\storage)) { php artisan storage:link }

# 7. Jalankan server Laravel (melayani API dan frontend sekaligus)
php artisan serve
```

### B. Menjalankan Ulang Proyek yang Sudah Terpasang
Jika proyek sudah pernah dikonfigurasi (`vendor/`, `.env`, kunci, migrasi, dan `public/storage` sudah tersedia), **jangan ulangi** `key:generate`, `jwt:secret`, atau pembuatan ulang database. Cukup jalankan:

```powershell
cd D:\FlipplayWeb\flipplay
php artisan serve
```

Frontend dilayani langsung oleh server Laravel yang sama dengan base URL API relatif `/api` ([`public/flipplay/config.js`](public/flipplay/config.js)), sehingga tidak perlu menjalankan server frontend kedua.

### C. Alamat Halaman Web (Port Default `8000`)
- **Landing Page (Home + Konten Terbaru):** <http://127.0.0.1:8000/flipplay/index.html>
- **The Vibe Grid (TVMaze + Katalog Laravel + Koleksi Saya):** <http://127.0.0.1:8000/flipplay/vibe-grid.html>
- **Masuk:** <http://127.0.0.1:8000/flipplay/login.html>
- **Daftar Akun:** <http://127.0.0.1:8000/flipplay/register.html>
- **Creator Studio (khusus `creator`):** <http://127.0.0.1:8000/flipplay/creator.html>

> Jika menjalankan `php artisan serve --port=8080`, ganti `:8000` pada tautan di atas dengan `:8080` dan sesuaikan `APP_URL` di `.env` agar `thumbnail_url` dari API mengarah ke port yang sama.

### D. Menjalankan Simulasi CLI (Modul 3)
Buka terminal kedua di folder yang memuat `artisan` (server Laravel tidak perlu menyala untuk simulasi ini):

```powershell
php cli/flipplay/index.php
```

Contoh alur uji interaktif di terminal:
1. Pada `Masukkan nama pengguna:` ketik nama Anda (mis. `Budi`), lalu tekan `Enter`.
2. Pada `Apakah ingin menambahkan Movie baru ke library? (y/n):` ketik `n`, lalu tekan `Enter`.
3. Pada `Ketik judul media yang ingin dicari:` ketik `Suzume`, lalu tekan `Enter` untuk melihat detailnya.
4. Pada `Tambahkan 'Suzume' ke koleksi milikmu? (y/n):` ketik `y`, lalu tekan `Enter` untuk melihat `Suzume` tampil di koleksi pengguna.

### E. Akun Demo Lokal
`php artisan migrate --seed` (atau `php artisan db:seed`) menjalankan `CreatorSeeder` dan `DemoUserSeeder` untuk membuat akun contoh khusus pengembangan/pengujian lokal. Seeder memeriksa email terlebih dahulu sehingga **tidak menimpa** password atau role akun lama yang sudah ada.

| Role | Email | Password |
| :--- | :--- | :--- |
| `user` | `user@flipplay.com` | `User1234!` |
| `creator` | `creator@flipplay.com` | `Creator123!` |

### F. Pengujian API di Postman & Pengujian Otomatis
1. **Postman Collection:**
   - Buka Postman, pilih **Import**, lalu pilih [`docs/FlipPlay_API.postman_collection.json`](docs/FlipPlay_API.postman_collection.json).
   - Pada tab **Variables** koleksi, pastikan `base_url` bernilai `http://127.0.0.1:8000/api` (sesuaikan jika memakai port lain).
   - Jalankan request **Login User Demo** atau **Login Creator Demo** di folder **1. Auth** — skrip *Tests* di dalamnya otomatis menyimpan `access_token` ke variabel `{{token}}` dan `user.id` ke `{{user_id}}`.
   - Request terlindungi akan mengirim header `Authorization: Bearer {{token}}`.
2. **Pemeriksaan Rute & PHPUnit (Lingkungan Uji Terisolasi):**
   Sesuai [`phpunit.xml`](phpunit.xml), `php artisan test` otomatis memakai database SQLite `:memory:` sehingga tidak menyentuh database lokal Anda:
   ```powershell
   php artisan route:list --path=api
   php artisan test
   ```

---

## 3. Daftar Fitur dan Cara Menggunakannya

### Panduan Fitur Aplikasi

| Fitur | Hak akses | Langkah penggunaan | Hasil yang diharapkan |
| :--- | :--- | :--- | :--- |
| **Landing Page & Navigasi ke The Vibe Grid** | Tamu, `user`, `creator` | 1. Buka `http://127.0.0.1:8000/flipplay/index.html`.<br>2. Gulir untuk melihat **Katalog Layanan** (4 kartu) dan **Konten Terbaru** dari API Laravel.<br>3. Klik tombol **Ayo jelajahi Sekarang** (atau menu **ayo jelajahi**).<br>4. Klik **Home** di navbar untuk kembali. | Halaman biru-putih tampil rapi; 4 konten terbaru Laravel muncul otomatis; klik tombol mengarah ke `vibe-grid.html` dan **Home** kembali ke `index.html`. |
| **Pencarian Judul, Filter Tipe & Aura (TVMaze + Laravel)** | Tamu, `user`, `creator` | 1. Buka `vibe-grid.html`.<br>2. Ketik judul pada kolom **Cari judul anime secara real-time...**.<br>3. Klik tombol Aura (**Semua Aura**, **High Energy**, **Melancholy**, **Binge Mode**) dan/atau tombol tipe (**Semua Tipe**, **Movie**, **Series**, **Music**, **Novel**, **Komik**). | Grid menampilkan hasil gabungan katalog Laravel (dengan cover jika ada, diprioritaskan jika judul sama) dan TVMaze tanpa duplikat; pencarian dan filter Aura/tipe bekerja bersamaan. |
| **Registrasi, Login, Verifikasi Sesi, Role & Logout** | Tamu (daftar/masuk), `user`/`creator` (sesi & keluar) | 1. Buka `register.html`, isi **Nama Lengkap**, **Email**, **Password** (min. 8 karakter), lalu klik **Daftar Akun**.<br>2. Di `login.html`, isi kredensial (atau klik **Isi** pada Akun Demo) lalu klik **Masuk**.<br>3. Periksa menu navbar saat membuka `index.html`.<br>4. Klik **Keluar** untuk mengakhiri sesi. | Akun baru otomatis ber-role `user`. Saat login, navbar memverifikasi sesi ke `GET /api/me`, menampilkan nama & role, **Koleksi Saya**, serta **Creator Studio** (khusus `creator`). Jika token invalid/kedaluwarsa (`401`), sesi dibersihkan dan pengguna diarahkan ke `login.html?reason=expired` dengan pesan jelas. Klik **Keluar** memanggil `POST /api/auth/logout` dan mencabut token di server. |
| **Detail Media Lokal & Koleksi Saya** | Detail: Semua;<br>Koleksi: `user`, `creator` (pemilik) | 1. Di `vibe-grid.html`, cari kartu dari katalog Laravel yang memiliki tombol **Detail** dan **+ Koleksi**.<br>2. Klik **Detail** untuk melihat deskripsi, tahun rilis, dan tautan cover.<br>3. Login terlebih dahulu, lalu klik **+ Koleksi** (atau **✓ Di Koleksi** / **Hapus dari Koleksi** di modal) untuk menambah atau menghapus.<br>4. Buka tab atau menu **Koleksi Saya**. | Modal menampilkan detail lengkap media Laravel. Koleksi tersimpan per akun di database; tab **Koleksi Saya** menampilkan daftar tersimpan; item dari TVMaze sengaja tidak memiliki tombol **Detail**/**+ Koleksi** karena tidak disimpan ke database lokal. |
| **Creator Studio (CRUD & Unggah Cover)** | Khusus `creator` | 1. Login sebagai `creator@flipplay.com`, lalu klik **Creator Studio** di navbar (`creator.html`).<br>2. Isi **Judul Konten**, pilih **Tipe Media**, isi **Genre**, **Tahun Rilis**, **Deskripsi**, dan pilih file **Cover / Thumbnail** (`JPG`/`JPEG`/`PNG`/`WEBP`, maks `2 MB`), lalu klik **Simpan Konten**.<br>3. Untuk mengubah, klik **Edit** pada daftar konten, ubah data atau pilih cover baru, lalu klik **Perbarui Konten**.<br>4. Untuk menghapus, klik **Hapus** lalu konfirmasi.<br>5. Buka `index.html` atau kembali ke Home. | Tamu atau role `user` yang membuka `creator.html` langsung dialihkan ke `login.html`. Input tidak valid menampilkan error `422` per field. Konten baru/terbaru langsung muncul di daftar Studio, **Konten Terbaru** di `index.html`, dan **The Vibe Grid** beserta URL cover `/storage/thumbnails/...`. |
| **Simulasi Terminal PHP OOP & REST API** | Lokal via CLI / HTTP Client | 1. Jalankan `php cli/flipplay/index.php` di terminal untuk demo OOP Modul 3.<br>2. Gunakan Postman (`docs/FlipPlay_API.postman_collection.json`) atau aplikasi untuk memanggil endpoint REST API. | Simulasi CLI dapat mencari `Suzume`, menampilkan detail, dan menambahkannya ke koleksi OOP di memori. REST API melayani autentikasi JWT, katalog publik, Creator Studio, dan koleksi pengguna. |

---

### Ringkasan Endpoint REST API

Dokumentasi lengkap format request, respons sukses, dan contoh error tersedia di [`API.md`](API.md).

| Method | Endpoint | Auth | Role | Deskripsi |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Tidak | Publik | Registrasi pengguna baru (role selalu `user`) |
| `POST` | `/api/auth/login` | Tidak | Publik | Login dan mengembalikan JWT `access_token` |
| `GET` | `/api/me` | Ya (Bearer) | `user`, `creator` | Memeriksa sesi aktif dan mengembalikan profil pengguna |
| `GET` | `/api/auth/me` | Ya (Bearer) | `user`, `creator` | Alias kompatibilitas untuk profil pengguna aktif |
| `POST` | `/api/auth/logout` | Ya (Bearer) | `user`, `creator` | Membatalkan sesi di server (`token_version` & blacklist) |
| `GET` | `/api/media` | Tidak | Publik | Daftar media paginasi (`?page=`, `?search=`, `?type=`) |
| `GET` | `/api/media/{media}` | Tidak | Publik | Detail satu media beserta `collected_by` & `thumbnail_url` |
| `POST` | `/api/creator/media` | Ya (Bearer) | `creator` | Tambah media baru + upload `thumbnail` (`FormData`) |
| `PUT` / `PATCH` | `/api/creator/media/{media}` | Ya (Bearer) | `creator` | Ubah media (`POST` + `_method=PATCH` saat mengirim file) |
| `DELETE` | `/api/creator/media/{media}` | Ya (Bearer) | `creator` | Hapus media beserta file thumbnail terkait |
| `POST` | `/api/media` | Ya (Bearer) | `creator` | Alias terlindungi Modul 4 untuk tambah media |
| `PUT` / `PATCH` | `/api/media/{media}` | Ya (Bearer) | `creator` | Alias terlindungi Modul 4 untuk ubah media |
| `DELETE` | `/api/media/{media}` | Ya (Bearer) | `creator` | Alias terlindungi Modul 4 untuk hapus media |
| `GET` | `/api/users/{user}/collection` | Ya (Bearer) | Owner | Melihat daftar koleksi milik pengguna sendiri |
| `POST` | `/api/users/{user}/collection` | Ya (Bearer) | Owner | Menambahkan `media_id` ke koleksi pengguna sendiri |
| `DELETE` | `/api/users/{user}/collection/{media}` | Ya (Bearer) | Owner | Menghapus media dari koleksi pengguna sendiri |

---

### Solusi Singkat Masalah Umum

- **Gambar cover tidak tampil (404 / ikon rusak):**
  Pastikan tautan `public/storage` sudah dibuat (`php artisan storage:link`), `FILESYSTEM_DISK=public`, dan `APP_URL` di `.env` cocok dengan host/port server Laravel yang sedang berjalan (mis. `http://127.0.0.1:8000`).
- **Muncul error `401 Unauthorized` / diarahkan ke halaman Masuk:**
  Token JWT mungkin sudah kedaluwarsa, sudah logout, atau akun yang sama baru saja login dari sesi/browser lain (karena kebijakan `token_version`). Masuk kembali melalui `login.html` untuk memperoleh token baru.
- **Muncul error `403 Forbidden`:**
  Akun yang dipakai ber-role `user` tetapi mencoba membuka Creator Studio / endpoint `/api/creator/media`, atau mencoba mengakses koleksi user lain (`/api/users/{user}/collection`). Gunakan akun `creator` untuk Studio dan pastikan `user_id` di URL sesuai dengan akun yang sedang login.
- **Muncul error `422 Unprocessable Entity`:**
  Periksa pesan di bawah setiap kolom: pastikan kolom wajib (`title`, `type`, `genre`) terisi, judul belum dipakai media lain, tahun rilis antara `1900`–`2030`, dan file gambar berformat `jpg`/`jpeg`/`png`/`webp` dengan ukuran maksimal `2048 KB` (`2 MB`).
- **Koneksi API bermasalah saat membuka halaman:**
  Pastikan server Laravel aktif (`php artisan serve`) dan halaman dibuka melalui `http://127.0.0.1:8000/flipplay/index.html` (bukan langsung lewat `file://`). Jika hasil katalog TVMaze gagal dimuat sementara katalog lokal tetap tampil, periksa koneksi internet Anda.
