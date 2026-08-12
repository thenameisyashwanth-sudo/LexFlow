import React, { useState, useEffect } from 'react';
import axiosInstance from '../api/axiosInstance';
import StatusStepper from '../components/StatusStepper';
import CaseBriefCard from '../components/CaseBriefCard';
import { 
  Briefcase, 
  Sparkles, 
  FileText, 
  Calendar, 
  CheckCircle, 
  Plus, 
  Clock, 
  AlertCircle,
  Tag,
  User,
  Send
} from 'lucide-react';

const LawyerDashboard = () => {
  const [cases, setCases] = useState([]);
  const [selectedCase, setSelectedCase] = useState(null);
  const [caseDetails, setCaseDetails] = useState(null);
  const [newNote, setNewNote] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [submittingNote, setSubmittingNote] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCases();
  }, []);

  const fetchCases = async () => {
    try {
      setLoading(true);
      const res = await axiosInstance.get('/cases');
      if (res.data.success) {
        setCases(res.data.cases);
        if (res.data.cases.length > 0) {
          handleSelectCase(res.data.cases[0]);
        }
      }
    } catch (err) {
      console.error('Error fetching lawyer cases:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectCase = async (caseObj) => {
    setSelectedCase(caseObj);
    try {
      const res = await axiosInstance.get(`/cases/${caseObj.case_id}`);
      if (res.data.success) {
        setCaseDetails(res.data);
      }
    } catch (err) {
      console.error('Error fetching case details:', err);
    }
  };

  const handleStatusChange = async (newStatus) => {
    if (!selectedCase) return;
    setUpdatingStatus(true);
    try {
      const res = await axiosInstance.patch(`/cases/${selectedCase.case_id}/status`, { status: newStatus });
      if (res.data.success) {
        setSelectedCase(prev => ({ ...prev, status: newStatus }));
        fetchCases();
      }
    } catch (err) {
      console.error('Failed to update status:', err);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleAddConsultationNote = async (e) => {
    e.preventDefault();
    if (!newNote.trim() || !selectedCase) return;
    setSubmittingNote(true);

    try {
      const res = await axiosInstance.post(`/cases/${selectedCase.case_id}/consultations`, { notes: newNote });
      if (res.data.success) {
        setNewNote('');
        handleSelectCase(selectedCase);
      }
    } catch (err) {
      console.error('Failed to add consultation note:', err);
    } finally {
      setSubmittingNote(false);
    }
  };

  const STATUSES = ['New', 'Consultation Scheduled', 'Documents Submitted', 'Case Filed', 'Hearing', 'Judgment', 'Closed'];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
            <Briefcase className="w-6 h-6 text-amber-400" />
            Attorney Workspace & Case Brief Review
          </h1>
          <p className="text-slate-400 text-xs mt-1">
            Review AI-generated intake briefs, manage case milestone progression, and log consultation notes.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <span className="text-xs text-slate-400">Total Active Cases:</span>
          <span className="text-sm font-bold text-amber-400 px-3 py-1 rounded-xl bg-slate-900 border border-slate-800">
            {cases.length}
          </span>
        </div>
      </div>

      {/* Main Grid: Cases List vs Detailed Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 1 Col: Assigned Cases List */}
        <div className="space-y-4">
          <h2 className="text-base font-bold text-white flex items-center justify-between">
            <span>Assigned Cases</span>
            <span className="text-xs text-slate-400 font-normal">Select to inspect</span>
          </h2>

          {loading ? (
            <div className="glass-card p-8 text-center text-slate-400 text-xs">
              Loading cases...
            </div>
          ) : cases.length === 0 ? (
            <div className="glass-card p-6 text-center text-slate-400 text-xs">
              No assigned cases at present.
            </div>
          ) : (
            <div className="space-y-3 max-h-[750px] overflow-y-auto pr-1">
              {cases.map((c) => (
                <div
                  key={c.case_id}
                  onClick={() => handleSelectCase(c)}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                    selectedCase?.case_id === c.case_id
                      ? 'bg-slate-800/90 border-amber-500/50 shadow-lg shadow-amber-500/10'
                      : 'glass-card border-slate-800 hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-900 text-amber-400 border border-slate-700">
                      {c.category_name}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">
                      {c.status}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-white line-clamp-1">{c.title}</h3>
                  <div className="text-[11px] text-slate-400 mt-2 flex items-center justify-between">
                    <span>Client: <strong className="text-slate-200">{c.client_name}</strong></span>
                    <span className="text-[10px] opacity-60">{new Date(c.created_at || Date.now()).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right 2 Cols: Detailed Workspace */}
        {selectedCase ? (
          <div className="lg:col-span-2 space-y-6">
            {/* Case Overview & Milestone Selector */}
            <div className="glass-card rounded-2xl p-6 border border-slate-800 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                    Case #{selectedCase.case_id} • {selectedCase.category_name}
                  </span>
                  <h2 className="text-xl font-extrabold text-white mt-1">{selectedCase.title}</h2>
                  <div className="text-xs text-slate-400 mt-1 flex items-center space-x-3">
                    <span>Client: <strong className="text-slate-200">{caseDetails?.case?.client_name || selectedCase.client_name}</strong></span>
                    <span>•</span>
                    <span>Contact: <strong className="text-slate-200">{caseDetails?.case?.client_email || 'client@lexflow.com'}</strong></span>
                  </div>
                </div>

                {/* Milestone Status Dropdown */}
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase">Update Lifecycle Stage</label>
                  <select
                    value={selectedCase.status}
                    onChange={(e) => handleStatusChange(e.target.value)}
                    disabled={updatingStatus}
                    className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs font-bold text-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    {STATUSES.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Status Stepper */}
              <StatusStepper currentStatus={selectedCase.status} />

              {/* AI Case Brief Card */}
              <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-3">
                <div className="flex items-center space-x-2 text-amber-400 text-xs font-bold uppercase tracking-wider">
                  <Sparkles className="w-4 h-4" />
                  <span>AI Intake Brief Summary</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {caseDetails?.case?.key_facts || selectedCase.key_facts || 'No AI intake brief generated.'}
                </p>
              </div>

              {/* Evidentiary Documents Section */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-amber-400" />
                  Uploaded Evidentiary Files ({caseDetails?.documents?.length || 0})
                </h3>

                {caseDetails?.documents?.length === 0 ? (
                  <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 text-center text-xs text-slate-500">
                    No documents uploaded for this case yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {caseDetails?.documents?.map(doc => (
                      <div key={doc.document_id} className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between text-xs">
                        <div className="truncate pr-2">
                          <div className="font-bold text-slate-200 truncate">{doc.file_name}</div>
                          <div className="text-[10px] text-slate-500">{(doc.file_size / 1024).toFixed(1)} KB</div>
                        </div>
                        <a
                          href={doc.file_url}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-400 text-[10px] font-bold shrink-0"
                        >
                          Download
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Consultation Notes Section */}
              <div className="space-y-4 pt-4 border-t border-slate-800">
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4 text-amber-400" />
                  Legal Consultation Notes
                </h3>

                <form onSubmit={handleAddConsultationNote} className="space-y-2">
                  <textarea
                    rows={3}
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="Log client consultation notes, strategy advice, or court hearing outcomes..."
                    className="w-full p-3 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <button
                    type="submit"
                    disabled={!newNote.trim() || submittingNote}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center space-x-1 shadow-md disabled:opacity-40"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Log Consultation Note</span>
                  </button>
                </form>

                {/* Consultation Log List */}
                <div className="space-y-2">
                  {caseDetails?.consultations?.map(con => (
                    <div key={con.consultation_id} className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80 text-xs space-y-1">
                      <div className="flex items-center justify-between text-slate-400 text-[10px]">
                        <span>By: <strong className="text-slate-300">{con.lawyer_name}</strong></span>
                        <span>{new Date(con.created_at).toLocaleString()}</span>
                      </div>
                      <p className="text-slate-200 leading-relaxed">{con.notes}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="lg:col-span-2 glass-card rounded-2xl p-12 text-center text-slate-400">
            Select a case from the left list to open the workspace.
          </div>
        )}
      </div>
    </div>
  );
};

export default LawyerDashboard;
