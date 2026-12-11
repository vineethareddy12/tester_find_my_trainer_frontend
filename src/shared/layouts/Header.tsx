import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bell, LogOut, Menu, Settings, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { notificationsApi } from '../../modules/notifications/services/notificationsApi';
import { Avatar } from '../components/Avatar';
import { Dropdown } from '../components/Dropdown';
import { useAuthStore } from '../stores/authStore';

export interface HeaderProps {
  onOpenMobileMenu: () => void;
  portalLabel: string;
  settingsPath: string;
  notificationsPath: string;
  searchSlot?: React.ReactNode;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenMobileMenu,
  portalLabel,
  settingsPath,
  notificationsPath,
  searchSlot,
  onLogout,
}) => {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();

  const unreadQuery = useQuery({
    queryKey: ['header-unread-notifications'],
    queryFn: () => notificationsApi.list({ unreadOnly: true, page: 1, limit: 1 }),
    enabled: Boolean(user),
    refetchInterval: 15000,
  });
  const unreadCount = unreadQuery.data?.unreadCount ?? 0;

  return (
    <header className="fmt-workspace-header h-16 bg-white border-b border-brand-border px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-control border border-brand-border text-brand-text hover:bg-brand-light"
        >
          <Menu className="h-5 w-5" />
        </button>
        <span className="fmt-top-workspace text-sm font-semibold text-brand-primary truncate">
          {portalLabel}
        </span>
        {searchSlot && <div className="hidden md:block w-72 lg:w-80">{searchSlot}</div>}
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <button
          type="button"
          onClick={() => navigate(notificationsPath)}
          aria-label="Notifications"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-control border border-brand-border text-brand-text hover:bg-brand-light relative"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-brand-secondary text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>

        <Dropdown
          trigger={({ onClick }) => (
            <button
              type="button"
              onClick={onClick}
              className="fmt-workspace-account flex items-center gap-2.5 min-h-[44px] pl-1.5 pr-2.5 py-1 rounded-control border border-brand-border hover:bg-brand-light transition-colors"
            >
              <Avatar name={user?.fullName || 'User'} size="sm" />
              <div className="hidden sm:block text-left max-w-[150px]">
                <p className="text-xs font-semibold text-brand-text truncate">
                  {user?.fullName}
                </p>
                <p className="text-[11px] text-brand-muted truncate">
                  {user?.roleName || user?.roles.join(', ')}
                </p>
              </div>
            </button>
          )}
          items={[
            {
              label: 'Account Settings',
              icon: <Settings className="h-4 w-4 text-brand-muted" />,
              onClick: () => navigate(settingsPath),
            },
            {
              label: 'Public Marketplace',
              icon: <User className="h-4 w-4 text-brand-muted" />,
              onClick: () => navigate('/'),
            },
            {
              label: 'Logout',
              icon: <LogOut className="h-4 w-4" />,
              danger: true,
              onClick: onLogout,
            },
          ]}
        />
      </div>
    </header>
  );
};
