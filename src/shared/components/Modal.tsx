import React from 'react';
import { Dialog, DialogActions, DialogContent, DialogTitle, IconButton, useMediaQuery, useTheme } from '@mui/material';
import { X } from 'lucide-react';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: 'xs' | 'sm' | 'md' | 'lg';
}

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxWidth = 'sm',
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  return (
    <Dialog
      className="fmt-dialog"
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth={maxWidth}
      fullScreen={isMobile}
      scroll="paper"
      disableScrollLock
    >
      <DialogTitle className="flex items-start justify-between gap-3 border-b border-brand-border bg-white px-5 py-4">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-brand-text">{title}</h3>
          {subtitle && <p className="text-xs text-brand-muted mt-0.5">{subtitle}</p>}
        </div>
        <IconButton onClick={onClose} aria-label="Close modal" size="small" className="min-w-[40px] min-h-[40px]">
          <X className="h-4 w-4 text-brand-muted" />
        </IconButton>
      </DialogTitle>
      <DialogContent className="p-5 bg-white">{children}</DialogContent>
      {footer && (
        <DialogActions className="border-t border-brand-border bg-brand-light px-5 py-3 flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
          {footer}
        </DialogActions>
      )}
    </Dialog>
  );
};
