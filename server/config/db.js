const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

// In-Memory Fallback Data Store for seamless execution without MySQL setup
const inMemoryStore = {
  users: [
    { user_id: 1, full_name: 'Sarah Jenkins', email: 'client@lexflow.com', password_hash: '$2a$10$3zQxM4hN8G5iU1wK0o6y1.sN2oQ2q2e1Y2u3i4o5p6q7r8s9t0u1v', phone_number: '+1 (555) 123-4567', role: 'Client', created_at: new Date() },
    { user_id: 2, full_name: 'Attn. Marcus Vance', email: 'lawyer@lexflow.com', password_hash: '$2a$10$3zQxM4hN8G5iU1wK0o6y1.sN2oQ2q2e1Y2u3i4o5p6q7r8s9t0u1v', phone_number: '+1 (555) 987-6543', role: 'Lawyer', created_at: new Date() },
    { user_id: 3, full_name: 'System Admin', email: 'admin@lexflow.com', password_hash: '$2a$10$3zQxM4hN8G5iU1wK0o6y1.sN2oQ2q2e1Y2u3i4o5p6q7r8s9t0u1v', phone_number: '+1 (555) 000-1122', role: 'Admin', created_at: new Date() }
  ],
  clients: [
    { client_id: 1, user_id: 1, address: '742 Evergreen Terrace, Springfield', emergency_contact: '+1 (555) 321-7654' }
  ],
  lawyers: [
    { lawyer_id: 1, user_id: 2, bar_license_number: 'BAR-2024-99882', specialization: 'Corporate & Intellectual Property', years_experience: 12, hourly_rate: 250.00, is_verified: 1 }
  ],
  categories: [
    { category_id: 1, category_name: 'Criminal', description: 'Criminal defense, prosecution, and related legal proceedings.' },
    { category_id: 2, category_name: 'Civil', description: 'Civil litigation, dispute resolution, contract disputes, and torts.' },
    { category_id: 3, category_name: 'Family', description: 'Divorce, custody, adoption, alimony, and domestic family law matters.' },
    { category_id: 4, category_name: 'Property', description: 'Real estate disputes, land titles, tenant rights, and property claims.' },
    { category_id: 5, category_name: 'Consumer', description: 'Consumer protection rights, product liability, and service defaults.' },
    { category_id: 6, category_name: 'Employment', description: 'Labor law, workplace discrimination, wrongful termination, and wages.' },
    { category_id: 7, category_name: 'Corporate', description: 'Business organization, mergers, commercial contracts, and compliance.' },
    { category_id: 8, category_name: 'Cyber Crime', description: 'Digital fraud, data breach, unauthorized access, and cyber offenses.' },
    { category_id: 9, category_name: 'Tax', description: 'Taxation compliance, disputes, audits, and statutory assessments.' },
    { category_id: 10, category_name: 'Intellectual Property', description: 'Patents, trademarks, copyrights, trade secrets, and IP enforcement.' }
  ],
  cases: [
    { case_id: 1, client_id: 1, lawyer_id: 1, category_id: 7, title: 'Unlawful Contract Breach by Vendor Corp', priority: 'High', status: 'Consultation Scheduled', created_at: new Date('2026-08-01') },
    { case_id: 2, client_id: 1, lawyer_id: null, category_id: 6, title: 'Disputed Employment Severance Agreement', priority: 'Medium', status: 'New', created_at: new Date('2026-08-10') }
  ],
  aiSummaries: [
    {
      summary_id: 1,
      case_id: 1,
      key_facts: 'Client entered into a vendor agreement on Jan 15, 2026. Vendor failed to deliver core deliverables by agreed deadline of May 30, resulting in financial damages of $45,000.',
      legal_entities_extracted: JSON.stringify({ dates: ['2026-01-15', '2026-05-30'], parties: ['Sarah Jenkins (Client)', 'Apex Supply Co. (Vendor)'], grievance: 'Breach of contract and financial loss.' }),
      recommended_category: 'Corporate',
      assessed_priority: 'High',
      generated_at: new Date('2026-08-01')
    }
  ],
  appointments: [
    { appointment_id: 1, case_id: 1, client_id: 1, lawyer_id: 1, scheduled_time: new Date(Date.now() + 86400000 * 2), status: 'Confirmed', notes: 'Initial strategy review meeting.' }
  ],
  documents: [
    { document_id: 1, case_id: 1, file_name: 'Vendor_Service_Agreement_2026.pdf', file_url: '/uploads/mock-doc-1.pdf', mime_type: 'application/pdf', file_size: 2450000, uploaded_at: new Date() }
  ],
  conversationHistory: [],
  consultations: [
    { consultation_id: 1, case_id: 1, lawyer_id: 1, notes: 'Reviewed non-performance clause. Client requested demand letter formulation.', created_at: new Date() }
  ],
  auditLogs: [
    { log_id: 1, user_id: 1, action: 'CREATE_CASE', target_resource: 'Cases: 1', timestamp: new Date() },
    { log_id: 2, user_id: 2, action: 'UPDATE_CASE_STATUS', target_resource: 'Cases: 1', timestamp: new Date() }
  ]
};

let dbPool = null;
let isUsingMock = false;

const initDb = async () => {
  try {
    const pool = mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'lexflow_db',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });

    // Test connection
    const connection = await pool.getConnection();
    connection.release();
    console.log('✅ MySQL Database Connected Successfully.');
    dbPool = pool;
    return pool;
  } catch (error) {
    console.warn('⚠️ MySQL connection failed:', error.message);
    console.warn('🔄 Falling back to Resilient In-Memory Mock Store for active API testing.');
    isUsingMock = true;
    return null;
  }
};

initDb();

module.exports = {
  getPool: () => dbPool,
  isUsingMock: () => isUsingMock,
  inMemoryStore,
  query: async (sql, params = []) => {
    if (dbPool && !isUsingMock) {
      const [rows] = await dbPool.execute(sql, params);
      return [rows];
    }
    // Simple mock execution responder if needed
    return [[]];
  }
};
