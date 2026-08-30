# HRIS Frontend

React/Vite frontend untuk HRIS. UI mengikuti `../design-system.md` dan business flow mengikuti `../aluraplikasi.md`. Aplikasi menggunakan API nyata dari backend; tidak ada mock API.

## Setup

```bash
cp .env.example .env
npm install
npm run dev
```

Frontend berjalan di `http://localhost:5173` dan secara default memakai API `http://localhost:8080/api`. Jalankan backend dari folder `backend` dengan `make run`.

## Authentication

Access token disimpan hanya di memory. Refresh token dikelola backend melalui cookie `HttpOnly`; Axios menggunakan `withCredentials: true`. Saat access token kedaluwarsa, interceptor melakukan satu refresh dan mengulang request awal.

## Fitur awal

- Login dan session restoration
- Permission-aware sidebar dan route protection
- Role-aware dashboard
- Employees, departments, dan positions
- Self/team/company attendance
- Leave balance, request, cancellation, dan approval
- Notifications
- User, role, permission, dan audit administration
- Loading, empty, error, toast, dialog, dan pagination states

## Commands

```bash
npm run dev
npm run lint
npm run build
```
