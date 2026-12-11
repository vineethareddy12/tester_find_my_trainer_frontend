import React, { useState } from 'react';
import { Menu, MenuItem } from '@mui/material';

export interface DropdownItem {
  label: string;
  onClick: () => void;
  icon?: React.ReactNode;
  danger?: boolean;
}

export interface DropdownProps {
  trigger: (props: { onClick: (e: React.MouseEvent<HTMLElement>) => void }) => React.ReactNode;
  items: DropdownItem[];
}

export const Dropdown: React.FC<DropdownProps> = ({ trigger, items }) => {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  return (
    <>
      {trigger({ onClick: (e) => setAnchorEl(e.currentTarget) })}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
        PaperProps={{
          sx: {
            border: '1px solid #E8DADA',
            boxShadow: '0 6px 20px rgba(25,78,221,0.12)',
            minWidth: 180,
          },
        }}
      >
        {items.map((item) => (
          <MenuItem
            key={item.label}
            onClick={() => {
              setAnchorEl(null);
              item.onClick();
            }}
            sx={{
              fontSize: '0.875rem',
              gap: 1.5,
              color: item.danger ? '#B91C1C' : '#222222',
              minHeight: 40,
            }}
          >
            {item.icon}
            <span>{item.label}</span>
          </MenuItem>
        ))}
      </Menu>
    </>
  );
};
