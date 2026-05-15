const express = require('express');
const router = express.Router();
const inoculationController = require('../controllers/inoculationController');
const { authenticateToken } = require('../middleware/auth');

router.get('/', authenticateToken, inoculationController.getAllInoculations);
router.get('/statistics', authenticateToken, inoculationController.getStatistics);
router.post('/', authenticateToken, inoculationController.createInoculation);

module.exports = router;
