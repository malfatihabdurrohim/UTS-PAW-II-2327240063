const crypto = require('crypto');
const Booking = require('../models/bookingModel');
const Kendaraan = require('../models/kendaraanModel');
const { errorHttp } = require('../middlewares/errorHandler');
const { parseDate } = require('./kendaraanController');

const RESERVING_STATUSES = ['menunggu', 'dikonfirmasi'];

function overlaps(start, end) {
  return {
    status: { $in: RESERVING_STATUSES },
    tanggalMulai: { $lt: end },
    tanggalSelesai: { $gt: start },
  };
}

exports.getMine = async (req, res, next) => {
  try {
    const data = await Booking.find({ konsumenId: req.auth.id })
      .populate('kendaraanId')
      .sort({ createdAt: -1 });
    res.json({ status: 'success', total: data.length, data });
  } catch (error) {
    next(error);
  }
};

exports.getAll = async (req, res, next) => {
  try {
    const data = await Booking.find()
      .populate('kendaraanId')
      .populate('konsumenId', 'username nama email')
      .sort({ createdAt: -1 });
    res.json({ status: 'success', total: data.length, data });
  } catch (error) {
    next(error);
  }
};

exports.create = async (req, res, next) => {
  try {
    const {
      kendaraanId,
      namaKonsumen,
      telepon,
      tanggalMulai: startText,
      tanggalSelesai: endText,
      catatan = '',
    } = req.body || {};
    const start = parseDate(startText);
    const end = parseDate(endText);
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    if (
      typeof kendaraanId !== 'string'
      || typeof namaKonsumen !== 'string'
      || namaKonsumen.trim().length < 2
      || namaKonsumen.trim().length > 80
      || typeof telepon !== 'string'
      || !/^[+\d][\d\s().-]{7,24}$/.test(telepon.trim())
      || typeof catatan !== 'string'
      || catatan.length > 500
      || !start
      || !end
      || start < today
      || end <= start
    ) {
      return next(errorHttp(400, 'Data booking tidak valid. Periksa nama, nomor telepon, dan tanggal sewa.'));
    }

    const kendaraan = await Kendaraan.findOne({ _id: kendaraanId, aktif: true });
    if (!kendaraan) return next(errorHttp(404, 'Mobil tidak tersedia.'));

    const lockToken = crypto.randomBytes(24).toString('hex');
    const now = new Date();
    const lockedVehicle = await Kendaraan.findOneAndUpdate(
      {
        _id: kendaraan._id,
        aktif: true,
        $or: [
          { bookingLock: { $exists: false } },
          { 'bookingLock.lockedUntil': { $lte: now } },
        ],
      },
      {
        $set: {
          bookingLock: {
            token: lockToken,
            lockedUntil: new Date(now.getTime() + 30000),
          },
        },
      },
      { new: true },
    );
    if (!lockedVehicle) {
      return next(errorHttp(409, 'Sedang ada booking lain untuk mobil ini. Silakan coba kembali.'));
    }

    try {
      const existingBooking = await Booking.exists({
        kendaraanId: kendaraan._id,
        ...overlaps(start, end),
      });
      if (existingBooking) {
        return next(errorHttp(409, 'Mobil sudah dibooking pada tanggal tersebut. Silakan pilih tanggal atau mobil lain.'));
      }

      const jumlahHari = Math.ceil((end.getTime() - start.getTime()) / 86400000);
      const data = await Booking.create({
        kendaraanId: kendaraan._id,
        konsumenId: req.auth.id,
        namaKonsumen: namaKonsumen.trim(),
        telepon: telepon.trim(),
        tanggalMulai: start,
        tanggalSelesai: end,
        jumlahHari,
        hargaPerHari: kendaraan.hargaPerHari,
        totalHarga: jumlahHari * kendaraan.hargaPerHari,
        catatan: catatan.trim(),
      });
      await data.populate('kendaraanId');

      return res.status(201).json({
        status: 'success',
        message: 'Permintaan booking berhasil dikirim dan menunggu konfirmasi admin.',
        data,
      });
    } finally {
      await Kendaraan.updateOne(
        { _id: kendaraan._id, 'bookingLock.token': lockToken },
        { $unset: { bookingLock: 1 } },
      );
    }
  } catch (error) {
    return next(error);
  }
};

exports.updateStatus = async (req, res, next) => {
  try {
    const { status } = req.body || {};
    if (!['dikonfirmasi', 'ditolak', 'selesai'].includes(status)) {
      return next(errorHttp(400, 'Status booking tidak valid.'));
    }

    const data = await Booking.findById(req.params.id);
    if (!data) return next(errorHttp(404, 'Booking tidak ditemukan.'));
    const allowed = data.status === 'menunggu'
      || (data.status === 'dikonfirmasi' && status === 'selesai');
    if (!allowed) {
      return next(errorHttp(409, 'Status booking tidak dapat diubah dari kondisi saat ini.'));
    }

    data.status = status;
    await data.save();
    await data.populate('kendaraanId');
    await data.populate('konsumenId', 'username nama email');
    return res.json({ status: 'success', message: 'Status booking berhasil diperbarui.', data });
  } catch (error) {
    return next(error);
  }
};

exports.cancelMine = async (req, res, next) => {
  try {
    const booking = await Booking.findOne({
      _id: req.params.id,
      konsumenId: req.auth.id,
    });
    if (!booking) return next(errorHttp(404, 'Booking tidak ditemukan.'));
    if (!RESERVING_STATUSES.includes(booking.status)) {
      return next(errorHttp(409, 'Booking ini tidak dapat dibatalkan.'));
    }
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    if (booking.tanggalMulai <= today) {
      return next(errorHttp(409, 'Booking tidak dapat dibatalkan setelah hari sewa dimulai.'));
    }

    booking.status = 'dibatalkan';
    await booking.save();
    return res.json({
      status: 'success',
      message: 'Booking berhasil dibatalkan.',
      data: booking,
    });
  } catch (error) {
    return next(error);
  }
};
