const express = require('express');
const router = express.Router();
const transferController = require('../controllers/transferController');
const { authenticateToken, requireRole } = require('../middleware/auth');

router.get('/', authenticateToken, requireRole('keeper', 'director'), transferController.getAllTransfers);
router.post('/', authenticateToken, requireRole('keeper', 'director'), transferController.createTransfer);
router.post('/:id/approve', authenticateToken, requireRole('director'), transferController.approveTransfer);

module.exports = router;
