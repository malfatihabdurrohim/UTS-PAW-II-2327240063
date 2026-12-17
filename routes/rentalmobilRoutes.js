const express = require('express');
const router = express.Router();

// Import Controller Rental Mobil
const rentalMobilController = require('../controllers/RentalMobilController');
const authenticateBearer = require('../middlewares/authenticateBearer');
const requireRole = require('../middlewares/requireRole');

// Route Rental Mobil
router.use(authenticateBearer);
router.use(requireRole('admin'));
router.get('/', rentalMobilController.getAll);
router.get('/:id', rentalMobilController.getById);
router.post('/', rentalMobilController.create);
router.put('/:id', rentalMobilController.update);
router.delete('/:id', rentalMobilController.remove);

module.exports = router;
