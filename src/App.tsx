// ============================================
// AI Interview Assistant - Main Application
// ============================================

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './contexts/AppContext';
import Layout from './components/layout/Layout';
import Auth from './pages/Auth';
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';
import ResumeUpload from './pages/ResumeUpload';
import JobDescriptionPage from './pages/JobDescription';
import ATSScorePage from './pages/ATSScore';
import InterviewPage from './pages/Interview';
import CareerCoach from './pages/CareerCoach';
import AnalyticsPage from './pages/Analytics';
import History from './pages/History';
import ErrorBoundary from './components/ui/ErrorBoundary';
import { type ReactNode } from 'react';

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useApp();
  if (!isAuthenticated) return <Navigate to="/auth" replace />;
  return <>{children}</>;
}

function PublicRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useApp();
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/auth" element={<PublicRoute><Auth /></PublicRoute>} />
      
      {/* Protected */}
      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/resume" element={<ResumeUpload />} />
        <Route path="/job-description" element={<JobDescriptionPage />} />
        <Route path="/ats-score" element={<ATSScorePage />} />
        <Route path="/interview" element={<InterviewPage />} />
        <Route path="/career-coach" element={<CareerCoach />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/history" element={<History />} />
      </Route>

      {/* Public landing */}
      <Route path="/" element={<Landing />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <ErrorBoundary>
          <AppRoutes />
        </ErrorBoundary>
      </AppProvider>
    </BrowserRouter>
  );
}
