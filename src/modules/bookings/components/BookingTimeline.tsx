import React from 'react';
import { Clock } from 'lucide-react';
import { StatusBadge } from '../../../shared/components';
import {
  getApplicantFacingStatusConfig,
  getTrainerFacingStatusConfig,
} from '../../../shared/constants/statusConfig';
import { BookingDetailDto } from '../services/bookingsApi';

export interface BookingTimelineProps {
  history: BookingDetailDto['statusHistory'];
  audience?: 'APPLICANT' | 'ADMIN' | 'TRAINER';
}

export const BookingTimeline: React.FC<BookingTimelineProps> = ({
  history,
  audience = 'ADMIN',
}) => {
  if (history.length === 0) {
    return <p className="text-xs text-brand-muted">No status events recorded yet.</p>;
  }

  return (
    <ol className="space-y-4">
      {history.map((item) => {
        const displayCfg =
          audience === 'APPLICANT'
            ? getApplicantFacingStatusConfig(item.toStatus)
            : audience === 'TRAINER'
              ? getTrainerFacingStatusConfig(item.toStatus)
              : null;

        const actorLabel =
          audience === 'APPLICANT'
            ? item.actorRole === 'APPLICANT'
              ? item.actorName
              : 'Operations Team'
            : audience === 'TRAINER'
              ? item.actorRole === 'TRAINER'
                ? 'You'
                : 'Admin Operations'
              : `${item.actorName} (${item.actorRole})`;

        return (
          <li key={item.id} className="relative pl-6 border-l-2 border-brand-border last:border-l-transparent">
            <span className="absolute -left-[7px] top-1 h-3 w-3 rounded-full bg-brand-primary ring-4 ring-white" />
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge
                  status={item.toStatus}
                  label={displayCfg?.label}
                  variant={displayCfg?.variant}
                />
                <span className="text-xs text-brand-muted">
                  by <strong className="text-brand-text">{actorLabel}</strong>
                </span>
              </div>
              {item.reason && <p className="text-xs text-brand-text">{item.reason}</p>}
              <p className="text-[11px] text-brand-muted inline-flex items-center gap-1 tabular-nums">
                <Clock className="h-3 w-3" />
                {new Date(item.createdAt).toLocaleString()}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
};
