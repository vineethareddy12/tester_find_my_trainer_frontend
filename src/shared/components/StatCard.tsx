import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: React.ReactNode;
  to?: string;
  onClick?: () => void;
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  to,
  onClick,
  className = '',
}) => {
  const interactive = Boolean(to || onClick);
  const baseClass = `fmt-stat-card rounded-card border border-brand-border bg-white p-4 sm:p-5 flex items-start justify-between gap-3 min-w-0 text-left w-full ${
    interactive
      ? 'cursor-pointer transition-all duration-150 hover:border-brand-primary hover:shadow-[0_6px_18px_rgba(25,78,221,0.10)] hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-brand-primary/30 group'
      : ''
  } ${className}`;

  const content = (
    <>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <p className="fmt-stat-label text-xs font-medium uppercase tracking-wide text-brand-muted truncate">
            {title}
          </p>
          {interactive && (
            <ArrowUpRight className="h-3.5 w-3.5 text-brand-muted group-hover:text-brand-primary transition-colors shrink-0" />
          )}
        </div>
        <p className="fmt-stat-value mt-1.5 text-2xl font-bold text-brand-text tabular-nums truncate">{value}</p>
        {subtitle && <p className="mt-1 text-xs text-brand-muted leading-snug">{subtitle}</p>}
      </div>
      {icon && (
        <div
          className={`fmt-stat-icon h-10 w-10 rounded-lg bg-brand-light text-brand-primary flex items-center justify-center shrink-0 border border-brand-border ${
            interactive ? 'group-hover:bg-brand-primary group-hover:text-white transition-colors' : ''
          }`}
        >
          {icon}
        </div>
      )}
    </>
  );

  if (to) {
    return (
      <Link to={to} className={baseClass}>
        {content}
      </Link>
    );
  }

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={baseClass}>
        {content}
      </button>
    );
  }

  return <div className={baseClass}>{content}</div>;
};
