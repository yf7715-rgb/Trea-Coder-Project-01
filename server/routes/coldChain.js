const express = require('express');
const router = express.Router();
const coldChainController = require('../controllers/coldChainController');
const { authenticateToken, requireRole } = require('../middleware/auth');

router.get('/', authenticateToken, requireRole('keeper', 'director'), coldChainController.getAllRecords);
router.get('/batch/:batch_id', authenticateToken, requireRole('keeper', 'director'), coldChainController.getLatestByBatch);
router.post('/', authenticateToken, requireRole('keeper', 'director'), coldChainController.createRecord);

module.exports = router;
