const express = require('express');
const router = express.Router();
const vaccineController = require('../controllers/vaccineController');
const { authenticateToken, requireRole } = require('../middleware/auth');

router.get('/', authenticateToken, vaccineController.getAllVaccines);
router.get('/:id', authenticateToken, vaccineController.getVaccineById);
router.post('/', authenticateToken, requireRole('keeper', 'director'), vaccineController.createVaccine);
router.put('/:id', authenticateToken, requireRole('keeper', 'director'), vaccineController.updateVaccine);

module.exports = router;
