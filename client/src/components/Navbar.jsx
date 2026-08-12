import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Scale, LogOut, User, ShieldCheck, Briefcase, Bell } from 'lucide-react';
import { Link } from 'react-router-dom';

const Navbar = () => {
  const { user, logout } = useAuth();

  const getRoleBadge = (role) => {
    switch (role) {
      case 'Lawyer':
        return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
      case 'Admin':
        return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
      default:
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
    }
  };

  const getRoleIcon = (role) => {
    switch (role) {
      case 'Lawyer':
        return <Briefcase className="w-3.5 h-3.5 mr-1" />;
      case 'Admin':
        return <ShieldCheck className="w-3.5 h-3.5 mr-1" />;
      default:
        return <User className="w-3.5 h-3.5 mr-1" />;
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-slate-900/80 backdrop-blur-md border-b border-slate-800 px-4 lg:px-8 py-3.5 flex items-center justify-between">
      {/* Brand Logo */}
      <Link to="/" className="flex items-center space-x-3 group">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-300 flex items-center justify-center text-slate-950 shadow-lg shadow-amber-500/20 group-hover:scale-105 transition-transform duration-200">
          <Scale className="w-6 h-6 stroke-[2.5]" />
        </div>
        <div>
          <span className="text-xl font-extrabold tracking-tight text-white flex items-center gap-1.5">
            Lex<span className="gold-gradient-text">Flow</span>
          </span>
          <span className="text-[10px] uppercase font-semibold text-slate-400 tracking-wider block -mt-1">
            AI Legal Assistant & Case Engine
          </span>
        </div>
      </Link>

      {/* User Actions */}
      {user && (
        <div className="flex items-center space-x-4">
          <button 
            title="Notifications"
            className="p-2 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 hover:text-white transition-colors relative"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
          </button>

          {/* User Profile Capsule */}
          <div className="flex items-center space-x-3 pl-3 border-l border-slate-800">
            <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-200 font-bold text-sm">
              {user.fullName ? user.fullName.charAt(0).toUpperCase() : 'U'}
            </div>
            <div className="hidden sm:block text-left">
              <div className="text-sm font-semibold text-white leading-snug">{user.fullName}</div>
              <div className="flex items-center">
                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getRoleBadge(user.role)}`}>
                  {getRoleIcon(user.role)}
                  {user.role}
                </span>
              </div>
            </div>

            {/* Logout Button */}
            <button
              onClick={logout}
              title="Logout"
              className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors ml-2"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
