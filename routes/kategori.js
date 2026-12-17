const express = require('express');
const router = express.Router();
const rentalMobilController = require('../controllers/RentalMobilController');
const authenticateBearer = require('../middlewares/authenticateBearer');
const requireRole = require('../middlewares/requireRole');

router.use(authenticateBearer);
router.use(requireRole('admin'));
router.get('/', rentalMobilController.getAll);
// router.get('/:id', rentalMobilController.getById);
router.post('/', rentalMobilController.create);

module.exports = router;