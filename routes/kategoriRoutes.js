
const express = require('express');
const router = express.Router();

// Controller Rental Mobil
const kategoriController = require('../controllers/kategoriController');
const authenticateBearer = require('../middlewares/authenticateBearer');
const requireRole = require('../middlewares/requireRole');

// Menampilkan semua data rental mobil
router.use(authenticateBearer);
router.use(requireRole('admin'));
router.get('/', kategoriController.getAll);

// Menampilkan data rental mobil berdasarkan ID
router.get('/:id', kategoriController.getById);

// Menambahkan data rental mobil
router.post('/', kategoriController.create);

// Mengubah data rental mobil
router.put('/:id', kategoriController.update);

// Menghapus data rental mobil
router.delete('/:id', kategoriController.remove);

module.exports = router;