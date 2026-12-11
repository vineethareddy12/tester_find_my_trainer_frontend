import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

interface AuthCardLayoutProps {
  title?: string;
  subtitle?: string;
  maxWidth?: 'md' | 'lg';
  children: React.ReactNode;
}

export const AuthCardLayout: React.FC<AuthCardLayoutProps> = ({
  title,
  subtitle,
  maxWidth = 'md',
  children,
}) => {
  const widthClass = maxWidth === 'lg' ? 'max-w-lg' : 'max-w-md';

  return (
    <div className="fmt-auth min-h-screen flex flex-col">
      <header className="h-16 bg-white border-b border-brand-border px-4 sm:px-6 flex items-center justify-between gap-3">
        <Link to="/" aria-label="Find MY Trainer home" className="fmt-logo">
          <img src="/find-my-trainer-blue.png" width="2172" height="724" alt="" />
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-control text-sm font-medium text-brand-primary bg-white border border-brand-border hover:bg-brand-light transition-colors shrink-0"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Home</span>
        </Link>
      </header>

      <div className="flex-1 flex flex-col justify-center px-4 py-8 sm:py-10">
        <div
          className={`w-full ${widthClass} mx-auto fmt-auth-card rounded-card border border-brand-border bg-white p-6 sm:p-8 space-y-6`}
        >
          {(title || subtitle) && (
            <div className="text-center space-y-1.5">
              {title && <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-brand-text">{title}</h1>}
              {subtitle && <p className="text-sm text-brand-muted">{subtitle}</p>}
            </div>
          )}
          {children}
        </div>
      </div>
    </div>
  );
};
