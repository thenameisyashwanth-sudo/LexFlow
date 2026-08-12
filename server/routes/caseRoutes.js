const express = require('express');
const router = express.Router();
const caseController = require('../controllers/caseController');
const { verifyToken, requireRole } = require('../middleware/auth');

router.get('/', verifyToken, caseController.getCases);
router.get('/:id', verifyToken, caseController.getCaseById);
router.patch('/:id/status', verifyToken, caseController.updateCaseStatus);
router.post('/:id/consultations', verifyToken, requireRole(['Lawyer', 'Admin']), caseController.addConsultationNote);

module.exports = router;
