import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Laptop, LogOut, RefreshCw, ShieldAlert, Smartphone } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../services/apiClient';
import { useAuthStore } from '../stores/authStore';
import { ApiSuccessResponse } from '../types/api.types';
import { formatDateTime } from '../utils/formatters';
import { Badge } from './Badge';
import { Button } from './Button';
import { ConfirmDialog } from './ConfirmDialog';
import { useToastStore } from './ToastNotification';

export interface UserSessionDto {
  id: string;
  deviceLabel: string;
  browser: string;
  os: string;
  isMobile: boolean;
  ipAddress: string | null;
  signedInAt: string;
  lastActiveAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

export interface ActiveSessionsCardProps {
  className?: string;
}

export const ActiveSessionsCard: React.FC<ActiveSessionsCardProps> = ({ className = '' }) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const clearSession = useAuthStore((s) => s.clearSession);
  const showToast = useToastStore((s) => s.showToast);

  const [confirmLogoutAllOpen, setConfirmLogoutAllOpen] = useState(false);
  const [confirmRevokeSession, setConfirmRevokeSession] = useState<UserSessionDto | null>(null);

  const sessionsQuery = useQuery({
    queryKey: ['user', 'sessions'],
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<UserSessionDto[]>>('/users/me/sessions');
      return res.data.data;
    },
  });

  const revokeSessionMutation = useMutation({
    mutationFn: async (session: UserSessionDto) => {
      await apiClient.delete(`/users/me/sessions/${session.id}`);
      return session;
    },
    onSuccess: (revoked) => {
      setConfirmRevokeSession(null);
      if (revoked.isCurrent) {
        clearSession();
        showToast('Signed out of this device.', 'success');
        navigate('/login', { replace: true });
        return;
      }
      showToast(`Signed out ${revoked.deviceLabel}.`, 'success');
      void queryClient.invalidateQueries({ queryKey: ['user', 'sessions'] });
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : 'Unable to revoke device session';
      showToast(msg, 'error');
    },
  });

  const logoutAllMutation = useMutation({
    mutationFn: async () => {
      await apiClient.post('/auth/logout-all');
    },
    onSuccess: () => {
      setConfirmLogoutAllOpen(false);
      clearSession();
      showToast('Signed out from all devices.', 'success');
      navigate('/login', { replace: true });
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : 'Failed to sign out all devices';
      showToast(msg, 'error');
    },
  });

  const sessions = sessionsQuery.data ?? [];

  return (
    <section
      className={`rounded-card border border-brand-border bg-white p-6 space-y-4 ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-brand-text">
            Logged-In Devices &amp; Active Sessions
          </h2>
          <p className="text-sm text-brand-muted mt-1">
            You can stay signed in on laptop and mobile at the same time. Revoke any device you no
            longer recognize.
          </p>
        </div>
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            className="whitespace-nowrap"
            icon={<RefreshCw className={`h-3.5 w-3.5 ${sessionsQuery.isFetching ? 'animate-spin' : ''}`} />}
            onClick={() => void sessionsQuery.refetch()}
            disabled={sessionsQuery.isFetching}
          >
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="whitespace-nowrap"
            icon={<LogOut className="h-4 w-4" />}
            onClick={() => setConfirmLogoutAllOpen(true)}
            disabled={sessions.length === 0}
          >
            Sign Out All Devices
          </Button>
        </div>
      </div>

      {sessionsQuery.isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-20 rounded-control border border-brand-border bg-brand-light/40 animate-pulse"
            />
          ))}
        </div>
      ) : sessionsQuery.isError ? (
        <div className="rounded-control border border-red-200 bg-red-50 p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-red-700">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>Could not load your active device sessions right now.</span>
          </div>
          <Button variant="outline" size="sm" onClick={() => void sessionsQuery.refetch()}>
            Retry
          </Button>
        </div>
      ) : sessions.length === 0 ? (
        <div className="rounded-control border border-dashed border-brand-border bg-brand-light/30 p-5 text-center text-sm text-brand-muted">
          No active refresh sessions recorded for this account.
        </div>
      ) : (
        <div className="space-y-3">
          {sessions.map((session) => {
            const DeviceIcon = session.isMobile ? Smartphone : Laptop;
            const revokingThis =
              revokeSessionMutation.isPending &&
              revokeSessionMutation.variables?.id === session.id;
            return (
              <div
                key={session.id}
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-control border border-brand-border bg-brand-light/25 p-4"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control border border-brand-border bg-white text-brand-primary">
                    <DeviceIcon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-brand-text truncate">
                        {session.deviceLabel || `${session.browser} on ${session.os}`}
                      </p>
                      {session.isCurrent && <Badge variant="success">This Device</Badge>}
                    </div>
                    <p className="text-xs text-brand-muted">
                      {session.browser} • {session.os}
                      {session.ipAddress ? ` • IP ${session.ipAddress}` : ''}
                    </p>
                    <p className="text-xs text-brand-muted">
                      Signed in: {formatDateTime(session.signedInAt)} • Last active:{' '}
                      {formatDateTime(session.lastActiveAt)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-end shrink-0">
                  <Button
                    variant={session.isCurrent ? 'danger' : 'outline'}
                    size="sm"
                    loading={revokingThis}
                    onClick={() => {
                      if (session.isCurrent) {
                        setConfirmRevokeSession(session);
                      } else {
                        revokeSessionMutation.mutate(session);
                      }
                    }}
                  >
                    {session.isCurrent ? 'Sign Out This Device' : 'Sign Out'}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmRevokeSession)}
        onClose={() => setConfirmRevokeSession(null)}
        onConfirm={() => confirmRevokeSession && revokeSessionMutation.mutate(confirmRevokeSession)}
        title="Sign Out This Device?"
        message="You are revoking the session you are currently using. You will be signed out and returned to the login page."
        confirmLabel="Sign Out"
        variant="danger"
        loading={revokeSessionMutation.isPending}
      />

      <ConfirmDialog
        open={confirmLogoutAllOpen}
        onClose={() => setConfirmLogoutAllOpen(false)}
        onConfirm={() => logoutAllMutation.mutate()}
        title="Sign Out All Devices?"
        message="This will end your active session on all phones, laptops, and browsers. You will need to sign in again."
        confirmLabel="Sign Out All Devices"
        variant="danger"
        loading={logoutAllMutation.isPending}
      />
    </section>
  );
};
