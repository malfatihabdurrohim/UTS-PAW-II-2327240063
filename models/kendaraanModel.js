const mongoose = require('mongoose');

const bookingLockSchema = new mongoose.Schema({
  token: { type: String, select: false },
  lockedUntil: { type: Date, select: false },
}, { _id: false });

const kendaraanSchema = new mongoose.Schema({
  nama: {
    type: String,
    required: [true, 'Nama mobil wajib diisi'],
    trim: true,
    maxlength: 100,
  },
  merek: {
    type: String,
    required: [true, 'Merek mobil wajib diisi'],
    trim: true,
    maxlength: 60,
  },
  model: {
    type: String,
    required: [true, 'Model mobil wajib diisi'],
    trim: true,
    maxlength: 60,
  },
  deskripsi: {
    type: String,
    trim: true,
    maxlength: 500,
    default: '',
  },
  hargaPerHari: {
    type: Number,
    required: [true, 'Harga sewa per hari wajib diisi'],
    min: [1, 'Harga sewa harus lebih dari nol'],
  },
  jumlahKursi: {
    type: Number,
    required: [true, 'Jumlah kursi wajib diisi'],
    min: 1,
    max: 30,
    validate: Number.isInteger,
  },
  transmisi: {
    type: String,
    required: true,
    enum: ['Manual', 'Matic'],
  },
  lokasi: {
    type: String,
    required: [true, 'Lokasi mobil wajib diisi'],
    trim: true,
    maxlength: 100,
  },
  gambar: {
    type: String,
    trim: true,
    maxlength: 2048,
    default: '',
    validate: {
      validator: (value) => !value || /^https?:\/\/\S+$/i.test(value),
      message: 'URL foto harus menggunakan HTTP atau HTTPS',
    },
  },
  kategoriId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Kategori',
    default: null,
  },
  aktif: {
    type: Boolean,
    default: true,
  },
  bookingLock: {
    type: bookingLockSchema,
    select: false,
  },
}, { timestamps: true });

module.exports = mongoose.models.Kendaraan ||
  mongoose.model('Kendaraan', kendaraanSchema);
