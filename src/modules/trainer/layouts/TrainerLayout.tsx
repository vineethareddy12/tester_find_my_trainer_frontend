import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Award,
  Bell,
  CalendarCheck,
  ClipboardList,
  LayoutDashboard,
  Lock,
  Settings,
  UserCircle,
  Video,
} from 'lucide-react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Button } from '../../../shared/components';
import { PortalShell } from '../../../shared/layouts/PortalShell';
import { NavItem } from '../../../shared/layouts/Sidebar';
import { apiClient } from '../../../shared/services/apiClient';
import { useAuthStore } from '../../../shared/stores/authStore';
import { ApiSuccessResponse } from '../../../shared/types/api.types';
import type { InterviewReadiness } from '../components/InterviewReadinessChecklist';
import { TrainerOnboardingPopup } from '../components/TrainerOnboardingPopup';

const LOCKED_BEFORE_APPROVAL_PATHS = [
  '/trainer/demos',
  '/trainer/offerings',
  '/trainer/availability',
  '/trainer/bookings',
  '/trainer/sessions',
  '/trainer/corporate-inquiries',
];

export const TrainerLayout: React.FC = () => {
  const { pathname } = useLocation();
  const user = useAuthStore((s) => s.user);
  const canViewDashboard = !user || user.permissions.includes('trainer.dashboard.view');
  const [onboardingModalOpen, setOnboardingModalOpen] = useState(false);
  const [popupDismissed, setPopupDismissed] = useState(false);

  const summaryQuery = useQuery({
    queryKey: ['trainer', 'dashboard'],
    enabled: canViewDashboard,
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<
        ApiSuccessResponse<{
          profileCompletionPct: number;
          totalSkills: number;
          accountStatus: string;
          onboardingPopupDone: boolean;
          interviewReadiness?: InterviewReadiness;
          expectedFee: number | null;
          expectedCurrency: string;
          preferredModes: string[];
          preferredBatches: string[];
          availableFromMonth: string | null;
          availableToMonth: string | null;
        }>
      >('/trainer/dashboard');
      return res.data.data;
    },
  });

  useEffect(() => {
    if (
      summaryQuery.data &&
      summaryQuery.data.onboardingPopupDone === false &&
      !popupDismissed
    ) {
      setOnboardingModalOpen(true);
    }
  }, [summaryQuery.data, popupDismissed]);

  const pct = summaryQuery.data?.profileCompletionPct ?? 0;
  const accountStatus = summaryQuery.data?.accountStatus;
  const isAccountLocked = Boolean(accountStatus && accountStatus !== 'APPROVED');
  const lockedReason = 'Unlocks after Admin approves your trainer account';

  const navItems: NavItem[] = [
    { label: 'Dashboard', to: '/trainer/dashboard', icon: <LayoutDashboard className="h-4 w-4" />, section: 'Overview', permission: 'trainer.dashboard.view' },
    { label: 'My Profile', to: '/trainer/profile', icon: <UserCircle className="h-4 w-4" />, section: 'Onboarding', permission: 'trainer.profile.view' },
    { label: 'My Skills', to: '/trainer/skills', icon: <Award className="h-4 w-4" />, section: 'Onboarding', permission: 'trainer.skills.manage' },
    { label: 'Demo Videos', to: '/trainer/demos', icon: <Video className="h-4 w-4" />, section: 'Onboarding', permission: 'trainer.demos.manage', disabled: isAccountLocked, lockedReason },
    { label: 'Booking Requests', to: '/trainer/bookings', icon: <ClipboardList className="h-4 w-4" />, section: 'Bookings', permission: 'trainer.bookings.view', disabled: isAccountLocked, lockedReason },
    { label: 'My Sessions', to: '/trainer/sessions', icon: <CalendarCheck className="h-4 w-4" />, section: 'Bookings', permission: 'trainer.sessions.view', disabled: isAccountLocked, lockedReason },
    { label: 'Notifications', to: '/trainer/notifications', icon: <Bell className="h-4 w-4" />, section: 'Account' },
    { label: 'Account Settings', to: '/trainer/settings', icon: <Settings className="h-4 w-4" />, section: 'Account' },
  ].filter((item) => !item.permission || !user || user.permissions.includes(item.permission));

  const isAccessingLockedRoute =
    isAccountLocked && LOCKED_BEFORE_APPROVAL_PATHS.some((p) => pathname.startsWith(p));

  const completionWidget = (
    <div className="rounded-control border border-brand-border bg-brand-light p-3 space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-brand-text">Profile Completion</span>
        <span className="font-semibold text-brand-primary tabular-nums">{pct}%</span>
      </div>
      <div className="h-2 w-full rounded-full bg-brand-border overflow-hidden">
        <div
          className="h-full bg-brand-primary rounded-full transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
      {isAccountLocked && (
        <p className="text-[11px] text-[#B45309] font-medium pt-0.5">
          {summaryQuery.data?.onboardingPopupDone ? 'Onboarding submitted. Check the dashboard for your review status.' : 'Finish onboarding to submit your profile for review.'}
        </p>
      )}
    </div>
  );

  return (
    <PortalShell
      portalLabel="Trainer Portal"
      navItems={navItems}
      settingsPath="/trainer/settings"
      notificationsPath="/trainer/notifications"
      sidebarTopWidget={completionWidget}
    >
      {isAccessingLockedRoute ? (
        <div className="max-w-xl mx-auto my-10 rounded-card border border-brand-border bg-white p-6 sm:p-8 text-center space-y-4">
          <span className="h-12 w-12 rounded-full bg-[#FEF3C7] text-[#B45309] flex items-center justify-center mx-auto">
            <Lock className="h-5 w-5" />
          </span>
          <h2 className="text-lg font-bold text-brand-text">
            Section Unlocks After Admin Account Approval
          </h2>
          <p className="text-sm text-brand-muted leading-relaxed">
            Your trainer account is currently{' '}
            <strong>{accountStatus?.replace(/_/g, ' ')}</strong>. You can update your{' '}
            <strong>My Profile</strong> details (photo, bio, work experience, certifications, and
            documents) right now. Skills, demo videos, offerings, availability, and bookings will
            unlock automatically once Admin approves your account.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
            <Link to="/trainer/profile">
              <Button className="w-full sm:w-auto">Complete My Profile</Button>
            </Link>
            <Link to="/trainer/dashboard">
              <Button variant="outline" className="w-full sm:w-auto">
                Back to Dashboard
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <Outlet context={{ openOnboarding: () => setOnboardingModalOpen(true) }} />
      )}
      {summaryQuery.data && (
        <TrainerOnboardingPopup
          open={onboardingModalOpen}
          onClose={() => {
            setOnboardingModalOpen(false);
            setPopupDismissed(true);
          }}
          profileCompletionPct={pct}
          totalSkills={summaryQuery.data.totalSkills ?? 0}
          initialData={summaryQuery.data}
          interviewReadiness={summaryQuery.data.interviewReadiness}
        />
      )}
    </PortalShell>
  );
};
