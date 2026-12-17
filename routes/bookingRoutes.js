const express = require('express');
const bookingController = require('../controllers/bookingController');
const authenticateBearer = require('../middlewares/authenticateBearer');
const requireRole = require('../middlewares/requireRole');

const router = express.Router();

router.use(authenticateBearer);
router.get('/mine', requireRole('customer'), bookingController.getMine);
router.post('/', requireRole('customer'), bookingController.create);
router.post('/:id/cancel', requireRole('customer'), bookingController.cancelMine);
router.get('/', requireRole('admin'), bookingController.getAll);
router.patch('/:id/status', requireRole('admin'), bookingController.updateStatus);

module.exports = router;
