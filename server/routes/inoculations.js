const express = require('express');
const router = express.Router();
const inoculationController = require('../controllers/inoculationController');
const { authenticateToken, requireRole } = require('../middleware/auth');

router.get('/', authenticateToken, inoculationController.getAllInoculations);
router.get('/statistics', authenticateToken, inoculationController.getStatistics);
router.post('/', authenticateToken, requireRole('nurse', 'director'), inoculationController.createInoculation);

module.exports = router;
