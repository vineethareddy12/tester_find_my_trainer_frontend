import React from 'react';
import { Calendar, Layers } from 'lucide-react';
import { formatDateTime } from '../utils/formatters';
import { StatusBadge } from './StatusBadge';

export interface BookingCardProps {
  referenceNumber: string;
  skillName: string;
  trainerName?: string;
  mode: string;
  trainingType: string;
  preferredStartAt: string;
  status: string;
  statusLabel?: string;
  actions?: React.ReactNode;
}

export const BookingCard: React.FC<BookingCardProps> = ({
  referenceNumber,
  skillName,
  trainerName,
  mode,
  trainingType,
  preferredStartAt,
  status,
  statusLabel,
  actions,
}) => {
  return (
    <div className="rounded-card border border-brand-border bg-white p-4 sm:p-5 space-y-3 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="min-w-0">
          <span className="text-xs font-semibold text-brand-primary tabular-nums">
            {referenceNumber}
          </span>
          <h4 className="text-base font-semibold text-brand-text truncate">{skillName}</h4>
          {trainerName && <p className="text-xs text-brand-muted">Trainer: {trainerName}</p>}
        </div>
        <StatusBadge status={status} label={statusLabel} />
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-5 text-xs text-brand-muted">
        <span className="inline-flex items-center gap-1.5">
          <Layers className="h-3.5 w-3.5 text-brand-primary shrink-0" />
          {mode} • {trainingType.replace(/_/g, ' ')}
        </span>
        <span className="inline-flex items-center gap-1.5 tabular-nums">
          <Calendar className="h-3.5 w-3.5 text-brand-primary shrink-0" />
          {formatDateTime(preferredStartAt)}
        </span>
      </div>

      {actions && (
        <div className="pt-3 border-t border-brand-border flex flex-wrap gap-2">{actions}</div>
      )}
    </div>
  );
};
