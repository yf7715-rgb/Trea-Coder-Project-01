const express = require('express');
const router = express.Router();
const appointmentController = require('../controllers/appointmentController');
const { authenticateToken, requireRole } = require('../middleware/auth');

router.get('/', authenticateToken, appointmentController.getAllAppointments);
router.get('/:id', authenticateToken, appointmentController.getAppointmentById);
router.post('/', authenticateToken, requireRole('service', 'director'), appointmentController.createAppointment);
router.post('/:id/cancel', authenticateToken, requireRole('service', 'director'), appointmentController.cancelAppointment);

module.exports = router;
