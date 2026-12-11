import React, { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { Button } from './Button';
import { Drawer } from './Drawer';

export interface FilterPanelProps {
  title?: string;
  children: React.ReactNode;
  onReset?: () => void;
  activeCount?: number;
  publicStyle?: boolean;
}

export const FilterPanel: React.FC<FilterPanelProps> = ({
  title = 'Filters',
  children,
  onReset,
  activeCount = 0,
  publicStyle = false,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      {/* Mobile / Tablet Trigger */}
      <div className={publicStyle ? "fmt-filter-trigger lg:hidden" : "lg:hidden"}>
        <Button
          variant="outline"
          onClick={() => setMobileOpen(true)}
          icon={<SlidersHorizontal className="h-4 w-4" />}
          fullWidth
        >
          {title} {activeCount > 0 ? `(${activeCount})` : ''}
        </Button>
        <Drawer
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          title={title}
          anchor="left"
          footer={
            <>
              {onReset && (
                <Button variant="outline" onClick={onReset} className="w-full sm:w-auto">
                  Reset
                </Button>
              )}
              <Button onClick={() => setMobileOpen(false)} className="w-full sm:w-auto">
                Apply Filters
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-4">{children}</div>
        </Drawer>
      </div>

      {/* Desktop Sidebar Panel */}
      <aside className={`hidden lg:block rounded-card border border-brand-border bg-white p-5 space-y-4 ${publicStyle ? "fmt-filter-panel" : ""}`}>
        <div className="flex items-center justify-between border-b border-brand-border pb-3">
          <h3 className="text-sm font-semibold text-brand-text flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-brand-primary" />
            {title}
            {publicStyle && activeCount > 0 && <span className="fmt-filter-count">{activeCount}</span>}
          </h3>
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="fmt-reset-filter text-xs font-medium text-brand-secondary hover:underline"
            >
              Reset
            </button>
          )}
        </div>
        <div className="flex flex-col gap-4">{children}</div>
      </aside>
    </>
  );
};
