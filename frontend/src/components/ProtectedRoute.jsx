import { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLE_HOME } from '../config/navigation';

export default function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center" role="status" aria-label="Loading">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-coral-deep border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to={ROLE_HOME[user.role] || '/'} replace />;
  }

  return children;
}

// Sign-in and sign-up pages. Someone who is already signed in when they arrive goes
// to their dashboard; someone who signs in on the page itself is not interrupted.
export function GuestRoute({ children }) {
  const { user } = useAuth();
  const [alreadySignedIn] = useState(() => Boolean(user));

  if (alreadySignedIn && user) {
    return <Navigate to={ROLE_HOME[user.role] || '/'} replace />;
  }
  return children;
}
