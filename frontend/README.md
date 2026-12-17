# Roda — Rental Mobil

React app dengan dua peran: admin mengelola kendaraan dan booking, konsumen membuat akun, menelusuri armada, dan memesan mobil.

## Konfigurasi backend

Salin `.env.local.example` pada root project backend menjadi `.env.local`, lalu atur kredensial admin dan JWT secret:

```env
ADMIN_USERNAME=admin
ADMIN_PASSWORD=<password-kuat-dan-unik>
JWT_SECRET=<secret-acak-minimal-32-karakter>
JWT_EXPIRES_IN=8h
```

Jangan commit `.env.local` atau gunakan password/secret contoh. Backend menolak login dan akses data sampai ketiga nilai autentikasi dikonfigurasi. Untuk membuat secret, jalankan `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.

`POST /auth/login` menerima `{ "username": "...", "password": "..." }`. Konsumen dapat mendaftar melalui halaman login atau `POST /auth/register` dengan nama, username, email, dan password. Akun konsumen disimpan di MongoDB dengan password yang di-hash. Admin memakai kredensial pada `.env.local`.

Katalog mobil dapat dilihat di `GET /kendaraan`. Pembuatan, perubahan, dan penghapusan mobil hanya tersedia untuk admin. Booking disimpan di MongoDB melalui `POST /bookings`, menggunakan tanggal mulai/selesai, nomor WhatsApp, harga saat pemesanan, dan status persetujuan. Sistem menolak rentang tanggal yang bertabrakan dengan booking yang menunggu konfirmasi atau sudah disetujui.

Endpoint data memerlukan header `Authorization: Bearer <token>`; admin dan konsumen memiliki akses yang terpisah.

## Menjalankan frontend

Pastikan backend berjalan di `http://localhost:4000`, lalu jalankan dari folder `frontend`:

```bash
npm install
npm run dev
```

Buka `http://localhost:5173`. Admin masuk menggunakan akun yang dikonfigurasi di backend, atau konsumen mendaftar melalui halaman login. Token sesi disimpan di browser dan dihapus saat logout. Pastikan MongoDB berjalan untuk pendaftaran akun, kendaraan, dan booking.

Alamat API dapat diganti dengan membuat `frontend/.env.local`:

```env
VITE_API_URL=http://localhost:4000
```
