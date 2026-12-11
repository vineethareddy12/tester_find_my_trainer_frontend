import React from 'react';
import { Link } from 'react-router-dom';

export interface InterviewReadiness {
  ready: boolean;
  checks: Array<{ key: string; label: string; done: boolean }>;
}

const actions: Record<string, { label: string; to: string; permission: string }> = {
  skills: { label: 'Add a teaching skill', to: '/trainer/skills', permission: 'trainer.skills.manage' },
};

export const InterviewReadinessChecklist: React.FC<{
  readiness: InterviewReadiness;
  permissions?: string[];
  onContinueSetup?: () => void;
}> = ({ readiness, permissions, onContinueSetup }) => {
  const ordered = [...readiness.checks].sort((a, b) => Number(a.done) - Number(b.done));
  return (
    <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
      {ordered.map((check) => {
        const action = actions[check.key] || {
          label: 'Open My Profile', to: '/trainer/profile', permission: 'trainer.profile.view',
        };
        return (
          <li key={check.key} className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-brand-border px-3 py-2 text-xs">
            <span>
              <span className={check.done ? 'font-semibold text-green-800' : 'font-semibold text-amber-800'}>
                {check.done ? 'Done: ' : 'Still needed: '}
              </span>
              {check.label}
            </span>
            {!check.done && permissions && (
              check.key === 'submission' ? onContinueSetup && (
                <button type="button" className="font-semibold text-brand-primary underline" onClick={onContinueSetup}>Continue setup</button>
              ) : check.key === 'account' || check.key === 'email' ? <span className="text-brand-muted">Contact Admin</span>
              : permissions.includes(action.permission) && (
                <Link to={action.to} className="font-semibold text-brand-primary underline" aria-label={`${action.label}: ${check.label}`}>{action.label}</Link>
              )
            )}
          </li>
        );
      })}
    </ul>
  );
};
