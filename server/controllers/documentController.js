const db = require('../config/db');

exports.uploadDocument = async (req, res, next) => {
  try {
    const { case_id, file_name, mime_type, file_size } = req.body;

    if (!case_id) {
      return res.status(400).json({ success: false, message: 'Case ID is required.' });
    }

    const uploadedFileName = req.file ? req.file.originalname : (file_name || 'Legal_Evidence_Document.pdf');
    const uploadedMime = req.file ? req.file.mimetype : (mime_type || 'application/pdf');
    const uploadedSize = req.file ? req.file.size : (file_size || 1024 * 500);
    const fileUrl = req.file ? `/uploads/${req.file.filename}` : `/uploads/simulated_${Date.now()}_${uploadedFileName}`;

    const pool = db.getPool();

    if (pool && !db.isUsingMock()) {
      const [result] = await pool.execute(
        'INSERT INTO Documents (case_id, file_name, file_url, mime_type, file_size) VALUES (?, ?, ?, ?, ?)',
        [case_id, uploadedFileName, fileUrl, uploadedMime, uploadedSize]
      );

      // Auto update case milestone status to Documents Submitted if New/Consultation Scheduled
      await pool.execute(
        'UPDATE Cases SET status = "Documents Submitted" WHERE case_id = ? AND status IN ("New", "Consultation Scheduled")',
        [case_id]
      );

      return res.status(201).json({
        success: true,
        message: 'Document uploaded successfully.',
        document_id: result.insertId,
        document: {
          document_id: result.insertId,
          case_id,
          file_name: uploadedFileName,
          file_url: fileUrl,
          mime_type: uploadedMime,
          file_size: uploadedSize,
          uploaded_at: new Date()
        }
      });
    } else {
      const newDoc = {
        document_id: db.inMemoryStore.documents.length + 1,
        case_id: parseInt(case_id),
        file_name: uploadedFileName,
        file_url: fileUrl,
        mime_type: uploadedMime,
        file_size: parseInt(uploadedSize),
        uploaded_at: new Date()
      };
      db.inMemoryStore.documents.push(newDoc);

      const caseObj = db.inMemoryStore.cases.find(c => c.case_id === parseInt(case_id));
      if (caseObj && ['New', 'Consultation Scheduled'].includes(caseObj.status)) {
        caseObj.status = 'Documents Submitted';
      }

      return res.status(201).json({
        success: true,
        message: 'Document uploaded successfully.',
        document: newDoc
      });
    }
  } catch (error) {
    next(error);
  }
};

exports.getDocumentsByCase = async (req, res, next) => {
  try {
    const caseId = parseInt(req.params.caseId);
    const pool = db.getPool();

    if (pool && !db.isUsingMock()) {
      const [documents] = await pool.execute('SELECT * FROM Documents WHERE case_id = ? ORDER BY uploaded_at DESC', [caseId]);
      return res.json({ success: true, documents });
    } else {
      const documents = db.inMemoryStore.documents.filter(d => d.case_id === caseId);
      return res.json({ success: true, documents: documents.reverse() });
    }
  } catch (error) {
    next(error);
  }
};

exports.getAllDocuments = async (req, res, next) => {
  try {
    const { role, client_id, lawyer_id } = req.user;
    const pool = db.getPool();

    if (pool && !db.isUsingMock()) {
      let query = `
        SELECT d.*, c.title as case_title
        FROM Documents d
        JOIN Cases c ON d.case_id = c.case_id
      `;
      let params = [];

      if (role === 'Client') {
        query += ` WHERE c.client_id = ?`;
        params.push(client_id || 1);
      } else if (role === 'Lawyer') {
        query += ` WHERE c.lawyer_id = ? OR c.lawyer_id IS NULL`;
        params.push(lawyer_id || 1);
      }

      query += ` ORDER BY d.uploaded_at DESC`;
      const [documents] = await pool.execute(query, params);

      return res.json({ success: true, documents });
    } else {
      let docs = db.inMemoryStore.documents;
      const formatted = docs.map(d => {
        const c = db.inMemoryStore.cases.find(c => c.case_id === d.case_id);
        return {
          ...d,
          case_title: c ? c.title : 'Legal Case'
        };
      });

      return res.json({ success: true, documents: formatted.reverse() });
    }
  } catch (error) {
    next(error);
  }
};
