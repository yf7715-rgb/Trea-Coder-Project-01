const express = require('express');
const router = express.Router();
const inoculationController = require('../controllers/inoculationController');
const { authenticateToken, requireRole } = require('../middleware/auth');

router.get('/', authenticateToken, requireRole('nurse', 'director'), inoculationController.getAllInoculations);
router.get('/statistics', authenticateToken, requireRole('nurse', 'director'), inoculationController.getStatistics);
router.post('/', authenticateToken, requireRole('nurse', 'director'), inoculationController.createInoculation);

module.exports = router;
