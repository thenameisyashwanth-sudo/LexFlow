const db = require('../config/db');

exports.getCases = async (req, res, next) => {
  try {
    const { role, userId, client_id, lawyer_id } = req.user;
    const pool = db.getPool();

    if (pool && !db.isUsingMock()) {
      let query = `
        SELECT c.*, cat.category_name, u_client.full_name as client_name, u_lawyer.full_name as lawyer_name,
               ais.key_facts, ais.legal_entities_extracted, ais.assessed_priority
        FROM Cases c
        LEFT JOIN CaseCategories cat ON c.category_id = cat.category_id
        LEFT JOIN Clients cl ON c.client_id = cl.client_id
        LEFT JOIN Users u_client ON cl.user_id = u_client.user_id
        LEFT JOIN Lawyers lw ON c.lawyer_id = lw.lawyer_id
        LEFT JOIN Users u_lawyer ON lw.user_id = u_lawyer.user_id
        LEFT JOIN AISummaries ais ON c.case_id = ais.case_id
      `;
      let params = [];

      if (role === 'Client') {
        query += ` WHERE c.client_id = ?`;
        params.push(client_id || 1);
      } else if (role === 'Lawyer') {
        query += ` WHERE c.lawyer_id = ? OR c.lawyer_id IS NULL`;
        params.push(lawyer_id || 1);
      }

      query += ` ORDER BY c.created_at DESC`;
      const [cases] = await pool.execute(query, params);

      const formatted = cases.map(c => {
        let entities = null;
        try {
          entities = typeof c.legal_entities_extracted === 'string' ? JSON.parse(c.legal_entities_extracted) : c.legal_entities_extracted;
        } catch (e) {
          entities = null;
        }
        return { ...c, legal_entities_extracted: entities };
      });

      return res.json({ success: true, cases: formatted });
    } else {
      // In-Memory Fallback
      let cases = db.inMemoryStore.cases;
      if (role === 'Client') {
        const cId = client_id || 1;
        cases = cases.filter(c => c.client_id === cId);
      } else if (role === 'Lawyer') {
        const lId = lawyer_id || 1;
        cases = cases.filter(c => c.lawyer_id === lId || !c.lawyer_id);
      }

      const formatted = cases.map(c => {
        const cat = db.inMemoryStore.categories.find(cat => cat.category_id === c.category_id);
        const clientObj = db.inMemoryStore.clients.find(cl => cl.client_id === c.client_id);
        const clientUser = clientObj ? db.inMemoryStore.users.find(u => u.user_id === clientObj.user_id) : null;
        const lawyerObj = db.inMemoryStore.lawyers.find(l => l.lawyer_id === c.lawyer_id);
        const lawyerUser = lawyerObj ? db.inMemoryStore.users.find(u => u.user_id === lawyerObj.user_id) : null;
        const summary = db.inMemoryStore.aiSummaries.find(s => s.case_id === c.case_id);

        let entities = null;
        if (summary && summary.legal_entities_extracted) {
          try {
            entities = typeof summary.legal_entities_extracted === 'string' ? JSON.parse(summary.legal_entities_extracted) : summary.legal_entities_extracted;
          } catch (e) {
            entities = null;
          }
        }

        return {
          ...c,
          category_name: cat ? cat.category_name : 'General',
          client_name: clientUser ? clientUser.full_name : 'Client',
          lawyer_name: lawyerUser ? lawyerUser.full_name : 'Unassigned',
          key_facts: summary ? summary.key_facts : null,
          legal_entities_extracted: entities,
          assessed_priority: summary ? summary.assessed_priority : c.priority
        };
      });

      return res.json({ success: true, cases: formatted.reverse() });
    }
  } catch (error) {
    next(error);
  }
};

exports.getCaseById = async (req, res, next) => {
  try {
    const caseId = parseInt(req.params.id);
    const pool = db.getPool();

    if (pool && !db.isUsingMock()) {
      const [cases] = await pool.execute(`
        SELECT c.*, cat.category_name, u_client.full_name as client_name, u_client.email as client_email, u_lawyer.full_name as lawyer_name,
               ais.key_facts, ais.legal_entities_extracted, ais.recommended_category, ais.assessed_priority
        FROM Cases c
        LEFT JOIN CaseCategories cat ON c.category_id = cat.category_id
        LEFT JOIN Clients cl ON c.client_id = cl.client_id
        LEFT JOIN Users u_client ON cl.user_id = u_client.user_id
        LEFT JOIN Lawyers lw ON c.lawyer_id = lw.lawyer_id
        LEFT JOIN Users u_lawyer ON lw.user_id = u_lawyer.user_id
        LEFT JOIN AISummaries ais ON c.case_id = ais.case_id
        WHERE c.case_id = ?
      `, [caseId]);

      if (cases.length === 0) {
        return res.status(404).json({ success: false, message: 'Case not found' });
      }

      const caseData = cases[0];
      try {
        caseData.legal_entities_extracted = typeof caseData.legal_entities_extracted === 'string'
          ? JSON.parse(caseData.legal_entities_extracted)
          : caseData.legal_entities_extracted;
      } catch (e) {
        caseData.legal_entities_extracted = null;
      }

      // Fetch documents, consultations, and appointments
      const [documents] = await pool.execute('SELECT * FROM Documents WHERE case_id = ? ORDER BY uploaded_at DESC', [caseId]);
      const [consultations] = await pool.execute(`
        SELECT con.*, u.full_name as lawyer_name
        FROM Consultations con
        JOIN Lawyers lw ON con.lawyer_id = lw.lawyer_id
        JOIN Users u ON lw.user_id = u.user_id
        WHERE con.case_id = ? ORDER BY con.created_at DESC
      `, [caseId]);
      const [appointments] = await pool.execute('SELECT * FROM Appointments WHERE case_id = ? ORDER BY scheduled_time ASC', [caseId]);

      return res.json({
        success: true,
        case: caseData,
        documents,
        consultations,
        appointments
      });
    } else {
      // In-Memory Fallback
      const caseItem = db.inMemoryStore.cases.find(c => c.case_id === caseId);
      if (!caseItem) {
        return res.status(404).json({ success: false, message: 'Case not found' });
      }

      const cat = db.inMemoryStore.categories.find(cat => cat.category_id === caseItem.category_id);
      const clientObj = db.inMemoryStore.clients.find(cl => cl.client_id === caseItem.client_id);
      const clientUser = clientObj ? db.inMemoryStore.users.find(u => u.user_id === clientObj.user_id) : null;
      const lawyerObj = db.inMemoryStore.lawyers.find(l => l.lawyer_id === caseItem.lawyer_id);
      const lawyerUser = lawyerObj ? db.inMemoryStore.users.find(u => u.user_id === lawyerObj.user_id) : null;
      const summary = db.inMemoryStore.aiSummaries.find(s => s.case_id === caseId);

      let entities = null;
      if (summary && summary.legal_entities_extracted) {
        try {
          entities = typeof summary.legal_entities_extracted === 'string' ? JSON.parse(summary.legal_entities_extracted) : summary.legal_entities_extracted;
        } catch (e) {
          entities = null;
        }
      }

      const documents = db.inMemoryStore.documents.filter(d => d.case_id === caseId);
      const consultations = db.inMemoryStore.consultations.filter(c => c.case_id === caseId).map(con => {
        const lw = db.inMemoryStore.lawyers.find(l => l.lawyer_id === con.lawyer_id);
        const usr = lw ? db.inMemoryStore.users.find(u => u.user_id === lw.user_id) : null;
        return { ...con, lawyer_name: usr ? usr.full_name : 'Attn. Marcus Vance' };
      });
      const appointments = db.inMemoryStore.appointments.filter(a => a.case_id === caseId);

      return res.json({
        success: true,
        case: {
          ...caseItem,
          category_name: cat ? cat.category_name : 'General',
          client_name: clientUser ? clientUser.full_name : 'Client',
          client_email: clientUser ? clientUser.email : 'client@lexflow.com',
          lawyer_name: lawyerUser ? lawyerUser.full_name : 'Unassigned',
          key_facts: summary ? summary.key_facts : null,
          legal_entities_extracted: entities,
          recommended_category: summary ? summary.recommended_category : 'Corporate',
          assessed_priority: summary ? summary.assessed_priority : caseItem.priority
        },
        documents,
        consultations,
        appointments
      });
    }
  } catch (error) {
    next(error);
  }
};

exports.updateCaseStatus = async (req, res, next) => {
  try {
    const caseId = parseInt(req.params.id);
    const { status } = req.body;

    const allowedStatuses = ['New', 'Consultation Scheduled', 'Documents Submitted', 'Case Filed', 'Hearing', 'Judgment', 'Closed'];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: `Invalid status. Allowed values: ${allowedStatuses.join(', ')}` });
    }

    const pool = db.getPool();

    if (pool && !db.isUsingMock()) {
      await pool.execute('UPDATE Cases SET status = ? WHERE case_id = ?', [status, caseId]);
      await pool.execute('INSERT INTO AuditLogs (user_id, action, target_resource) VALUES (?, ?, ?)', [req.user.userId, 'UPDATE_CASE_STATUS', `Cases:${caseId} -> ${status}`]);
    } else {
      const caseObj = db.inMemoryStore.cases.find(c => c.case_id === caseId);
      if (caseObj) {
        caseObj.status = status;
      }
      db.inMemoryStore.auditLogs.push({
        log_id: db.inMemoryStore.auditLogs.length + 1,
        user_id: req.user.userId,
        action: 'UPDATE_CASE_STATUS',
        target_resource: `Cases:${caseId} -> ${status}`,
        timestamp: new Date()
      });
    }

    return res.json({ success: true, message: `Case status updated to ${status}` });
  } catch (error) {
    next(error);
  }
};

exports.addConsultationNote = async (req, res, next) => {
  try {
    const caseId = parseInt(req.params.id);
    const { notes } = req.body;
    const lawyerId = req.user.lawyer_id || 1;

    if (!notes || notes.trim() === '') {
      return res.status(400).json({ success: false, message: 'Consultation notes text is required.' });
    }

    const pool = db.getPool();

    if (pool && !db.isUsingMock()) {
      const [resIns] = await pool.execute(
        'INSERT INTO Consultations (case_id, lawyer_id, notes) VALUES (?, ?, ?)',
        [caseId, lawyerId, notes]
      );
      await pool.execute(
        'INSERT INTO AuditLogs (user_id, action, target_resource) VALUES (?, ?, ?)',
        [req.user.userId, 'ADD_CONSULTATION_NOTE', `Cases:${caseId}`]
      );
      return res.status(201).json({ success: true, message: 'Consultation note added.', consultation_id: resIns.insertId });
    } else {
      const newCon = {
        consultation_id: db.inMemoryStore.consultations.length + 1,
        case_id: caseId,
        lawyer_id: lawyerId,
        notes,
        created_at: new Date()
      };
      db.inMemoryStore.consultations.push(newCon);

      db.inMemoryStore.auditLogs.push({
        log_id: db.inMemoryStore.auditLogs.length + 1,
        user_id: req.user.userId,
        action: 'ADD_CONSULTATION_NOTE',
        target_resource: `Cases:${caseId}`,
        timestamp: new Date()
      });

      return res.status(201).json({ success: true, message: 'Consultation note added.', consultation: newCon });
    }
  } catch (error) {
    next(error);
  }
};
