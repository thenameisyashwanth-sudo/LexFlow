import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, 
  MessageSquarePlus, 
  Briefcase, 
  Calendar, 
  FolderLock, 
  ShieldAlert, 
  Users, 
  Sparkles 
} from 'lucide-react';

const Sidebar = () => {
  const { role } = useAuth();

  const clientLinks = [
    { to: '/dashboard', label: 'My Cases', icon: LayoutDashboard },
    { to: '/intake', label: 'New AI Intake', icon: MessageSquarePlus, highlight: true },
    { to: '/appointments', label: 'Consultations', icon: Calendar },
    { to: '/documents', label: 'Evidentiary Vault', icon: FolderLock },
  ];

  const lawyerLinks = [
    { to: '/lawyer-dashboard', label: 'Case Workspace', icon: Briefcase },
    { to: '/appointments', label: 'Schedule Calendar', icon: Calendar },
    { to: '/documents', label: 'Case Files', icon: FolderLock },
  ];

  const adminLinks = [
    { to: '/admin-dashboard', label: 'System Analytics', icon: LayoutDashboard },
    { to: '/admin-dashboard?tab=lawyers', label: 'Lawyer Approvals', icon: Users },
    { to: '/admin-dashboard?tab=logs', label: 'Audit Logs', icon: ShieldAlert },
    { to: '/documents', label: 'Global Documents', icon: FolderLock },
  ];

  let links = clientLinks;
  if (role === 'Lawyer') links = lawyerLinks;
  if (role === 'Admin') links = adminLinks;

  return (
    <aside className="w-64 bg-slate-900/60 border-r border-slate-800 p-4 flex flex-col justify-between hidden md:flex min-h-[calc(100vh-65px)]">
      <div className="space-y-6">
        <div>
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider px-3 block mb-3">
            {role ? `${role} Workspace` : 'Navigation'}
          </span>
          <nav className="space-y-1.5">
            {links.map((link) => {
              const Icon = link.icon;
              return (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) =>
                    `flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                      link.highlight
                        ? 'bg-gradient-to-r from-amber-500/20 to-amber-600/10 text-amber-300 border border-amber-500/30 hover:bg-amber-500/30 shadow-md shadow-amber-500/5'
                        : isActive
                        ? 'bg-slate-800 text-white font-semibold border border-slate-700 shadow-sm'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                    }`
                  }
                >
                  <Icon className={`w-4 h-4 ${link.highlight ? 'text-amber-400' : ''}`} />
                  <span>{link.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* AI Intake Callout */}
        {role === 'Client' && (
          <div className="p-4 rounded-2xl bg-gradient-to-b from-amber-500/10 to-slate-950 border border-amber-500/20 relative overflow-hidden">
            <div className="flex items-center space-x-2 text-amber-400 mb-2">
              <Sparkles className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-wider">AI Paralegal</span>
            </div>
            <p className="text-xs text-slate-300 mb-3 leading-relaxed">
              Start an interactive fact-gathering session to create an instant case brief for legal counsel.
            </p>
            <NavLink
              to="/intake"
              className="inline-flex items-center justify-center w-full py-2 px-3 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors shadow-md shadow-amber-500/20"
            >
              Start AI Intake
            </NavLink>
          </div>
        )}
      </div>

      <div className="text-[11px] text-slate-500 text-center pt-4 border-t border-slate-800/80">
        LexFlow System v1.0 • Encrypted Legal Engine
      </div>
    </aside>
  );
};

export default Sidebar;
