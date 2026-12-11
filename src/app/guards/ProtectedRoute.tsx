import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { LoadingSkeleton } from '../../shared/components/LoadingSkeleton';
import { authService } from '../../shared/services/authService';
import { useAuthStore } from '../../shared/stores/authStore';

export const ProtectedRoute: React.FC = () => {
  const { user, isInitialized, updateUser } = useAuthStore();
  const location = useLocation();

  const meQuery = useQuery({
    queryKey: ['auth', 'me', user?.id],
    enabled: isInitialized && Boolean(user),
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
    retry: false,
    queryFn: () => authService.me(),
  });

  useEffect(() => {
    const latest = meQuery.data;
    if (!latest || !user) return;
    const permsChanged =
      latest.permissions.length !== user.permissions.length ||
      latest.permissions.some((p, idx) => p !== user.permissions[idx]);
    const metaChanged =
      latest.fullName !== user.fullName ||
      latest.status !== user.status ||
      latest.phone !== user.phone;
    if (permsChanged || metaChanged) {
      updateUser({
        fullName: latest.fullName,
        phone: latest.phone,
        status: latest.status,
        roles: latest.roles,
        permissions: latest.permissions,
      });
    }
  }, [meQuery.data, user, updateUser]);

  if (!isInitialized) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <LoadingSkeleton rows={5} />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
};
