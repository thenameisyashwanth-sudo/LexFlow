const db = require('../config/db');

exports.getSystemStats = async (req, res, next) => {
  try {
    const pool = db.getPool();

    if (pool && !db.isUsingMock()) {
      const [[{ totalCases }]] = await pool.execute('SELECT COUNT(*) as totalCases FROM Cases');
      const [[{ totalUsers }]] = await pool.execute('SELECT COUNT(*) as totalUsers FROM Users');
      const [[{ totalLawyers }]] = await pool.execute('SELECT COUNT(*) as totalLawyers FROM Lawyers');
      const [[{ totalDocuments }]] = await pool.execute('SELECT COUNT(*) as totalDocuments FROM Documents');

      const [priorityBreakdown] = await pool.execute('SELECT priority, COUNT(*) as count FROM Cases GROUP BY priority');
      const [categoryDistribution] = await pool.execute(`
        SELECT cat.category_name, COUNT(c.case_id) as count
        FROM CaseCategories cat
        LEFT JOIN Cases c ON cat.category_id = c.category_id
        GROUP BY cat.category_id, cat.category_name
      `);

      return res.json({
        success: true,
        stats: {
          totalCases,
          totalUsers,
          totalLawyers,
          totalDocuments,
          priorityBreakdown,
          categoryDistribution
        }
      });
    } else {
      const cases = db.inMemoryStore.cases;
      const totalCases = cases.length;
      const totalUsers = db.inMemoryStore.users.length;
      const totalLawyers = db.inMemoryStore.lawyers.length;
      const totalDocuments = db.inMemoryStore.documents.length;

      // Priority Breakdown
      const pCounts = {};
      cases.forEach(c => {
        pCounts[c.priority] = (pCounts[c.priority] || 0) + 1;
      });
      const priorityBreakdown = Object.keys(pCounts).map(p => ({ priority: p, count: pCounts[p] }));

      // Category Distribution
      const cCounts = {};
      cases.forEach(c => {
        const cat = db.inMemoryStore.categories.find(cat => cat.category_id === c.category_id);
        const name = cat ? cat.category_name : 'General';
        cCounts[name] = (cCounts[name] || 0) + 1;
      });
      const categoryDistribution = Object.keys(cCounts).map(name => ({ category_name: name, count: cCounts[name] }));

      return res.json({
        success: true,
        stats: {
          totalCases,
          totalUsers,
          totalLawyers,
          totalDocuments,
          priorityBreakdown,
          categoryDistribution
        }
      });
    }
  } catch (error) {
    next(error);
  }
};

exports.getLawyersList = async (req, res, next) => {
  try {
    const pool = db.getPool();

    if (pool && !db.isUsingMock()) {
      const [lawyers] = await pool.execute(`
        SELECT l.*, u.full_name, u.email, u.phone_number
        FROM Lawyers l
        JOIN Users u ON l.user_id = u.user_id
        ORDER BY l.lawyer_id DESC
      `);
      return res.json({ success: true, lawyers });
    } else {
      const lawyers = db.inMemoryStore.lawyers.map(l => {
        const u = db.inMemoryStore.users.find(usr => usr.user_id === l.user_id);
        return {
          ...l,
          full_name: u ? u.full_name : 'Attn. Legal Counsel',
          email: u ? u.email : 'lawyer@lexflow.com',
          phone_number: u ? u.phone_number : '+1 (555) 987-6543'
        };
      });
      return res.json({ success: true, lawyers });
    }
  } catch (error) {
    next(error);
  }
};

exports.toggleLawyerVerification = async (req, res, next) => {
  try {
    const lawyerId = parseInt(req.params.id);
    const { is_verified } = req.body;

    const pool = db.getPool();

    if (pool && !db.isUsingMock()) {
      await pool.execute('UPDATE Lawyers SET is_verified = ? WHERE lawyer_id = ?', [is_verified ? 1 : 0, lawyerId]);
      await pool.execute('INSERT INTO AuditLogs (user_id, action, target_resource) VALUES (?, ?, ?)', [req.user.userId, 'TOGGLE_LAWYER_VERIFICATION', `Lawyers:${lawyerId} -> ${is_verified}`]);
    } else {
      const lawyer = db.inMemoryStore.lawyers.find(l => l.lawyer_id === lawyerId);
      if (lawyer) {
        lawyer.is_verified = is_verified ? 1 : 0;
      }
      db.inMemoryStore.auditLogs.push({
        log_id: db.inMemoryStore.auditLogs.length + 1,
        user_id: req.user.userId,
        action: 'TOGGLE_LAWYER_VERIFICATION',
        target_resource: `Lawyers:${lawyerId} -> ${is_verified}`,
        timestamp: new Date()
      });
    }

    return res.json({ success: true, message: `Lawyer verification status updated to ${is_verified}` });
  } catch (error) {
    next(error);
  }
};

exports.getAuditLogs = async (req, res, next) => {
  try {
    const pool = db.getPool();

    if (pool && !db.isUsingMock()) {
      const [logs] = await pool.execute(`
        SELECT al.*, u.full_name, u.email, u.role
        FROM AuditLogs al
        LEFT JOIN Users u ON al.user_id = u.user_id
        ORDER BY al.timestamp DESC
        LIMIT 50
      `);
      return res.json({ success: true, auditLogs: logs });
    } else {
      const logs = db.inMemoryStore.auditLogs.map(l => {
        const u = db.inMemoryStore.users.find(usr => usr.user_id === l.user_id);
        return {
          ...l,
          full_name: u ? u.full_name : 'System User',
          email: u ? u.email : 'user@lexflow.com',
          role: u ? u.role : 'User'
        };
      });
      return res.json({ success: true, auditLogs: logs.reverse() });
    }
  } catch (error) {
    next(error);
  }
};
