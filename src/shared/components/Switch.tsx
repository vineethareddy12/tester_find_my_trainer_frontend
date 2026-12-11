import React from 'react';
import { Switch as MuiSwitch } from '@mui/material';

export interface SwitchProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  description?: string;
}

export const Switch: React.FC<SwitchProps> = ({
  label,
  checked,
  onChange,
  disabled = false,
  description,
}) => {
  return (
    <div className="flex items-center justify-between gap-4 py-1.5">
      <div className="min-w-0">
        <p className="text-sm font-medium text-brand-text">{label}</p>
        {description && <p className="text-xs text-brand-muted">{description}</p>}
      </div>
      <MuiSwitch
        checked={checked}
        disabled={disabled}
        onChange={(_e, val) => onChange(val)}
        color="primary"
      />
    </div>
  );
};
