import React, { useState, useEffect } from 'react';
import axiosInstance from '../api/axiosInstance';
import { useAuth } from '../context/AuthContext';
import { Calendar, Clock, Plus, CheckCircle, XCircle, AlertCircle } from 'lucide-react';

const AppointmentsPage = () => {
  const [appointments, setAppointments] = useState([]);
  const [cases, setCases] = useState([]);
  const [selectedCaseId, setSelectedCaseId] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);

  const { role } = useAuth();

  useEffect(() => {
    fetchAppointments();
    if (role === 'Client') fetchCases();
  }, [role]);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const res = await axiosInstance.get('/appointments');
      if (res.data.success) {
        setAppointments(res.data.appointments);
      }
    } catch (err) {
      console.error('Failed to fetch appointments:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCases = async () => {
    try {
      const res = await axiosInstance.get('/cases');
      if (res.data.success && res.data.cases.length > 0) {
        setCases(res.data.cases);
        setSelectedCaseId(res.data.cases[0].case_id);
      }
    } catch (err) {
      console.error('Failed to fetch cases:', err);
    }
  };

  const handleBook = async (e) => {
    e.preventDefault();
    if (!selectedCaseId || !scheduledTime) return;
    setBooking(true);

    try {
      const res = await axiosInstance.post('/appointments/book', {
        case_id: selectedCaseId,
        scheduled_time: scheduledTime,
        notes
      });
      if (res.data.success) {
        setNotes('');
        setScheduledTime('');
        fetchAppointments();
      }
    } catch (err) {
      console.error('Booking failed:', err);
    } finally {
      setBooking(false);
    }
  };

  const handleStatusUpdate = async (id, status) => {
    try {
      const res = await axiosInstance.patch(`/appointments/${id}/status`, { status });
      if (res.data.success) {
        fetchAppointments();
      }
    } catch (err) {
      console.error('Status update failed:', err);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="pb-4 border-b border-slate-800">
        <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
          <Calendar className="w-6 h-6 text-amber-400" />
          Attorney Consultation Schedule & Slot Selector
        </h1>
        <p className="text-slate-400 text-xs mt-1">
          Reserve consultation slots with assigned legal counsel and track appointment statuses.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 1 Col: Book Consultation Slot (For Clients) */}
        {role === 'Client' && (
          <div className="glass-card p-6 rounded-2xl border border-slate-800 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-amber-400" />
              Reserve Consultation Slot
            </h3>

            {cases.length === 0 ? (
              <p className="text-xs text-slate-400">
                Please create a case brief via AI Intake first before booking a consultation.
              </p>
            ) : (
              <form onSubmit={handleBook} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 uppercase mb-1">
                    Target Legal Case
                  </label>
                  <select
                    value={selectedCaseId}
                    onChange={(e) => setSelectedCaseId(e.target.value)}
                    className="w-full p-2.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    {cases.map(c => (
                      <option key={c.case_id} value={c.case_id}>{c.title}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-300 uppercase mb-1">
                    Select Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={scheduledTime}
                    onChange={(e) => setScheduledTime(e.target.value)}
                    className="w-full p-2.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-300 uppercase mb-1">
                    Meeting Objective / Notes
                  </label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Briefly state your preferred topics for this consultation..."
                    className="w-full p-2.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={booking}
                  className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20 transition-all disabled:opacity-40"
                >
                  {booking ? 'Submitting Request...' : 'Confirm Reservation Request'}
                </button>
              </form>
            )}
          </div>
        )}

        {/* Right 2 Cols (or full if Lawyer/Admin): Scheduled Appointments List */}
        <div className={role === 'Client' ? 'lg:col-span-2 space-y-4' : 'lg:col-span-3 space-y-4'}>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-400" />
            Scheduled Consultations ({appointments.length})
          </h3>

          {loading ? (
            <div className="glass-card p-8 text-center text-slate-400 text-xs">
              Loading calendar slots...
            </div>
          ) : appointments.length === 0 ? (
            <div className="glass-card p-8 text-center text-slate-400 text-xs">
              No consultations scheduled.
            </div>
          ) : (
            <div className="space-y-3">
              {appointments.map(appt => (
                <div key={appt.appointment_id} className="glass-card p-4 rounded-2xl border border-slate-800 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold text-white">{appt.case_title}</h4>
                      <div className="text-xs text-slate-400 flex items-center space-x-3 mt-1">
                        <span>Client: <strong className="text-slate-200">{appt.client_name}</strong></span>
                        <span>•</span>
                        <span>Counsel: <strong className="text-slate-200">{appt.lawyer_name}</strong></span>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <span className="px-2.5 py-1 rounded text-xs font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                        {appt.status}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800/80 flex items-center justify-between text-xs text-slate-300">
                    <div className="flex items-center space-x-2">
                      <Clock className="w-4 h-4 text-amber-400" />
                      <span>{new Date(appt.scheduled_time).toLocaleString()}</span>
                    </div>

                    {/* Action buttons for Lawyer/Admin */}
                    {role !== 'Client' && (
                      <div className="flex items-center space-x-2">
                        {appt.status !== 'Confirmed' && (
                          <button
                            onClick={() => handleStatusUpdate(appt.appointment_id, 'Confirmed')}
                            className="px-2.5 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold"
                          >
                            Confirm
                          </button>
                        )}
                        {appt.status !== 'Completed' && (
                          <button
                            onClick={() => handleStatusUpdate(appt.appointment_id, 'Completed')}
                            className="px-2.5 py-1 rounded bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 border border-blue-500/30 text-[10px] font-bold"
                          >
                            Mark Completed
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AppointmentsPage;
