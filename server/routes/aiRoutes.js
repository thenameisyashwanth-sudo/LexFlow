const express = require('express');
const router = express.Router();
const aiController = require('../controllers/aiController');
const { verifyToken } = require('../middleware/auth');

router.post('/intake', verifyToken, aiController.intakeChat);
router.post('/summarize', verifyToken, aiController.summarizeIntake);

module.exports = router;
