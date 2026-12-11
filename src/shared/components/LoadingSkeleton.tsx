import React from 'react';
import { Skeleton } from '@mui/material';

export interface LoadingSkeletonProps {
  rows?: number;
  variant?: 'card' | 'table' | 'profile';
}

export const LoadingSkeleton: React.FC<LoadingSkeletonProps> = ({
  rows = 4,
  variant = 'table',
}) => {
  if (variant === 'card') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="rounded-card border border-brand-border bg-white p-5 space-y-3">
            <Skeleton variant="circular" width={48} height={48} />
            <Skeleton variant="text" width="70%" height={24} />
            <Skeleton variant="text" width="90%" />
            <Skeleton variant="rectangular" height={38} className="rounded-control" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="rounded-card border border-brand-border bg-white p-4 space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} variant="rectangular" height={44} className="rounded-control" />
      ))}
    </div>
  );
};
