const express = require('express');
const router = express.Router();
const batchController = require('../controllers/batchController');
const { authenticateToken, requireRole } = require('../middleware/auth');

router.get('/', authenticateToken, requireRole('nurse', 'keeper', 'director', 'service'), batchController.getAllBatches);
router.get('/expiry-warning', authenticateToken, requireRole('nurse', 'keeper', 'director', 'service'), batchController.getExpiryWarning);
router.get('/:id', authenticateToken, requireRole('nurse', 'keeper', 'director', 'service'), batchController.getBatchById);
router.post('/', authenticateToken, requireRole('keeper', 'director'), batchController.createBatch);

module.exports = router;
