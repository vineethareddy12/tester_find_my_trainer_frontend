import React from 'react';
import { Bell, CalendarCheck, LayoutDashboard, Search, Settings, Star, UserCircle } from 'lucide-react';
import { PortalShell } from '../../../shared/layouts/PortalShell';
import { NavItem } from '../../../shared/layouts/Sidebar';
import { useAuthStore } from '../../../shared/stores/authStore';

const APPLICANT_NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: '/applicant/dashboard', icon: <LayoutDashboard className="h-4 w-4" />, section: 'Overview', permission: 'applicant.dashboard.view' },
  { label: 'Find Trainers', to: '/applicant/find-trainers', icon: <Search className="h-4 w-4" />, section: 'Discovery', permission: 'applicant.trainers.search' },
  { label: 'My Bookings', to: '/applicant/bookings', icon: <CalendarCheck className="h-4 w-4" />, section: 'Discovery', permission: 'applicant.bookings.view' },

  { label: 'Reviews & Ratings', to: '/applicant/reviews', icon: <Star className="h-4 w-4" />, section: 'Activity', permission: 'applicant.reviews.create' },
  { label: 'Notifications', to: '/applicant/notifications', icon: <Bell className="h-4 w-4" />, section: 'Activity' },
  { label: 'My Profile', to: '/applicant/profile', icon: <UserCircle className="h-4 w-4" />, section: 'Account', permission: 'applicant.profile.update' },
  { label: 'Account Settings', to: '/applicant/settings', icon: <Settings className="h-4 w-4" />, section: 'Account' },
];

export const ApplicantLayout: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const visibleNavItems = APPLICANT_NAV_ITEMS.filter(
    (item) => !item.permission || !user || user.permissions.includes(item.permission),
  );

  return (
    <PortalShell
      portalLabel="Applicant Portal"
      navItems={visibleNavItems}
      settingsPath="/applicant/settings"
      notificationsPath="/applicant/notifications"
    />
  );
};
