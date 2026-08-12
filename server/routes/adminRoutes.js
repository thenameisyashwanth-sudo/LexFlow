const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { verifyToken, requireRole } = require('../middleware/auth');

router.use(verifyToken);
router.use(requireRole(['Admin']));

router.get('/stats', adminController.getSystemStats);
router.get('/lawyers', adminController.getLawyersList);
router.patch('/lawyers/:id/verify', adminController.toggleLawyerVerification);
router.get('/audit-logs', adminController.getAuditLogs);

module.exports = router;
