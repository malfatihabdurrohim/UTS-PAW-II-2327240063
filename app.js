require('dotenv').config();
require('dotenv').config({ path: '.env.local' });

const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const logger = require('./middlewares/logger');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');

const rentalmobilRoutes = require('./routes/rentalmobilRoutes');
const kategoriRoutes = require('./routes/kategoriRoutes');
const authRoutes = require('./routes/authRoutes');
const kendaraanRoutes = require('./routes/kendaraanRoutes');
const bookingRoutes = require('./routes/bookingRoutes');

const app = express();
const PORT = process.env.PORT || 4000;

// ---------- Middleware Global ----------
app.use(logger);
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
}));
app.use(express.json());

// ---------- Route Dasar ----------
app.get('/', (req, res) => {
  res.json({
    nama_mahasiswa: "M. Alfatih Abdurrohim",
    NIM: "2327240063",
    topik: "Rental Mobil (dengan MongoDB, Embedding & Referencing)",
    daftar_endpoint: [
      "POST /auth/login",
      "POST /auth/register",
      "GET /auth/me (Perlu Bearer token)",
      "GET /kendaraan (Katalog publik; tanggal mulai/selesai opsional)",
      "POST /kendaraan/admin (Perlu Bearer token admin)",
      "PUT /kendaraan/admin/:id (Perlu Bearer token admin)",
      "DELETE /kendaraan/admin/:id (Perlu Bearer token admin)",
      "POST /bookings (Perlu Bearer token konsumen)",
      "GET /bookings/mine (Perlu Bearer token konsumen)",
      "POST /bookings/:id/cancel (Perlu Bearer token konsumen)",
      "GET /bookings (Perlu Bearer token admin)",
      "PATCH /bookings/:id/status (Perlu Bearer token admin)",
      "GET /rentalmobil",
      "GET /rentalmobil/:id",
      "POST /rentalmobil (Perlu Bearer token)",
      "PUT /rentalmobil/:id (Perlu Bearer token)",
      "DELETE /rentalmobil/:id (Perlu Bearer token)",
      "GET /kategori",
      "GET /kategori/:id",
      "POST /kategori (Perlu Bearer token)",
      "PUT /kategori/:id (Perlu Bearer token)",
      "DELETE /kategori/:id (Perlu Bearer token)"
    ]
  });
});

// ---------- Route Per Modul ----------
app.use('/auth', authRoutes);
app.use('/kendaraan', kendaraanRoutes);
app.use('/bookings', bookingRoutes);
app.use('/rentalmobil', rentalmobilRoutes);
app.use('/kategori', kategoriRoutes);

// ---------- Handler 404 dan Error Handler ----------
app.use(notFoundHandler);
app.use(errorHandler);

// ---------- Koneksi MongoDB ----------
const DB_URI = process.env.DB_URI;

if (!DB_URI) {
  console.warn('PERINGATAN: DB_URI belum diatur di file .env.');

  app.listen(PORT, () => {
    console.log(`Server Rental Mobil berjalan di http://localhost:${PORT} (tanpa koneksi MongoDB)`);
  });

} else {
  mongoose.connect(DB_URI)
    .then(() => {
      console.log('Terhubung ke MongoDB');

      app.listen(PORT, () => {
        console.log(`Server Rental Mobil berjalan di http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Gagal terhubung ke MongoDB:', err.message);
      process.exit(1);
    });
}

module.exports = app;