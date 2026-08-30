# HRIS Frontend

Frontend untuk aplikasi internal Human Resources Information System (HRIS). Aplikasi menyediakan workspace berbasis permission bagi Super Admin, HR, Manager, dan Employee, serta menggunakan API backend secara langsung tanpa mock data.

## Technology Stack

- React 19 dan Vite
- React Router DOM
- Tailwind CSS
- TanStack Query
- Redux Toolkit dan React Redux
- Redux Persist
- React Hook Form dan Zod
- Axios
- Lucide React

## Fitur

- Login, logout, pemulihan session, dan automatic token refresh
- Navigasi dan route protection berdasarkan permission backend
- Dashboard sesuai akses pengguna
- Employee, department, dan position management
- Pemilihan application user yang belum terhubung saat membuat employee
- Attendance pribadi, team, dan seluruh perusahaan
- Leave balance, request, cancellation, manager approval, dan HR approval
- Pengaturan entitlement dan adjustment saldo cuti oleh HR
- Notification center
- User, role, permission, dan audit administration
- Server-side pagination, loading, empty, error, toast, dan dialog states
- Responsive sidebar untuk desktop, tablet, dan mobile
- Preferensi sidebar desktop tersimpan setelah halaman dimuat ulang

## Prasyarat

- Node.js 20.19 atau lebih baru
- npm 10 atau lebih baru
- HRIS backend berjalan di `http://localhost:8080`
- PostgreSQL dan Redis untuk backend

Backend dan kontrak API tersedia di [murashi19/api-hris](https://github.com/murashi19/api-hris).

## Menjalankan Project

### 1. Jalankan backend

Dari root workspace:

```bash
cd backend
make run
```

Pastikan health check memberikan response `200 OK`:

```bash
curl http://localhost:8080/health
```

Jika database belum memiliki data awal, jalankan sekali:

```bash
cd backend
make seed
```

Credential Super Admin development mengikuti nilai `SEED_ADMIN_EMAIL` dan `SEED_ADMIN_PASSWORD` pada `backend/.env`.

### 2. Konfigurasi frontend

```bash
cd frontend
cp .env.example .env
npm install
```

Konfigurasi default:

```env
VITE_API_URL=http://localhost:8080/api
```

Semua environment variable yang digunakan browser wajib memiliki prefix `VITE_`. Jangan menaruh password, token, atau secret backend di file environment frontend.

### 3. Jalankan frontend

```bash
npm run dev
```

Buka `http://localhost:5173`.

## Alur Authentication

```text
Login
  -> backend mengembalikan access token
  -> refresh token disimpan sebagai cookie HttpOnly
  -> access token disimpan hanya di memory
  -> request protected memakai Authorization: Bearer <token>
  -> ketika menerima 401, Axios mencoba refresh satu kali
  -> request awal diulang setelah refresh berhasil
```

Frontend menggunakan `withCredentials: true`. Karena itu backend harus mengizinkan origin frontend melalui `CORS_ORIGINS` dan mengaktifkan credentials.

## State Management

- TanStack Query menangani server state, cache API, dan refetching.
- Redux Toolkit menangani client-global state seperti preferensi tampilan.
- Redux Persist menyimpan hanya slice `ui` ke `localStorage`.
- Authentication tetap dikelola oleh `AuthProvider`; access token hanya berada di memory dan refresh token tetap menggunakan cookie `HttpOnly`.

Data API, access token, refresh token, dan informasi sensitif pengguna tidak dimasukkan ke Redux Persist.

## Permission dan Route

| Route | Kegunaan | Permission utama |
|---|---|---|
| `/dashboard` | Ringkasan sesuai akses | Authenticated |
| `/employees` | Employee management | `employee.read` |
| `/organization` | Department dan position | `department.read` / `position.read` |
| `/attendance` | Attendance self/team/all | Permission attendance terkait |
| `/leave` | Leave request dan approval | Permission leave terkait |
| `/notifications` | Notification pengguna | Authenticated |
| `/admin` | Users, roles, permissions, audit | `role.manage` |

Penyembunyian menu dan route protection frontend hanya untuk UX. Backend tetap menjadi sumber kebenaran authorization.

## Struktur Folder

```text
src/
├── app/                  # Provider, router, Redux store, slice, dan route protection
├── components/
│   ├── layout/           # Sidebar, topbar, dan application shell
│   └── ui/               # Button, modal, status, feedback, pagination
├── features/
│   ├── admin/
│   ├── attendance/
│   ├── auth/
│   ├── dashboard/
│   ├── employees/
│   ├── leave/
│   ├── notifications/
│   └── organization/
├── lib/                  # API client dan formatting utilities
├── index.css
└── main.jsx
```

## Scripts

| Command | Fungsi |
|---|---|
| `npm run dev` | Menjalankan Vite development server |
| `npm run lint` | Memeriksa source code menggunakan ESLint |
| `npm run build` | Membuat production bundle di folder `dist` |
| `npm run preview` | Menjalankan preview production bundle |

Sebelum commit atau deployment:

```bash
npm run lint
npm run build
```

## API Response

Success response:

```json
{
  "success": true,
  "message": "Employees retrieved successfully",
  "data": []
}
```

List response menambahkan metadata pagination:

```json
{
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 100,
    "totalPages": 10
  }
}
```

Business error menggunakan `message` dan machine-readable `code` dari backend.

## Production Build

```bash
npm run build
```

Output tersedia di folder `dist`. Untuk deployment production:

- layani `dist` melalui web server seperti Nginx;
- arahkan fallback route ke `index.html` agar client-side routing bekerja;
- gunakan HTTPS;
- ubah `VITE_API_URL` ke URL API production;
- tambahkan origin frontend production ke `CORS_ORIGINS` backend;
- aktifkan `REFRESH_COOKIE_SECURE=true` pada backend.

## Troubleshooting

### Login selalu gagal

- Pastikan backend dan database berjalan.
- Jalankan `make seed` dari folder backend.
- Periksa nilai `SEED_ADMIN_EMAIL` dan `SEED_ADMIN_PASSWORD` di `backend/.env`.

### CORS error

Pastikan backend memiliki konfigurasi:

```env
CORS_ORIGINS=http://localhost:5173
```

Restart backend setelah mengubah `.env`.

### Session hilang setelah reload

- Pastikan request menggunakan `withCredentials: true`.
- Pastikan browser menerima cookie refresh dari backend.
- Gunakan hostname yang konsisten; jangan mencampur `localhost` dan `127.0.0.1`.

### Self-service tidak tersedia

User authentication dan employee adalah entity yang berbeda. Pastikan record employee sudah memiliki `userId` yang mengarah ke akun aplikasi terkait.

## Security Notes

- Access token tidak disimpan di `localStorage`.
- Refresh token tidak dapat dibaca JavaScript karena menggunakan cookie `HttpOnly`.
- File `.env`, `node_modules`, dan `dist` tidak boleh di-commit.
- Jangan menaruh production credential di repository frontend.
- Permission check frontend bukan pengganti authorization backend.
