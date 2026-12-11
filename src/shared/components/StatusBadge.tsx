import React from 'react';
import { getStatusConfig, StatusVariant } from '../constants/statusConfig';
import { Badge } from './Badge';

export interface StatusBadgeProps {
  status: string;
  label?: string;
  variant?: StatusVariant;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  label,
  variant,
  className = '',
}) => {
  const config = getStatusConfig(status);
  return (
    <Badge variant={variant ?? config.variant} className={className}>
      {label ?? config.label}
    </Badge>
  );
};
