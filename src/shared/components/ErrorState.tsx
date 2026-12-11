import React from 'react';
import { AlertCircle } from 'lucide-react';
import { Button } from './Button';

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Unable to load data',
  message,
  onRetry,
}) => {
  return (
    <div className="rounded-card border border-[#FECACA] bg-[#FEF2F2] p-6 text-center flex flex-col items-center">
      <AlertCircle className="h-8 w-8 text-[#B91C1C] mb-2" />
      <h3 className="text-sm font-semibold text-brand-text">{title}</h3>
      <p className="mt-1 text-xs text-brand-muted max-w-md">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-4">
          Try Again
        </Button>
      )}
    </div>
  );
};
