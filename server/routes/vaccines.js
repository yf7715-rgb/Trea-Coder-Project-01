const express = require('express');
const router = express.Router();
const vaccineController = require('../controllers/vaccineController');
const { authenticateToken } = require('../middleware/auth');

router.get('/', authenticateToken, vaccineController.getAllVaccines);
router.get('/:id', authenticateToken, vaccineController.getVaccineById);
router.post('/', authenticateToken, vaccineController.createVaccine);
router.put('/:id', authenticateToken, vaccineController.updateVaccine);

module.exports = router;
