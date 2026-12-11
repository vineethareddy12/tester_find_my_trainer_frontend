import React from 'react';
import { Drawer as MuiDrawer, IconButton } from '@mui/material';
import { X } from 'lucide-react';

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  anchor?: 'left' | 'right';
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const Drawer: React.FC<DrawerProps> = ({
  open,
  onClose,
  title,
  subtitle,
  anchor = 'right',
  children,
  footer,
}) => {
  return (
    <MuiDrawer
      className="fmt-drawer"
      anchor={anchor}
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: {
          width: { xs: '100%', sm: 440, md: 520 },
          maxWidth: '100vw',
          display: 'flex',
          flexDirection: 'column',
        },
      }}
    >
      <div className="flex items-start justify-between gap-3 border-b border-brand-border px-5 py-4 bg-white">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-brand-text">{title}</h3>
          {subtitle && <p className="text-xs text-brand-muted mt-0.5">{subtitle}</p>}
        </div>
        <IconButton onClick={onClose} aria-label="Close drawer" size="small" className="min-w-[40px] min-h-[40px]">
          <X className="h-4 w-4 text-brand-muted" />
        </IconButton>
      </div>
      <div className="flex-1 overflow-y-auto p-5 bg-white">{children}</div>
      {footer && (
        <div className="border-t border-brand-border bg-brand-light px-5 py-3 flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
          {footer}
        </div>
      )}
    </MuiDrawer>
  );
};
