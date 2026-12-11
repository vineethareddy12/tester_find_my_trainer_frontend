import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../../shared/stores/authStore';
import { RoleCode } from '../../shared/types/auth.types';

interface RoleGuardProps {
  allowedRoles: RoleCode[];
}

export const RoleGuard: React.FC<RoleGuardProps> = ({ allowedRoles }) => {
  const user = useAuthStore((s) => s.user);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const hasRole = user.roles.some((r) => allowedRoles.includes(r));
  if (!hasRole) {
    const fallback = user.roles.includes('ADMIN')
      ? '/admin/dashboard'
      : user.roles.includes('TRAINER')
        ? '/trainer/dashboard'
        : '/applicant/dashboard';
    return <Navigate to={fallback} replace />;
  }

  return <Outlet />;
};
