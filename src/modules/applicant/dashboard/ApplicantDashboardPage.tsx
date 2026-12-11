import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Building2, CalendarCheck, MapPin, Search, UserCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  PageHeader,
  StatCard,
  StatusBadge,
} from '../../../shared/components';
import { getApplicantFacingStatusConfig } from '../../../shared/constants/statusConfig';
import { getApiErrorMessage } from '../../../shared/services/apiClient';
import { useAuthStore } from '../../../shared/stores/authStore';
import { bookingsApi } from '../../bookings/services/bookingsApi';
import { applicantApi } from '../services/applicantApi';

export const ApplicantDashboardPage: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const [quickQuery, setQuickQuery] = useState('');

  const { data: profile, isLoading, error, refetch } = useQuery({
    queryKey: ['applicant', 'my-profile'],
    queryFn: () => applicantApi.getMyProfile(),
  });

  const { data: recentBookings } = useQuery({
    queryKey: ['applicant-dashboard-recent-bookings'],
    queryFn: () => bookingsApi.listMyBookings({ page: 1, limit: 4 }),
  });

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(
      quickQuery.trim()
        ? `/applicant/find-trainers?q=${encodeURIComponent(quickQuery.trim())}`
        : '/applicant/find-trainers',
    );
  };

  return (
    <div className="fmt-overview fmt-overview-applicant space-y-6">
      <PageHeader
        workspaceIntro="Learning workspace"
        title={`Welcome, ${user?.fullName || 'Applicant'}`}
        description="Find verified trainers and keep track of your training requests."
        breadcrumbs={[{ label: 'Applicant' }, { label: 'Dashboard' }]}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/applicant/profile">
              <Button variant="outline">Update Profile</Button>
            </Link>
            <Link to="/applicant/find-trainers">
              <Button icon={<Search className="h-4 w-4" />}>Find Trainers</Button>
            </Link>
          </div>
        }
      />

      {/* Quick Trainer Search inside Applicant Portal */}
      <form
        onSubmit={handleQuickSearch}
        className="fmt-dashboard-search rounded-card border border-brand-border bg-white p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center"
      >
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-brand-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={quickQuery}
            onChange={(e) => setQuickQuery(e.target.value)}
            aria-label="Search verified trainers"
            placeholder="Search by trainer, skill, or city…"
            className="w-full h-11 pl-9 pr-3 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
          />
        </div>
        <Button type="submit" className="h-11">
          Search Trainers
        </Button>
      </form>

      {isLoading ? (
        <LoadingSkeleton rows={3} variant="card" />
      ) : error ? (
        <ErrorState message={getApiErrorMessage(error)} onRetry={() => refetch()} />
      ) : (
        <>
          <div className="fmt-dashboard-metrics fmt-dashboard-metrics-applicant">
            <StatCard
              title="Applicant Category"
              value={profile?.applicantType === 'CORPORATE' ? 'Corporate' : 'Individual'}
              subtitle="Click to update profile category"
              icon={<UserCheck className="h-5 w-5" />}
              to="/applicant/profile"
            />
            <StatCard
              title="Organization"
              value={profile?.organizationName || 'Personal Account'}
              subtitle="Company or institution (in Profile)"
              icon={<Building2 className="h-5 w-5" />}
              to="/applicant/profile"
            />
            <StatCard
              title="Location"
              value={profile?.city || 'Not specified'}
              subtitle={profile?.preferredMode ? `Preferred: ${profile.preferredMode}` : 'Set in My Profile'}
              icon={<MapPin className="h-5 w-5" />}
              to="/applicant/profile"
            />
            <StatCard
              title="Booking Requests"
              value={String(recentBookings?.meta.total ?? 0)}
              subtitle={`Profile readiness: ${profile?.profileCompletionPct ?? 0}%`}
              icon={<CalendarCheck className="h-5 w-5" />}
              to="/applicant/bookings"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-card border border-brand-border bg-white p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-brand-text">Learning Goals &amp; Profile</h2>
                <Badge variant={(profile?.profileCompletionPct ?? 0) >= 80 ? 'success' : 'warning'}>
                  {profile?.profileCompletionPct ?? 0}% Complete
                </Badge>
              </div>
              <p className="text-sm text-brand-muted">
                {profile?.learningGoals ||
                  'Add your target skills, background, and preferred delivery mode so our Admin coordinators can match you accurately.'}
              </p>
              <Link
                to="/applicant/profile"
                className="inline-flex items-center gap-1 text-sm font-medium text-brand-primary hover:underline"
              >
                Edit Applicant Profile <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="rounded-card border border-brand-border bg-white p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-brand-text">Recent Booking Requests</h2>
                <Link
                  to="/applicant/bookings"
                  className="text-xs font-medium text-brand-primary hover:underline"
                >
                  View all
                </Link>
              </div>
              {!recentBookings || recentBookings.items.length === 0 ? (
                <EmptyState
                  title="No booking requests submitted yet"
                  description="Explore verified trainers inside your portal and submit a structured booking request."
                  action={
                    <Link to="/applicant/find-trainers">
                      <Button size="sm" variant="outline">Find Trainers</Button>
                    </Link>
                  }
                />
              ) : (
                <div className="space-y-2.5">
                  {recentBookings.items.map((bk) => {
                    const statusCfg = getApplicantFacingStatusConfig(
                      bk.status,
                      bk.requiresReplacementApproval,
                    );
                    const visibleTrainer =
                      bk.status === 'CONFIRMED' ||
                      bk.status === 'COMPLETED' ||
                      (bk.requiresReplacementApproval && bk.assignedTrainerName)
                        ? bk.assignedTrainerName || bk.requestedTrainerName
                        : bk.requestedTrainerName;

                    return (
                      <Link
                        key={bk.id}
                        to="/applicant/bookings"
                        className="block rounded-[8px] border border-brand-border px-3.5 py-2.5 hover:bg-brand-light/40 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-brand-primary tabular-nums">
                            {bk.bookingNumber}
                          </span>
                          <StatusBadge
                            status={bk.status}
                            label={statusCfg.label}
                            variant={statusCfg.variant}
                          />
                        </div>
                        <p className="text-sm font-medium text-brand-text truncate mt-0.5">
                          {bk.offeringTitle || bk.skillName} • {visibleTrainer}
                        </p>
                        <p className="text-xs text-brand-muted tabular-nums">
                          {bk.confirmedDate || bk.preferredDate} • {bk.confirmedStartTime || bk.preferredStartTime}–
                          {bk.confirmedEndTime || bk.preferredEndTime}
                        </p>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
