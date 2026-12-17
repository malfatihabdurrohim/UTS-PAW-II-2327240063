const express = require('express');
const kendaraanController = require('../controllers/kendaraanController');
const authenticateBearer = require('../middlewares/authenticateBearer');
const requireRole = require('../middlewares/requireRole');

const router = express.Router();

router.get('/', kendaraanController.getAll);
router.get('/:id', kendaraanController.getById);
router.post('/admin', authenticateBearer, requireRole('admin'), kendaraanController.create);
router.put('/admin/:id', authenticateBearer, requireRole('admin'), kendaraanController.update);
router.delete('/admin/:id', authenticateBearer, requireRole('admin'), kendaraanController.remove);

module.exports = router;
