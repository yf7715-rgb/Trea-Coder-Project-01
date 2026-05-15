const express = require('express');
const router = express.Router();
const transferController = require('../controllers/transferController');
const { authenticateToken } = require('../middleware/auth');

router.get('/', authenticateToken, transferController.getAllTransfers);
router.post('/', authenticateToken, transferController.createTransfer);
router.post('/:id/approve', authenticateToken, transferController.approveTransfer);

module.exports = router;
