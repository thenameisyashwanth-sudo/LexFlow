import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axiosInstance from '../api/axiosInstance';
import StatusStepper from '../components/StatusStepper';
import CaseBriefCard from '../components/CaseBriefCard';
import { 
  Sparkles, 
  PlusCircle, 
  FolderLock, 
  Calendar, 
  Clock, 
  Scale, 
  ChevronRight,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';

const ClientDashboard = () => {
  const [cases, setCases] = useState([]);
  const [selectedCase, setSelectedCase] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [caseRes, apptRes] = await Promise.all([
        axiosInstance.get('/cases'),
        axiosInstance.get('/appointments')
      ]);

      if (caseRes.data.success) {
        const caseList = caseRes.data.cases;
        setCases(caseList);
        if (caseList.length > 0) {
          setSelectedCase(caseList[0]);
        }
      }

      if (apptRes.data.success) {
        setAppointments(apptRes.data.appointments);
      }
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="relative rounded-3xl bg-gradient-to-r from-slate-900 via-slate-900 to-amber-950/40 p-6 md:p-8 border border-slate-800 overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-[100px] pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Legal Assistant Active</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
              Client Legal Portal & Intake Engine
            </h1>
            <p className="text-slate-400 text-sm max-w-xl">
              Track active legal proceedings, schedule consultations with verified legal counsel, or launch an instant AI paralegal intake session.
            </p>
          </div>

          <button
            onClick={() => navigate('/intake')}
            className="inline-flex items-center justify-center px-5 py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:from-amber-300 hover:to-amber-500 text-slate-950 font-bold text-sm shadow-xl shadow-amber-500/20 transition-all transform hover:-translate-y-0.5"
          >
            <PlusCircle className="w-5 h-5 mr-2" />
            Start New AI Intake
          </button>
        </div>
      </div>

      {/* Selected Case Active Milestone Progress */}
      {selectedCase && (
        <div className="glass-card rounded-2xl p-6 border border-slate-800 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
            <div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Active Case Milestone Tracker
              </span>
              <h2 className="text-xl font-extrabold text-white flex items-center gap-2 mt-0.5">
                <Scale className="w-5 h-5 text-amber-400" />
                {selectedCase.title}
              </h2>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-xs text-slate-400">Assigned Counsel:</span>
              <span className="text-xs font-bold text-slate-200 px-3 py-1 rounded-lg bg-slate-800 border border-slate-700">
                {selectedCase.lawyer_name || 'Legal Team'}
              </span>
            </div>
          </div>

          {/* Stepper */}
          <StatusStepper currentStatus={selectedCase.status} />
        </div>
      )}

      {/* Main Grid: Cases vs Appointments */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: My Active Cases */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <FolderLock className="w-5 h-5 text-amber-400" />
              My Cases ({cases.length})
            </h2>
          </div>

          {loading ? (
            <div className="glass-card rounded-2xl p-12 text-center text-slate-400">
              <div className="w-8 h-8 border-4 border-amber-500/30 border-t-amber-500 rounded-full animate-spin mx-auto mb-3"></div>
              <span>Loading legal cases...</span>
            </div>
          ) : cases.length === 0 ? (
            <div className="glass-card rounded-2xl p-10 text-center border border-slate-800 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-400 flex items-center justify-center mx-auto">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white">No Active Cases Found</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                You haven't initialized any legal cases yet. Start an interactive intake session with our AI Paralegal to construct your structured case brief.
              </p>
              <button
                onClick={() => navigate('/intake')}
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-md"
              >
                Launch AI Intake Now
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {cases.map((c) => (
                <CaseBriefCard
                  key={c.case_id}
                  caseData={c}
                  onClick={() => setSelectedCase(c)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Right 1 Col: Upcoming Consultations */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-amber-400" />
              Consultations ({appointments.length})
            </h2>
            <Link to="/appointments" className="text-xs font-bold text-amber-400 hover:underline flex items-center">
              Schedule <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
            </Link>
          </div>

          <div className="glass-card rounded-2xl p-5 border border-slate-800 space-y-4">
            {appointments.length === 0 ? (
              <div className="text-center py-6 text-slate-400 text-xs space-y-2">
                <Clock className="w-8 h-8 text-slate-600 mx-auto" />
                <p>No upcoming consultation slots reserved.</p>
                <Link
                  to="/appointments"
                  className="inline-block pt-2 text-xs font-bold text-amber-400 hover:underline"
                >
                  Book Attorney Consultation
                </Link>
              </div>
            ) : (
              appointments.map((appt) => (
                <div key={appt.appointment_id} className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-200">{appt.case_title}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-amber-500/20 text-amber-400 border border-amber-500/30">
                      {appt.status}
                    </span>
                  </div>
                  <div className="text-slate-400 flex items-center space-x-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-400" />
                    <span>{new Date(appt.scheduled_time).toLocaleString()}</span>
                  </div>
                  <div className="text-slate-400 text-[11px]">
                    With: <strong className="text-slate-300">{appt.lawyer_name}</strong>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClientDashboard;
