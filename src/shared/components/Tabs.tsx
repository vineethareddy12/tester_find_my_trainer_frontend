import React from 'react';
import { Tab, Tabs as MuiTabs } from '@mui/material';

export interface TabItem {
  value: string;
  label: string;
  count?: number;
}

export interface TabsProps {
  value: string;
  onChange: (value: string) => void;
  items: TabItem[];
  className?: string;
}

export const Tabs: React.FC<TabsProps> = ({ value, onChange, items, className = '' }) => {
  return (
    <div className={`border-b border-brand-border w-full ${className}`}>
      <MuiTabs
        value={value}
        onChange={(_e, next) => onChange(next)}
        variant="scrollable"
        scrollButtons="auto"
        allowScrollButtonsMobile
      >
        {items.map((item) => (
          <Tab
            key={item.value}
            value={item.value}
            label={
              item.count !== undefined ? `${item.label} (${item.count})` : item.label
            }
          />
        ))}
      </MuiTabs>
    </div>
  );
};
