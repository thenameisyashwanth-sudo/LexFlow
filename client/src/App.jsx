import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import ProtectedRoute from './components/ProtectedRoute';

import Login from './pages/Login';
import Register from './pages/Register';
import ClientDashboard from './pages/ClientDashboard';
import IntakeChat from './pages/IntakeChat';
import LawyerDashboard from './pages/LawyerDashboard';
import AdminDashboard from './pages/AdminDashboard';
import AppointmentsPage from './pages/AppointmentsPage';
import DocumentsPage from './pages/DocumentsPage';

const AppLayout = ({ children }) => {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <Navbar />
      <div className="flex-1 flex">
        <Sidebar />
        <main className="flex-1 p-4 lg:p-8 max-w-7xl mx-auto w-full">
          {children}
        </main>
      </div>
    </div>
  );
};

const RootRedirect = () => {
  const { user, role, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-amber-500/30 border-t-amber-500 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (role === 'Lawyer') return <Navigate to="/lawyer-dashboard" replace />;
  if (role === 'Admin') return <Navigate to="/admin-dashboard" replace />;
  return <Navigate to="/dashboard" replace />;
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Authentication Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected Client Routes */}
          <Route element={<ProtectedRoute allowedRoles={['Client', 'Lawyer', 'Admin']} />}>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/dashboard" element={<AppLayout><ClientDashboard /></AppLayout>} />
            <Route path="/intake" element={<AppLayout><IntakeChat /></AppLayout>} />
            <Route path="/appointments" element={<AppLayout><AppointmentsPage /></AppLayout>} />
            <Route path="/documents" element={<AppLayout><DocumentsPage /></AppLayout>} />
          </Route>

          {/* Protected Lawyer Routes */}
          <Route element={<ProtectedRoute allowedRoles={['Lawyer', 'Admin']} />}>
            <Route path="/lawyer-dashboard" element={<AppLayout><LawyerDashboard /></AppLayout>} />
          </Route>

          {/* Protected Admin Routes */}
          <Route element={<ProtectedRoute allowedRoles={['Admin']} />}>
            <Route path="/admin-dashboard" element={<AppLayout><AdminDashboard /></AppLayout>} />
          </Route>

          {/* Catch-all Fallback Route */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
