import React from 'react';
import { ShieldOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../shared/components/Button';
import { usePermission } from '../../shared/hooks/usePermission';
import { useAuthStore } from '../../shared/stores/authStore';

interface PermissionGuardProps {
  permission: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
  showDenied?: boolean;
}

export const PermissionGuard: React.FC<PermissionGuardProps> = ({
  permission,
  children,
  fallback = null,
  showDenied = false,
}) => {
  const allowed = usePermission(permission);
  const user = useAuthStore((s) => s.user);

  if (allowed) return <>{children}</>;
  if (!showDenied) return <>{fallback}</>;

  const settingsPath = user?.roles.includes('ADMIN')
    ? '/admin/notifications'
    : user?.roles.includes('TRAINER')
      ? '/trainer/settings'
      : '/applicant/settings';

  return (
    <div className="max-w-lg mx-auto my-12 rounded-card border border-brand-border bg-white p-6 sm:p-8 text-center space-y-4">
      <span className="h-12 w-12 rounded-full bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center mx-auto">
        <ShieldOff className="h-5 w-5" />
      </span>
      <h2 className="text-lg font-bold text-brand-text">Access Restricted for Your Account</h2>
      <p className="text-sm text-brand-muted leading-relaxed">
        Your role or account permissions do not currently include access to this module. Please
        contact a platform Administrator if you need this capability enabled.
      </p>
      <div className="pt-2 flex justify-center">
        <Link to={settingsPath}>
          <Button variant="outline">Go to Account Settings</Button>
        </Link>
      </div>
    </div>
  );
};
