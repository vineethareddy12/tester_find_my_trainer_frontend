import React from 'react';
import { Link } from 'react-router-dom';

interface LogoProps {
  to?: string;
  compact?: boolean;
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({ to = '/', compact = false, className = '' }) => {
  const content = (
    <span className={`fmt-shared-logo inline-flex items-center gap-2.5 select-none ${className}`}>
      <img
        src="/find-my-trainer-blue.png"
        alt="Find My Trainer"
        className={compact ? 'fmt-shared-logo-image fmt-shared-logo-compact' : 'fmt-shared-logo-image'}
      />
    </span>
  );

  if (!to) return content;

  return (
    <Link to={to} className="inline-flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-secondary rounded-lg">
      {content}
    </Link>
  );
};
