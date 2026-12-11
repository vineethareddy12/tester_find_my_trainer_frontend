import React from 'react';
import { NavLink } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Lock, X } from 'lucide-react';
import { Logo } from '../components/Logo';

export interface NavItem {
  label: string;
  to: string;
  icon: React.ReactNode;
  section?: string;
  permission?: string;
  disabled?: boolean;
  lockedReason?: string;
}

export interface SidebarProps {
  items: NavItem[];
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  portalLabel: string;
  topWidget?: React.ReactNode;
}

export const Sidebar: React.FC<SidebarProps> = ({
  items,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  portalLabel,
  topWidget,
}) => {
  const renderNavLinks = (isMobile: boolean) => {
    let lastSection: string | undefined;
    return (
      <nav className="fmt-portal-nav flex-1 overflow-y-auto px-3 py-3 space-y-1" aria-label={portalLabel + " navigation"}>
        {items.map((item) => {
          const showSection =
            item.section && item.section !== lastSection && (!collapsed || isMobile);
          lastSection = item.section;

          return (
            <React.Fragment key={item.to}>
              {showSection && (
                <p className="fmt-portal-nav-group px-3 pt-4 pb-1 text-[11px] font-semibold uppercase tracking-wider text-brand-muted">
                  {item.section}
                </p>
              )}
              {item.disabled ? (
                <div
                  title={item.lockedReason || 'Available after Admin account approval'}
                  aria-disabled="true"
                  aria-label={item.label}
                  className={`fmt-portal-nav-locked flex items-center justify-between gap-2 min-h-[44px] px-3 py-2 rounded-control text-sm font-medium text-brand-muted/70 bg-brand-light/30 cursor-not-allowed opacity-70 ${
                    collapsed && !isMobile ? 'justify-center px-2' : ''
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className="shrink-0">{item.icon}</span>
                    {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                  </span>
                  {(!collapsed || isMobile) && <Lock className="h-3.5 w-3.5 shrink-0" />}
                </div>
              ) : (
                <NavLink
                  to={item.to}
                  aria-label={item.label}
                  onClick={isMobile ? onCloseMobile : undefined}
                  title={collapsed && !isMobile ? item.label : undefined}
                  className={({ isActive }) =>
                    `fmt-portal-nav-link flex items-center gap-3 min-h-[44px] px-3 py-2 rounded-control text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-brand-primary text-white'
                        : 'text-brand-text hover:bg-brand-light hover:text-brand-primary'
                    } ${collapsed && !isMobile ? 'justify-center px-2' : ''}`
                  }
                >
                  <span className="shrink-0">{item.icon}</span>
                  {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                </NavLink>
              )}
            </React.Fragment>
          );
        })}
      </nav>
    );
  };

  return (
    <>
      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="fmt-portal-sidebar relative z-10 w-72 max-w-[85vw] bg-white border-r border-brand-border flex flex-col h-full">
            <div className="fmt-portal-sidebar-brand h-16 px-4 border-b border-brand-border flex items-center justify-between">
              <Logo to="/" compact />
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-control text-brand-muted hover:bg-brand-light"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="fmt-portal-label px-4 py-2.5 bg-brand-light border-b border-brand-border">
              <span className="text-xs font-semibold uppercase tracking-wide text-brand-primary">
                {portalLabel}
              </span>
            </div>
            {topWidget && <div className="px-4 pt-3">{topWidget}</div>}
            {renderNavLinks(true)}
          </aside>
        </div>
      )}

      {/* Desktop Fixed-Height Sidebar */}
      <aside
        className={`fmt-portal-sidebar hidden lg:flex h-full flex-col shrink-0 bg-white border-r border-brand-border transition-all duration-200 ${
          collapsed ? 'fmt-portal-sidebar-compact w-[76px]' : 'w-[246px]'
        }`}
      >
        <div className="fmt-portal-sidebar-brand h-16 px-3 border-b border-brand-border flex items-center justify-between gap-2 shrink-0">
          {!collapsed ? (
            <Logo to="/" compact />
          ) : (
            <span className="fmt-portal-mini-logo">
              <img src="/find-my-trainer-blue.png" alt="Find MY Trainer" />
            </span>
          )}
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-control border border-brand-border text-brand-muted hover:bg-brand-light hover:text-brand-primary shrink-0"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>
        {!collapsed && (
          <div className="fmt-portal-label px-4 py-2.5 bg-brand-light border-b border-brand-border">
            <span className="text-xs font-semibold uppercase tracking-wide text-brand-primary">
              {portalLabel}
            </span>
          </div>
        )}
        {!collapsed && topWidget && <div className="px-4 pt-3">{topWidget}</div>}
        {renderNavLinks(false)}
      </aside>
    </>
  );
};
