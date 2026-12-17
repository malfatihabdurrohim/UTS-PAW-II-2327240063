const Kendaraan = require('../models/kendaraanModel');
const Kategori = require('../models/kategoriModel');
const { errorHttp } = require('../middlewares/errorHandler');

const VEHICLE_FIELDS = [
  'nama',
  'merek',
  'model',
  'deskripsi',
  'hargaPerHari',
  'jumlahKursi',
  'transmisi',
  'lokasi',
  'gambar',
  'kategoriId',
  'aktif',
];

function getVehicleData(body) {
  const data = {};
  for (const field of VEHICLE_FIELDS) {
    if (Object.hasOwn(body, field)) data[field] = body[field];
  }
  return data;
}

function parseDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value
    ? null
    : date;
}

async function validateCategory(kategoriId) {
  if (!kategoriId) return true;
  return Boolean(await Kategori.exists({ _id: kategoriId }));
}

exports.getAll = async (req, res, next) => {
  try {
    const filter = { aktif: true };
    const search = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [
        { nama: regex },
        { merek: regex },
        { model: regex },
        { lokasi: regex },
      ];
    }

    const startText = req.query.mulai;
    const endText = req.query.selesai;
    if (startText || endText) {
      const start = parseDate(startText);
      const end = parseDate(endText);
      if (!start || !end || end <= start) {
        return next(errorHttp(400, 'Rentang tanggal ketersediaan tidak valid.'));
      }

      const unavailableIds = await require('../models/bookingModel').distinct(
        'kendaraanId',
        {
          status: { $in: ['menunggu', 'dikonfirmasi'] },
          tanggalMulai: { $lt: end },
          tanggalSelesai: { $gt: start },
        },
      );
      filter._id = { $nin: unavailableIds };
    }

    const data = await Kendaraan.find(filter)
      .populate('kategoriId', 'nama kode')
      .sort({ createdAt: -1 });
    res.json({ status: 'success', total: data.length, data });
  } catch (error) {
    next(error);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const data = await Kendaraan.findOne({ _id: req.params.id, aktif: true })
      .populate('kategoriId', 'nama kode');
    if (!data) return next(errorHttp(404, 'Mobil tidak ditemukan.'));
    res.json({ status: 'success', data });
  } catch (error) {
    next(error);
  }
};

exports.create = async (req, res, next) => {
  try {
    const input = getVehicleData(req.body || {});
    if (input.kategoriId && !(await validateCategory(input.kategoriId))) {
      return next(errorHttp(400, 'Kategori tidak ditemukan.'));
    }
    const data = await Kendaraan.create(input);
    await data.populate('kategoriId', 'nama kode');
    res.status(201).json({
      status: 'success',
      message: 'Mobil berhasil ditambahkan.',
      data,
    });
  } catch (error) {
    next(error);
  }
};

exports.update = async (req, res, next) => {
  try {
    const input = getVehicleData(req.body || {});
    if (input.kategoriId && !(await validateCategory(input.kategoriId))) {
      return next(errorHttp(400, 'Kategori tidak ditemukan.'));
    }
    const data = await Kendaraan.findByIdAndUpdate(
      req.params.id,
      input,
      { returnDocument: 'after', runValidators: true },
    ).populate('kategoriId', 'nama kode');
    if (!data) return next(errorHttp(404, 'Mobil tidak ditemukan.'));
    res.json({ status: 'success', message: 'Data mobil berhasil diperbarui.', data });
  } catch (error) {
    next(error);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const bookings = require('../models/bookingModel');
    const hasActiveBookings = await bookings.exists({
      kendaraanId: req.params.id,
      status: { $in: ['menunggu', 'dikonfirmasi'] },
      tanggalSelesai: { $gt: new Date() },
    });
    if (hasActiveBookings) {
      return next(errorHttp(409, 'Mobil memiliki booking aktif. Batalkan atau selesaikan booking terlebih dahulu.'));
    }

    const data = await Kendaraan.findByIdAndDelete(req.params.id);
    if (!data) return next(errorHttp(404, 'Mobil tidak ditemukan.'));
    res.json({ status: 'success', message: 'Mobil berhasil dihapus.', data: null });
  } catch (error) {
    next(error);
  }
};

exports.parseDate = parseDate;
