const express = require('express');
const router = express.Router();
const vaccineController = require('../controllers/vaccineController');
const { authenticateToken, requireRole } = require('../middleware/auth');

router.get('/', authenticateToken, requireRole('nurse', 'keeper', 'director', 'service'), vaccineController.getAllVaccines);
router.get('/:id', authenticateToken, requireRole('nurse', 'keeper', 'director', 'service'), vaccineController.getVaccineById);
router.post('/', authenticateToken, requireRole('keeper', 'director'), vaccineController.createVaccine);
router.put('/:id', authenticateToken, requireRole('keeper', 'director'), vaccineController.updateVaccine);

module.exports = router;
