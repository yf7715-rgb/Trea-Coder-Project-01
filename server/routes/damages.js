const express = require('express');
const router = express.Router();
const damageController = require('../controllers/damageController');
const { authenticateToken, requireRole } = require('../middleware/auth');

router.get('/', authenticateToken, requireRole('keeper', 'director'), damageController.getAllDamages);
router.post('/', authenticateToken, requireRole('keeper', 'director'), damageController.createDamage);

module.exports = router;
