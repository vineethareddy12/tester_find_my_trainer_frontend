import React from 'react';
import { StatusVariant } from '../constants/statusConfig';

const VARIANT_STYLES: Record<StatusVariant, string> = {
  success: 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]',
  warning: 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]',
  info: 'bg-[#DBEAFE] text-[#1D4ED8] border-[#BFDBFE]',
  danger: 'bg-[#FEE2E2] text-[#B91C1C] border-[#FECACA]',
  neutral: 'bg-[#F3F4F6] text-[#4B5563] border-[#E5E7EB]',
};

export interface BadgeProps {
  children: React.ReactNode;
  variant?: StatusVariant | 'brand';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({ children, variant = 'brand', className = '' }) => {
  const style =
    variant === 'brand'
      ? 'bg-brand-soft text-brand-primary border-brand-border'
      : VARIANT_STYLES[variant];

  return (
    <span
      className={`fmt-badge inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap ${style} ${className}`}
    >
      {children}
    </span>
  );
};
