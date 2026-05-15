const express = require('express');
const router = express.Router();
const coldChainController = require('../controllers/coldChainController');
const { authenticateToken } = require('../middleware/auth');

router.get('/', authenticateToken, coldChainController.getAllRecords);
router.get('/batch/:batch_id', authenticateToken, coldChainController.getLatestByBatch);
router.post('/', authenticateToken, coldChainController.createRecord);

module.exports = router;
