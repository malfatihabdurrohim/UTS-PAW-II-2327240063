const express = require('express');
const authenticateBearer = require('../middlewares/authenticateBearer');
const authController = require('../controllers/authController');

const router = express.Router();

router.post('/login', authController.login);
router.post('/register', authController.register);
router.get('/me', authenticateBearer, authController.getCurrentUser);

module.exports = router;
