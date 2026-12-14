# SIMTARA

Sistem Simulasi Tarif dan Revenue Allocation untuk Telkom Witel Sulbagsel.

## Menjalankan secara lokal

Siapkan backend dan database SQLite dari root proyek.

```sh
cd backend
npm ci
cp .env.example .env
```

Isi `JWT_SECRET` di `backend/.env` dengan nilai acak, lalu jalankan perintah berikut dari folder `backend`.

```sh
touch prisma/dev.db
npx prisma db push
npm run seed
npm run dev
```

Backend berjalan di `http://localhost:4000`. Di terminal lain, jalankan frontend dari root proyek.

```sh
npm ci
npm run dev
```

Buka `http://localhost:5173`. Akun demo dibuat oleh [seed](backend/prisma/seed.js).
