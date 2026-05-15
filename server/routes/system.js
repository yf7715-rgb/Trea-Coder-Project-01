const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const systemController = require('../controllers/systemController');

router.get('/login-config', systemController.getLoginConfig);
router.get('/menu', authenticateToken, systemController.getUserMenu);
router.get('/config', authenticateToken, systemController.getSystemConfig);

module.exports = router;
