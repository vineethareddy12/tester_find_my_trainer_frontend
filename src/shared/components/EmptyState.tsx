import React from 'react';
import { Inbox } from 'lucide-react';

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon,
  action,
}) => {
  return (
    <div className="rounded-card border border-brand-border bg-white px-6 py-12 text-center flex flex-col items-center justify-center">
      <div className="h-12 w-12 rounded-full bg-brand-light text-brand-primary border border-brand-border flex items-center justify-center mb-3">
        {icon ?? <Inbox className="h-6 w-6" />}
      </div>
      <h3 className="text-base font-semibold text-brand-text">{title}</h3>
      {description && <p className="mt-1 text-sm text-brand-muted max-w-md">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
};
