import React from 'react';
import { Avatar } from './Avatar';
import { StatusBadge } from './StatusBadge';

export interface ProfileCardProps {
  name: string;
  subtitle?: string;
  avatarUrl?: string | null;
  status?: string;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
}

export const ProfileCard: React.FC<ProfileCardProps> = ({
  name,
  subtitle,
  avatarUrl,
  status,
  meta,
  actions,
}) => {
  return (
    <div className="rounded-card border border-brand-border bg-white p-5 space-y-4 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <Avatar src={avatarUrl} name={name} size="lg" />
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-brand-text truncate">{name}</h3>
            {subtitle && <p className="text-sm text-brand-muted truncate">{subtitle}</p>}
          </div>
        </div>
        {status && <StatusBadge status={status} />}
      </div>
      {meta && <div className="text-sm text-brand-text">{meta}</div>}
      {actions && <div className="pt-3 border-t border-brand-border flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
};
