import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth, getRoleHomePath } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ReporterDashboard from './pages/ReporterDashboard';
import ReportIssuePage from './pages/ReportIssuePage';
import IssueDetailPage from './pages/IssueDetailPage';
import GeoTrackPage from './pages/GeoTrackPage';
import CoordinatorDashboard from './pages/CoordinatorDashboard';
import CoordinatorIssuesPage from './pages/CoordinatorIssuesPage';
import CoordinatorTechniciansPage from './pages/CoordinatorTechniciansPage';
import CoordinatorVerificationPage from './pages/CoordinatorVerificationPage';
import TechnicianDashboard from './pages/TechnicianDashboard';
import TechnicianWorkOrderPage from './pages/TechnicianWorkOrderPage';
import AdminUsersPage from './pages/AdminUsersPage';
import NotificationsPage from './pages/NotificationsPage';

function DashboardRedirect() {
  const { user } = useAuth();
  return <Navigate to={getRoleHomePath(user?.role)} replace />;
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Convenience redirect */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardRedirect />
                </ProtectedRoute>
              }
            />

            {/* Shared authenticated routes */}
            <Route
              path="/map"
              element={
                <ProtectedRoute>
                  <GeoTrackPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/issues/:id"
              element={
                <ProtectedRoute>
                  <IssueDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/notifications"
              element={
                <ProtectedRoute>
                  <NotificationsPage />
                </ProtectedRoute>
              }
            />

            {/* Reporter routes */}
            <Route
              path="/reporter/dashboard"
              element={
                <ProtectedRoute allowedRoles={['REPORTER']}>
                  <ReporterDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/report"
              element={
                <ProtectedRoute allowedRoles={['REPORTER']}>
                  <ReportIssuePage />
                </ProtectedRoute>
              }
            />

            {/* Coordinator & Admin routes */}
            <Route
              path="/coordinator/dashboard"
              element={
                <ProtectedRoute allowedRoles={['COORDINATOR', 'ADMIN']}>
                  <CoordinatorDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/coordinator/issues"
              element={
                <ProtectedRoute allowedRoles={['COORDINATOR', 'ADMIN']}>
                  <CoordinatorIssuesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/coordinator/technicians"
              element={
                <ProtectedRoute allowedRoles={['COORDINATOR', 'ADMIN']}>
                  <CoordinatorTechniciansPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/coordinator/verification"
              element={
                <ProtectedRoute allowedRoles={['COORDINATOR', 'ADMIN']}>
                  <CoordinatorVerificationPage />
                </ProtectedRoute>
              }
            />

            {/* Technician routes */}
            <Route
              path="/technician/dashboard"
              element={
                <ProtectedRoute allowedRoles={['TECHNICIAN']}>
                  <TechnicianDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/technician/work-orders/:id"
              element={
                <ProtectedRoute allowedRoles={['TECHNICIAN']}>
                  <TechnicianWorkOrderPage />
                </ProtectedRoute>
              }
            />

            {/* Admin routes */}
            <Route
              path="/admin/users"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminUsersPage />
                </ProtectedRoute>
              }
            />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
