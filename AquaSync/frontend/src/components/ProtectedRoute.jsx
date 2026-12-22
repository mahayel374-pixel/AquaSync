import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth, getRoleHomePath } from '../context/AuthContext';
import { LoadingState } from './CommonUI';

export default function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, user, initializing } = useAuth();
  const location = useLocation();

  if (initializing) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center">
        <LoadingState message="Verifying your session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }

  return children;
}
