import React from 'react';
import { Alert, Snackbar } from '@mui/material';
import { create } from 'zustand';

type ToastSeverity = 'success' | 'error' | 'info' | 'warning';

interface ToastState {
  open: boolean;
  message: string;
  severity: ToastSeverity;
  showToast: (message: string, severity?: ToastSeverity) => void;
  closeToast: () => void;
}

export const useToastStore = create<ToastState>((set) => ({
  open: false,
  message: '',
  severity: 'info',
  showToast: (message, severity = 'info') => set({ open: true, message, severity }),
  closeToast: () => set({ open: false }),
}));

export const ToastNotification: React.FC = () => {
  const { open, message, severity, closeToast } = useToastStore();

  return (
    <Snackbar
      open={open}
      autoHideDuration={4500}
      onClose={closeToast}
      anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      sx={{ zIndex: (theme) => theme.zIndex.modal + 200 }}
    >
      <Alert
        onClose={closeToast}
        severity={severity}
        variant="filled"
        sx={{ width: '100%', borderRadius: '8px' }}
      >
        {message}
      </Alert>
    </Snackbar>
  );
};
