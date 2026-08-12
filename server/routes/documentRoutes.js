const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const documentController = require('../controllers/documentController');
const { verifyToken } = require('../middleware/auth');

// Multer disk storage setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});
const upload = multer({ storage });

router.post('/upload', verifyToken, upload.single('document'), documentController.uploadDocument);
router.get('/case/:caseId', verifyToken, documentController.getDocumentsByCase);
router.get('/all', verifyToken, documentController.getAllDocuments);

module.exports = router;
