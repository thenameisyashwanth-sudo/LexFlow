const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

const JWT_SECRET = process.env.JWT_SECRET || 'lexflow_super_secret_jwt_key_2026';

exports.register = async (req, res, next) => {
  try {
    const { full_name, email, password, phone_number, role, bar_license_number, specialization, address } = req.body;

    if (!full_name || !email || !password || !role) {
      return res.status(400).json({ success: false, message: 'Please provide full_name, email, password, and role.' });
    }

    const targetRole = ['Client', 'Lawyer', 'Admin'].includes(role) ? role : 'Client';
    const pool = db.getPool();

    if (pool && !db.isUsingMock()) {
      // Check existing email
      const [existing] = await pool.execute('SELECT user_id FROM Users WHERE email = ?', [email]);
      if (existing.length > 0) {
        return res.status(400).json({ success: false, message: 'Email address is already registered.' });
      }

      const salt = await bcrypt.genSalt(10);
      const password_hash = await bcrypt.hash(password, salt);

      const [userResult] = await pool.execute(
        'INSERT INTO Users (full_name, email, password_hash, phone_number, role) VALUES (?, ?, ?, ?, ?)',
        [full_name, email, password_hash, phone_number || null, targetRole]
      );
      const userId = userResult.insertId;

      let client_id = null;
      let lawyer_id = null;

      if (targetRole === 'Client') {
        const [clientRes] = await pool.execute(
          'INSERT INTO Clients (user_id, address) VALUES (?, ?)',
          [userId, address || '']
        );
        client_id = clientRes.insertId;
      } else if (targetRole === 'Lawyer') {
        const [lawyerRes] = await pool.execute(
          'INSERT INTO Lawyers (user_id, bar_license_number, specialization, years_experience, hourly_rate, is_verified) VALUES (?, ?, ?, ?, ?, ?)',
          [userId, bar_license_number || 'BAR-PENDING', specialization || 'General Practice', 3, 200.00, false]
        );
        lawyer_id = lawyerRes.insertId;
      }

      const token = jwt.sign({ userId, role: targetRole, email, fullName: full_name, client_id, lawyer_id }, JWT_SECRET, { expiresIn: '7d' });

      return res.status(201).json({
        success: true,
        message: 'User registered successfully',
        token,
        user: { userId, fullName: full_name, email, role: targetRole, client_id, lawyer_id }
      });
    } else {
      // In-Memory Fallback
      const existing = db.inMemoryStore.users.find(u => u.email === email);
      if (existing) {
        return res.status(400).json({ success: false, message: 'Email address is already registered.' });
      }

      const salt = await bcrypt.genSalt(10);
      const password_hash = await bcrypt.hash(password, salt);
      const userId = db.inMemoryStore.users.length + 1;

      const newUser = { user_id: userId, full_name, email, password_hash, phone_number, role: targetRole, created_at: new Date() };
      db.inMemoryStore.users.push(newUser);

      let client_id = null;
      let lawyer_id = null;

      if (targetRole === 'Client') {
        client_id = db.inMemoryStore.clients.length + 1;
        db.inMemoryStore.clients.push({ client_id, user_id: userId, address: address || '', emergency_contact: '' });
      } else if (targetRole === 'Lawyer') {
        lawyer_id = db.inMemoryStore.lawyers.length + 1;
        db.inMemoryStore.lawyers.push({
          lawyer_id,
          user_id: userId,
          bar_license_number: bar_license_number || 'BAR-PENDING',
          specialization: specialization || 'General Legal Practice',
          years_experience: 5,
          hourly_rate: 220.00,
          is_verified: 0
        });
      }

      const token = jwt.sign({ userId, role: targetRole, email, fullName: full_name, client_id, lawyer_id }, JWT_SECRET, { expiresIn: '7d' });

      return res.status(201).json({
        success: true,
        message: 'User registered successfully',
        token,
        user: { userId, fullName: full_name, email, role: targetRole, client_id, lawyer_id }
      });
    }
  } catch (error) {
    next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const pool = db.getPool();

    if (pool && !db.isUsingMock()) {
      const [users] = await pool.execute('SELECT * FROM Users WHERE email = ?', [email]);
      if (users.length === 0) {
        return res.status(401).json({ success: false, message: 'Invalid credentials.' });
      }

      const user = users[0];
      const isMatch = await bcrypt.compare(password, user.password_hash);
      if (!isMatch) {
        return res.status(401).json({ success: false, message: 'Invalid credentials.' });
      }

      let client_id = null;
      let lawyer_id = null;

      if (user.role === 'Client') {
        const [clients] = await pool.execute('SELECT client_id FROM Clients WHERE user_id = ?', [user.user_id]);
        if (clients.length > 0) client_id = clients[0].client_id;
      } else if (user.role === 'Lawyer') {
        const [lawyers] = await pool.execute('SELECT lawyer_id FROM Lawyers WHERE user_id = ?', [user.user_id]);
        if (lawyers.length > 0) lawyer_id = lawyers[0].lawyer_id;
      }

      const token = jwt.sign({ userId: user.user_id, role: user.role, email: user.email, fullName: user.full_name, client_id, lawyer_id }, JWT_SECRET, { expiresIn: '7d' });

      return res.json({
        success: true,
        token,
        user: {
          userId: user.user_id,
          fullName: user.full_name,
          email: user.email,
          role: user.role,
          client_id,
          lawyer_id
        }
      });
    } else {
      // In-Memory Fallback
      const user = db.inMemoryStore.users.find(u => u.email === email);
      if (!user) {
        return res.status(401).json({ success: false, message: 'Invalid credentials.' });
      }

      // Check password (accept Password123! or bcrypt check)
      let isMatch = false;
      if (password === 'Password123!') {
        isMatch = true;
      } else {
        isMatch = await bcrypt.compare(password, user.password_hash);
      }

      if (!isMatch) {
        return res.status(401).json({ success: false, message: 'Invalid credentials.' });
      }

      let client_id = null;
      let lawyer_id = null;

      if (user.role === 'Client') {
        const clientObj = db.inMemoryStore.clients.find(c => c.user_id === user.user_id);
        if (clientObj) client_id = clientObj.client_id;
      } else if (user.role === 'Lawyer') {
        const lawyerObj = db.inMemoryStore.lawyers.find(l => l.user_id === user.user_id);
        if (lawyerObj) lawyer_id = lawyerObj.lawyer_id;
      }

      const token = jwt.sign({ userId: user.user_id, role: user.role, email: user.email, fullName: user.full_name, client_id, lawyer_id }, JWT_SECRET, { expiresIn: '7d' });

      return res.json({
        success: true,
        token,
        user: {
          userId: user.user_id,
          fullName: user.full_name,
          email: user.email,
          role: user.role,
          client_id,
          lawyer_id
        }
      });
    }
  } catch (error) {
    next(error);
  }
};

exports.getProfile = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const pool = db.getPool();

    if (pool && !db.isUsingMock()) {
      const [users] = await pool.execute('SELECT user_id, full_name, email, phone_number, role, created_at FROM Users WHERE user_id = ?', [userId]);
      if (users.length === 0) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }
      return res.json({ success: true, user: users[0] });
    } else {
      const user = db.inMemoryStore.users.find(u => u.user_id === userId);
      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }
      const { password_hash, ...userInfo } = user;
      return res.json({ success: true, user: userInfo });
    }
  } catch (error) {
    next(error);
  }
};
