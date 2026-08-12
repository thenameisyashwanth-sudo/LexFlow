import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import axiosInstance from '../api/axiosInstance';
import { 
  ShieldCheck, 
  BarChart3, 
  Users, 
  ShieldAlert, 
  Briefcase, 
  FolderCheck, 
  Check, 
  X, 
  Clock,
  Tag,
  Scale
} from 'lucide-react';

const AdminDashboard = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'stats'; // 'stats', 'lawyers', 'logs'

  const [stats, setStats] = useState(null);
  const [lawyers, setLawyers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAdminData();
  }, [activeTab]);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'stats' || !activeTab) {
        const res = await axiosInstance.get('/admin/stats');
        if (res.data.success) setStats(res.data.stats);
      }
      if (activeTab === 'lawyers') {
        const res = await axiosInstance.get('/admin/lawyers');
        if (res.data.success) setLawyers(res.data.lawyers);
      }
      if (activeTab === 'logs') {
        const res = await axiosInstance.get('/admin/audit-logs');
        if (res.data.success) setAuditLogs(res.data.auditLogs);
      }
    } catch (err) {
      console.error('Failed to load admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleVerify = async (lawyerId, currentStatus) => {
    try {
      const res = await axiosInstance.patch(`/admin/lawyers/${lawyerId}/verify`, { is_verified: !currentStatus });
      if (res.data.success) {
        fetchAdminData();
      }
    } catch (err) {
      console.error('Failed to toggle verification:', err);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-purple-400" />
            System Administration & Control Hub
          </h1>
          <p className="text-slate-400 text-xs mt-1">
            Global metrics oversight, legal practitioner identity verification, and audit trace stream.
          </p>
        </div>

        {/* Admin Nav Tabs */}
        <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs font-bold">
          <button
            onClick={() => setSearchParams({ tab: 'stats' })}
            className={`px-4 py-2 rounded-lg transition-all ${
              activeTab === 'stats' ? 'bg-purple-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            System Metrics
          </button>
          <button
            onClick={() => setSearchParams({ tab: 'lawyers' })}
            className={`px-4 py-2 rounded-lg transition-all ${
              activeTab === 'lawyers' ? 'bg-purple-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            Lawyer Approvals
          </button>
          <button
            onClick={() => setSearchParams({ tab: 'logs' })}
            className={`px-4 py-2 rounded-lg transition-all ${
              activeTab === 'logs' ? 'bg-purple-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            Audit Logs
          </button>
        </div>
      </div>

      {/* Tab Content */}
      {loading ? (
        <div className="glass-card rounded-2xl p-12 text-center text-slate-400 text-xs">
          <div className="w-8 h-8 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin mx-auto mb-3"></div>
          <span>Fetching administration telemetry...</span>
        </div>
      ) : activeTab === 'stats' ? (
        <div className="space-y-8">
          {/* Top Key Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-card p-5 rounded-2xl border border-slate-800 flex items-center space-x-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
                <FolderCheck className="w-6 h-6" />
              </div>
              <div>
                <div className="text-2xl font-black text-white">{stats?.totalCases || 0}</div>
                <div className="text-xs text-slate-400">Total System Cases</div>
              </div>
            </div>

            <div className="glass-card p-5 rounded-2xl border border-slate-800 flex items-center space-x-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-500/20 text-blue-400 flex items-center justify-center">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <div className="text-2xl font-black text-white">{stats?.totalUsers || 0}</div>
                <div className="text-xs text-slate-400">Registered Users</div>
              </div>
            </div>

            <div className="glass-card p-5 rounded-2xl border border-slate-800 flex items-center space-x-4">
              <div className="w-12 h-12 rounded-2xl bg-purple-500/20 text-purple-400 flex items-center justify-center">
                <Briefcase className="w-6 h-6" />
              </div>
              <div>
                <div className="text-2xl font-black text-white">{stats?.totalLawyers || 0}</div>
                <div className="text-xs text-slate-400">Legal Counsel</div>
              </div>
            </div>

            <div className="glass-card p-5 rounded-2xl border border-slate-800 flex items-center space-x-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                <Scale className="w-6 h-6" />
              </div>
              <div>
                <div className="text-2xl font-black text-white">{stats?.totalDocuments || 0}</div>
                <div className="text-xs text-slate-400">Stored Evidence Files</div>
              </div>
            </div>
          </div>

          {/* Breakdown Grids */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Priority Breakdown */}
            <div className="glass-card p-6 rounded-2xl border border-slate-800 space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-purple-400" />
                Case Priority Breakdown
              </h3>
              <div className="space-y-3">
                {stats?.priorityBreakdown?.map(item => (
                  <div key={item.priority} className="flex items-center justify-between text-xs p-3 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="font-bold text-slate-200">{item.priority} Priority</span>
                    <span className="px-3 py-1 rounded-lg bg-slate-800 text-amber-400 font-bold">{item.count} Cases</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Category Distribution */}
            <div className="glass-card p-6 rounded-2xl border border-slate-800 space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Tag className="w-4 h-4 text-purple-400" />
                Legal Category Spread
              </h3>
              <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                {stats?.categoryDistribution?.map(item => (
                  <div key={item.category_name} className="flex items-center justify-between text-xs p-3 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="font-semibold text-slate-300">{item.category_name}</span>
                    <span className="font-bold text-purple-400">{item.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : activeTab === 'lawyers' ? (
        <div className="glass-card rounded-2xl p-6 border border-slate-800 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-purple-400" />
            Lawyer Verification & Licensing Panel
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-900 uppercase text-[10px] text-slate-400 font-bold border-b border-slate-800">
                <tr>
                  <th className="p-3">Attorney Name</th>
                  <th className="p-3">Bar License #</th>
                  <th className="p-3">Specialization</th>
                  <th className="p-3">Verified Status</th>
                  <th className="p-3 text-right">Action Toggle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {lawyers.map(l => (
                  <tr key={l.lawyer_id} className="hover:bg-slate-800/30">
                    <td className="p-3 font-bold text-white">{l.full_name}</td>
                    <td className="p-3 font-mono text-amber-400">{l.bar_license_number}</td>
                    <td className="p-3">{l.specialization}</td>
                    <td className="p-3">
                      {l.is_verified ? (
                        <span className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold">
                          Verified
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded bg-rose-500/20 text-rose-400 border border-rose-500/30 font-bold">
                          Pending Approval
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-right">
                      <button
                        onClick={() => handleToggleVerify(l.lawyer_id, l.is_verified)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                          l.is_verified
                            ? 'bg-rose-500/20 hover:bg-rose-500/30 text-rose-400 border border-rose-500/30'
                            : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md'
                        }`}
                      >
                        {l.is_verified ? 'Revoke Verification' : 'Approve & Verify'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="glass-card rounded-2xl p-6 border border-slate-800 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-purple-400" />
            Live System Audit Log Stream
          </h3>

          <div className="space-y-2">
            {auditLogs.map(log => (
              <div key={log.log_id} className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 text-xs flex items-center justify-between">
                <div className="space-y-0.5">
                  <div className="font-bold text-white flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-400 border border-purple-500/30 text-[10px] uppercase font-mono">
                      {log.action}
                    </span>
                    <span>{log.target_resource}</span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    By: <strong className="text-slate-300">{log.full_name} ({log.role})</strong>
                  </div>
                </div>
                <div className="text-[10px] text-slate-500 flex items-center gap-1 shrink-0">
                  <Clock className="w-3 h-3" />
                  <span>{new Date(log.timestamp).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
