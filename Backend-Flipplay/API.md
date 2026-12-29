# Dokumentasi REST API FlipPlay (Modul 4–6)

- **Base URL (Lokal)**: `http://127.0.0.1:8000/api` (dikonfigurasi terpusat di `Frontend-Flipplay/config.js` dan untuk Postman)
- **Format Respons**: JSON (`Accept: application/json`)
- **Autentikasi**: JWT Bearer Token pada header `Authorization: Bearer <access_token>`

---

## Penanganan Token & Keamanan

1. Login (`POST /api/auth/login`) menaikkan `token_version` pengguna dan menyematkan klaim `token_version` ke dalam payload JWT.
2. Middleware `auth:api` dan `token.version` memvalidasi setiap rute terlindungi (`GET /api/me`, `GET /api/auth/me`, `POST /api/auth/logout`, `/api/users/{user}/collection*`, `/api/creator/media*`, serta alias tulis `/api/media*`).
3. Jika pengguna login ulang di sesi baru atau melakukan `logout`, token lama langsung ditolak dengan HTTP `401`.
4. Registrasi umum (`POST /api/auth/register`) selalu menetapkan `role = 'user'`, meskipun payload menyertakan field `role`.
5. Frontend hanya mengirim header `Authorization: Bearer` ke endpoint FlipPlay melalui `apiFetch` dan tidak pernah mengirim JWT ke TVMaze API.

---

## Ringkasan Endpoint

| Method | Endpoint | Auth | Role | Deskripsi |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Tidak | Publik | Mendaftarkan akun baru (role selalu `user`) |
| `POST` | `/api/auth/login` | Tidak | Publik | Autentikasi dan mengembalikan JWT `access_token` |
| `GET` | `/api/me` | Ya (Bearer) | `user`, `creator` | Mengambil profil pengguna aktif |
| `GET` | `/api/auth/me` | Ya (Bearer) | `user`, `creator` | Alias kompatibilitas untuk profil pengguna aktif |
| `POST` | `/api/auth/logout` | Ya (Bearer) | `user`, `creator` | Membatalkan sesi aktif di server (`token_version` + blacklist) |
| `GET` | `/api/media` | Tidak | Publik | Daftar media (`?page=`, `?search=`, `?type=`) |
| `GET` | `/api/media/{media}` | Tidak | Publik | Detail satu media + relasi `collected_by` + `thumbnail_url` |
| `POST` | `/api/creator/media` | Ya (Bearer) | `creator` | Tambah media + upload `thumbnail` (`jpg`, `jpeg`, `png`, `webp`, maks 2048 KB) |
| `PUT` / `PATCH` | `/api/creator/media/{media}` | Ya (Bearer) | `creator` | Ubah media + ganti `thumbnail` (gunakan `POST` + `_method=PATCH` untuk `FormData`) |
| `DELETE` | `/api/creator/media/{media}` | Ya (Bearer) | `creator` | Hapus media beserta file cover terkait |
| `POST` | `/api/media` | Ya (Bearer) | `creator` | Alias terlindungi Modul 4 untuk tambah media |
| `PUT` / `PATCH` | `/api/media/{media}` | Ya (Bearer) | `creator` | Alias terlindungi Modul 4 untuk ubah media |
| `DELETE` | `/api/media/{media}` | Ya (Bearer) | `creator` | Alias terlindungi Modul 4 untuk hapus media |
| `GET` | `/api/users/{user}/collection` | Ya (Bearer) | Owner (`user`/`creator`) | Menampilkan koleksi media milik pemilik akun |
| `POST` | `/api/users/{user}/collection` | Ya (Bearer) | Owner (`user`/`creator`) | Menambahkan `media_id` ke koleksi pemilik akun |
| `DELETE` | `/api/users/{user}/collection/{media}` | Ya (Bearer) | Owner (`user`/`creator`) | Menghapus media dari koleksi pemilik akun |

---

## Contoh Request & Response

### 1. Autentikasi

#### `POST /api/auth/register`
- **Body (`application/json`)**:
  ```json
  {
    "name": "Mahasiswa Demo",
    "email": "mahasiswa@flipplay.com",
    "password": "Password123!"
  }
  ```
- **Berhasil `201 Created`**:
  ```json
  {
    "message": "User registered successfully",
    "user": {
      "id": 3,
      "name": "Mahasiswa Demo",
      "email": "mahasiswa@flipplay.com",
      "role": "user"
    }
  }
  ```
- **Gagal `422 Unprocessable Entity`**:
  ```json
  {
    "message": "The email has already been taken.",
    "errors": {
      "email": ["The email has already been taken."]
    }
  }
  ```

#### `POST /api/auth/login`
- **Body (`application/json`)**:
  ```json
  {
    "email": "creator@flipplay.com",
    "password": "Creator123!"
  }
  ```
- **Berhasil `200 OK`**:
  ```json
  {
    "access_token": "<jwt_token>",
    "token_type": "bearer",
    "user": {
      "id": 1,
      "name": "FlipPlay Creator",
      "email": "creator@flipplay.com",
      "role": "creator"
    }
  }
  ```
- **Gagal `401 Unauthorized`**:
  ```json
  {
    "message": "Email atau password salah"
  }
  ```

#### `GET /api/me` dan `GET /api/auth/me`
- **Headers**: `Authorization: Bearer <access_token>`
- **Berhasil `200 OK`**:
  ```json
  {
    "user": {
      "id": 1,
      "name": "FlipPlay Creator",
      "email": "creator@flipplay.com",
      "role": "creator"
    }
  }
  ```
- **Gagal `401 Unauthorized`**:
  ```json
  {
    "message": "Token sudah tidak berlaku."
  }
  ```

#### `POST /api/auth/logout`
- **Headers**: `Authorization: Bearer <access_token>`
- **Berhasil `200 OK`**:
  ```json
  {
    "message": "Successfully logged out"
  }
  ```

---

### 2. Media Publik

#### `GET /api/media`
- **Query Opsional**: `?page=1&search=Suzume&type=movie`
- **Berhasil `200 OK`**:
  ```json
  {
    "data": [
      {
        "id": 1,
        "title": "Suzume",
        "type": "movie",
        "genre": "Anime Fantasy",
        "release_year": 2022,
        "description": "Petualangan menutup pintu bencana.",
        "thumbnail_url": "http://127.0.0.1:8000/storage/thumbnails/example.jpg"
      }
    ],
    "links": {
      "first": "http://127.0.0.1:8000/api/media?page=1",
      "last": "http://127.0.0.1:8000/api/media?page=1",
      "prev": null,
      "next": null
    },
    "meta": {
      "current_page": 1,
      "last_page": 1,
      "per_page": 10,
      "total": 1
    }
  }
  ```

#### `GET /api/media/{media}`
- **Berhasil `200 OK`**: Mengembalikan `data` media beserta array `collected_by`.
- **Gagal `404 Not Found`**: `{ "message": "No query results for model [App\\Models\\Media] ..." }`

---

### 3. Creator Studio & Alias Tulis Modul 4 (Role `creator`)

#### `POST /api/creator/media` *(atau alias `POST /api/media`)*
- **Headers**: `Authorization: Bearer <creator_token>`, `Accept: application/json`
- **Body (`multipart/form-data`)**: `title`, `type`, `genre`, `release_year` (opsional), `description` (opsional), `thumbnail` (opsional: `jpg|jpeg|png|webp`, maks `2048` KB)
- **Berhasil `201 Created`**: Mengembalikan `data` media baru dengan `thumbnail_url`.
- **Gagal `401 Unauthorized`**: Token tidak ada / tidak berlaku.
- **Gagal `403 Forbidden`**: `{ "message": "Forbidden. You do not have permission." }` (jika login sebagai `user`).
- **Gagal `422 Unprocessable Entity`**: Validasi gagal per field (`errors.title`, `errors.type`, `errors.genre`, `errors.thumbnail`, dll.).

#### `PUT` / `PATCH /api/creator/media/{media}` *(atau alias `PUT` / `PATCH /api/media/{media}`)*
- **Catatan Upload `FormData`**: Kirim HTTP `POST` dengan field `_method=PATCH` agar PHP memproses `multipart/form-data` dan file `thumbnail`.
- **Berhasil `200 OK`**: Mengembalikan `data` media terbaru. Cover lama dihapus hanya setelah file baru tersimpan dan pembaruan database berhasil. Jika tidak mengirim file baru, cover lama dipertahankan.
- **Gagal `401` / `403` / `404` / `422`**.

#### `DELETE /api/creator/media/{media}` *(atau alias `DELETE /api/media/{media}`)*
- **Berhasil `200 OK`**: `{ "message": "Media berhasil dihapus" }` (menghapus record dan file cover di disk `public`).
- **Gagal `401` / `403` / `404`**.

---

### 4. Koleksi Pengguna (Owner Only)

#### `GET /api/users/{user}/collection`
- **Headers**: `Authorization: Bearer <access_token>`
- **Berhasil `200 OK`**: Mengembalikan `data` user beserta array `collection`.
- **Gagal `403 Forbidden`**: `{ "message": "Forbidden. You can only access your own collection." }`

#### `POST /api/users/{user}/collection`
- **Body (`application/json`)**: `{ "media_id": 1 }`
- **Berhasil `201 Created`**: `{ "message": "Media berhasil ditambahkan ke koleksi" }`
- **Gagal `409 Conflict`**: `{ "message": "Media sudah ada di koleksi pengguna" }`
- **Gagal `422 Unprocessable Entity`**: Jika `media_id` kosong atau tidak ditemukan di tabel `media`.

#### `DELETE /api/users/{user}/collection/{media}`
- **Berhasil `200 OK`**: `{ "message": "Media berhasil dihapus dari koleksi" }`
- **Gagal `404 Not Found`**: `{ "message": "Media tidak ditemukan di koleksi pengguna" }`
