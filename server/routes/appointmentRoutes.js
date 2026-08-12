const express = require('express');
const router = express.Router();
const appointmentController = require('../controllers/appointmentController');
const { verifyToken } = require('../middleware/auth');

router.get('/', verifyToken, appointmentController.getAppointments);
router.post('/book', verifyToken, appointmentController.bookAppointment);
router.patch('/:id/status', verifyToken, appointmentController.updateAppointmentStatus);

module.exports = router;
