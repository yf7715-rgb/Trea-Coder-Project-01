const express = require('express');
const router = express.Router();
const batchController = require('../controllers/batchController');
const { authenticateToken } = require('../middleware/auth');

router.get('/', authenticateToken, batchController.getAllBatches);
router.get('/expiry-warning', authenticateToken, batchController.getExpiryWarning);
router.get('/:id', authenticateToken, batchController.getBatchById);
router.post('/', authenticateToken, batchController.createBatch);

module.exports = router;
