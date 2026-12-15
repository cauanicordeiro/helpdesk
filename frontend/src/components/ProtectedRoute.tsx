import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import type { Role } from '../lib/types';
import { PageSpinner } from './Spinner';

interface ProtectedRouteProps {
  /** Se informado, restringe a rota a esses perfis. */
  roles?: Role[];
}

export function ProtectedRoute({ roles }: ProtectedRouteProps) {
  const { user, loading } = useAuth();

  if (loading) return <PageSpinner label="Verificando sua sessão…" />;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;

  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { user, loading } = useAuth();

  if (loading) return <PageSpinner label="Verificando sua sessão…" />;
  if (user) return <Navigate to="/" replace />;

  return <Outlet />;
}
