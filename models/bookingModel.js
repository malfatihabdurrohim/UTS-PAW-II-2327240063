const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  kendaraanId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Kendaraan',
    required: true,
    index: true,
  },
  konsumenId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  namaKonsumen: {
    type: String,
    required: true,
    trim: true,
    maxlength: 80,
  },
  telepon: {
    type: String,
    required: true,
    trim: true,
    maxlength: 25,
  },
  tanggalMulai: {
    type: Date,
    required: true,
  },
  tanggalSelesai: {
    type: Date,
    required: true,
  },
  jumlahHari: {
    type: Number,
    required: true,
    min: 1,
  },
  hargaPerHari: {
    type: Number,
    required: true,
    min: 1,
  },
  totalHarga: {
    type: Number,
    required: true,
    min: 1,
  },
  catatan: {
    type: String,
    trim: true,
    maxlength: 500,
    default: '',
  },
  status: {
    type: String,
    enum: ['menunggu', 'dikonfirmasi', 'ditolak', 'dibatalkan', 'selesai'],
    default: 'menunggu',
    index: true,
  },
}, { timestamps: true });

bookingSchema.index({ kendaraanId: 1, tanggalMulai: 1, tanggalSelesai: 1, status: 1 });

module.exports = mongoose.models.Booking ||
  mongoose.model('Booking', bookingSchema);
