const db = require('../config/db');

exports.getAppointments = async (req, res, next) => {
  try {
    const { role, client_id, lawyer_id } = req.user;
    const pool = db.getPool();

    if (pool && !db.isUsingMock()) {
      let query = `
        SELECT a.*, c.title as case_title, u_client.full_name as client_name, u_lawyer.full_name as lawyer_name
        FROM Appointments a
        JOIN Cases c ON a.case_id = c.case_id
        JOIN Clients cl ON a.client_id = cl.client_id
        JOIN Users u_client ON cl.user_id = u_client.user_id
        JOIN Lawyers lw ON a.lawyer_id = lw.lawyer_id
        JOIN Users u_lawyer ON lw.user_id = u_lawyer.user_id
      `;
      let params = [];

      if (role === 'Client') {
        query += ` WHERE a.client_id = ?`;
        params.push(client_id || 1);
      } else if (role === 'Lawyer') {
        query += ` WHERE a.lawyer_id = ?`;
        params.push(lawyer_id || 1);
      }

      query += ` ORDER BY a.scheduled_time ASC`;
      const [appointments] = await pool.execute(query, params);

      return res.json({ success: true, appointments });
    } else {
      let appointments = db.inMemoryStore.appointments;
      if (role === 'Client') {
        const cId = client_id || 1;
        appointments = appointments.filter(a => a.client_id === cId);
      } else if (role === 'Lawyer') {
        const lId = lawyer_id || 1;
        appointments = appointments.filter(a => a.lawyer_id === lId);
      }

      const formatted = appointments.map(a => {
        const caseObj = db.inMemoryStore.cases.find(c => c.case_id === a.case_id);
        const clientObj = db.inMemoryStore.clients.find(c => c.client_id === a.client_id);
        const clientUser = clientObj ? db.inMemoryStore.users.find(u => u.user_id === clientObj.user_id) : null;
        const lawyerObj = db.inMemoryStore.lawyers.find(l => l.lawyer_id === a.lawyer_id);
        const lawyerUser = lawyerObj ? db.inMemoryStore.users.find(u => u.user_id === lawyerObj.user_id) : null;

        return {
          ...a,
          case_title: caseObj ? caseObj.title : 'Legal Matter',
          client_name: clientUser ? clientUser.full_name : 'Client',
          lawyer_name: lawyerUser ? lawyerUser.full_name : 'Attn. Marcus Vance'
        };
      });

      return res.json({ success: true, appointments: formatted });
    }
  } catch (error) {
    next(error);
  }
};

exports.bookAppointment = async (req, res, next) => {
  try {
    const { case_id, lawyer_id, scheduled_time, notes } = req.body;
    const clientId = req.user.client_id || 1;

    if (!case_id || !scheduled_time) {
      return res.status(400).json({ success: false, message: 'Case ID and scheduled date/time are required.' });
    }

    const assignedLawyerId = lawyer_id || 1;
    const pool = db.getPool();

    if (pool && !db.isUsingMock()) {
      const [result] = await pool.execute(
        'INSERT INTO Appointments (case_id, client_id, lawyer_id, scheduled_time, status, notes) VALUES (?, ?, ?, ?, ?, ?)',
        [case_id, clientId, assignedLawyerId, new Date(scheduled_time), 'Requested', notes || '']
      );

      // Update case status to Consultation Scheduled
      await pool.execute('UPDATE Cases SET status = "Consultation Scheduled" WHERE case_id = ?', [case_id]);

      return res.status(201).json({
        success: true,
        message: 'Appointment requested successfully.',
        appointment_id: result.insertId
      });
    } else {
      const newAppt = {
        appointment_id: db.inMemoryStore.appointments.length + 1,
        case_id: parseInt(case_id),
        client_id: clientId,
        lawyer_id: parseInt(assignedLawyerId),
        scheduled_time: new Date(scheduled_time),
        status: 'Requested',
        notes: notes || ''
      };
      db.inMemoryStore.appointments.push(newAppt);

      // Update case status
      const caseObj = db.inMemoryStore.cases.find(c => c.case_id === parseInt(case_id));
      if (caseObj) {
        caseObj.status = 'Consultation Scheduled';
      }

      return res.status(201).json({
        success: true,
        message: 'Appointment requested successfully.',
        appointment: newAppt
      });
    }
  } catch (error) {
    next(error);
  }
};

exports.updateAppointmentStatus = async (req, res, next) => {
  try {
    const appointmentId = parseInt(req.params.id);
    const { status } = req.body;

    const allowed = ['Requested', 'Confirmed', 'Rescheduled', 'Completed', 'Cancelled'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ success: false, message: `Invalid status. Allowed values: ${allowed.join(', ')}` });
    }

    const pool = db.getPool();

    if (pool && !db.isUsingMock()) {
      await pool.execute('UPDATE Appointments SET status = ? WHERE appointment_id = ?', [status, appointmentId]);
    } else {
      const appt = db.inMemoryStore.appointments.find(a => a.appointment_id === appointmentId);
      if (appt) {
        appt.status = status;
      }
    }

    return res.json({ success: true, message: `Appointment status updated to ${status}` });
  } catch (error) {
    next(error);
  }
};
