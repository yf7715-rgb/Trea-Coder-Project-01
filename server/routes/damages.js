const express = require('express');
const router = express.Router();
const damageController = require('../controllers/damageController');
const { authenticateToken } = require('../middleware/auth');

router.get('/', authenticateToken, damageController.getAllDamages);
router.post('/', authenticateToken, damageController.createDamage);

module.exports = router;
