import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Award, Calendar, CheckCircle2, Laptop, ShieldCheck, Video } from 'lucide-react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  Button,
  ErrorState,
  LoadingSkeleton,
  PageHeader,
  StatCard,
  StatusBadge,
} from '../../../shared/components';
import { apiClient, getApiErrorMessage } from '../../../shared/services/apiClient';
import { useAuthStore } from '../../../shared/stores/authStore';
import { ApiSuccessResponse } from '../../../shared/types/api.types';

import { InterviewReadinessChecklist, type InterviewReadiness } from '../components/InterviewReadinessChecklist';

import { formatInterviewDateTime } from '../../../shared/utils/formatters';
import { TrainerProfileReviewFeedback } from '../../../shared/components/TrainerProfileReviewFeedback';

interface TrainerDashboardSummary {
  interviewReadiness?: InterviewReadiness;
  accountStatus: string;
  accountReviewNotes: string | null;
  profileApprovalStatus: string;
  profileReviewNotes: string | null;
  profileReviewFields?: string[];
  isPublished: boolean;
  profileCompletionPct: number;
  city: string | null;
  primaryExpertise: string | null;
  totalSkills: number;
  approvedDemos: number;
  pendingDemos: number;
  rejectedDemos: number;
  modesConfigured: boolean;
  onlineEnabled: boolean;
  offlineEnabled: boolean;
  onboardingPopupDone: boolean;
  interviewStatus?: string;
  interviewerName?: string | null;
  interviewScheduledAt?: string | null;
  interviewCompletedAt?: string | null;
  interviewResult?: string | null;
  interviewNotes?: string | null;
  isReadyForPublish?: boolean;
}

export const TrainerDashboardPage: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const outlet = useOutletContext<{ openOnboarding: () => void } | null>();
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['trainer', 'dashboard'],
    refetchInterval: 5000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<TrainerDashboardSummary>>(
        '/trainer/dashboard',
      );
      return res.data.data;
    },
  });

  const approved = data?.accountStatus === 'APPROVED';
  const skillsAdded = (data?.totalSkills ?? 0) > 0;
  const stage = data?.isPublished ? 'Profile live'
    : data?.accountStatus === 'MORE_INFO_REQUIRED' ? 'Admin requested updates'
    : data?.accountStatus === 'REJECTED' ? 'Account not approved'
    : data?.accountStatus === 'SUSPENDED' ? 'Account suspended'
    : data?.interviewStatus === 'SCHEDULED' ? 'Interview scheduled'
    : data?.interviewResult === 'ON_HOLD' ? 'Waiting for interview follow-up'
    : data?.interviewResult === 'PASSED' ? 'Account approved'
    : data?.interviewReadiness?.ready ? 'Ready for interview · Waiting for Admin to schedule'
    : approved ? 'Account approved'
    : data?.onboardingPopupDone ? 'Waiting for Admin review' : 'Finish onboarding';

  return (
    <div className="fmt-overview fmt-overview-trainer space-y-6">
      <PageHeader
        workspaceIntro="Trainer workspace"
        title={`Welcome, ${user?.fullName || 'Trainer'}`}
        description="See your verification status, upcoming interviews, and what to complete next."
        breadcrumbs={[{ label: 'Trainer' }, { label: 'Dashboard' }]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {data && <StatusBadge status={data.accountStatus} />}
            {data && <StatusBadge status={data.isPublished ? 'PUBLISHED' : 'UNPUBLISHED'} />}
          </div>
        }
      />

      {isLoading ? (
        <LoadingSkeleton rows={4} variant="card" />
      ) : error ? (
        <ErrorState message={getApiErrorMessage(error)} onRetry={() => refetch()} />
      ) : (
        <>
          {/* Interview Schedule & Evaluation Banner */}
          {data && data.interviewStatus && data.interviewStatus !== 'NOT_SCHEDULED' && (
            <div className="rounded-card border border-brand-border bg-white p-4 sm:p-5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-brand-primary" />
                  <h2 className="text-sm font-semibold text-brand-text">
                    Interview Schedule &amp; Evaluation
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={data.interviewStatus} />
                  {data.interviewResult && <StatusBadge status={data.interviewResult} />}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-brand-muted pt-1">
                {data.interviewerName && (
                  <p>
                    <strong className="text-brand-text">Interviewer:</strong> {data.interviewerName}
                  </p>
                )}
                {data.interviewScheduledAt && (
                  <p>
                    <strong className="text-brand-text">Scheduled:</strong>{' '}
                    {formatInterviewDateTime(data.interviewScheduledAt)}
                  </p>
                )}
                {data.interviewNotes && (
                  <p className="sm:col-span-3">
                    <strong className="text-brand-text">Remarks:</strong> {data.interviewNotes}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Account Approval Gate Notice */}
          {data && data.accountStatus !== 'APPROVED' && (
            <div className="rounded-card border border-[#FDE68A] bg-[#FEF3C7]/60 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-[#B45309] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#92400E]">
                    {stage}
                  </p>
                  <p className="text-xs text-[#78350F] leading-relaxed">
                    {data.accountStatus === 'PENDING_APPROVAL'
                      ? data.onboardingPopupDone
                        ? 'Your onboarding was submitted. You can still update your profile and teaching skills. Demo videos, booking requests, and sessions unlock after Admin approves your account.'
                        : 'Save your profile, add at least one teaching skill, and submit your teaching preferences for Admin review.'
                      : data.accountStatus === 'MORE_INFO_REQUIRED'
                        ? 'Admin requested additional information. Please update your profile, experience, certifications & documents in My Profile. Remaining sections unlock once approved.'
                        : 'Your trainer account is currently not active for onboarding.'}
                  </p>
                  {data.accountReviewNotes && (
                    <p className="text-xs font-medium text-[#92400E] pt-1">
                      Admin remarks: {data.accountReviewNotes}
                    </p>
                  )}
                </div>
              </div>
              {(data.accountStatus === 'PENDING_APPROVAL' ||
                data.accountStatus === 'MORE_INFO_REQUIRED') && (
                <Link to="/trainer/profile" className="shrink-0 w-full sm:w-auto">
                  <Button size="sm" className="w-full sm:w-auto">
                    Update Profile
                  </Button>
                </Link>
              )}
            </div>
          )}

          {data?.interviewReadiness && !data.isPublished &&
            !['PASSED', 'FAILED'].includes(data.interviewResult ?? '') &&
            !['SUSPENDED', 'REJECTED'].includes(data.accountStatus) && (
            <section className="rounded-card border border-brand-border bg-white p-5 space-y-3" aria-labelledby="interview-readiness-title">
              <h2 id="interview-readiness-title" className="text-base font-semibold text-brand-text">Interview Readiness Checklist</h2>
              <p className="text-sm text-brand-muted">
                {data.interviewStatus === 'SCHEDULED' ? 'Admin has scheduled your interview. See the details above.'
                  : data.interviewResult === 'ON_HOLD' ? 'Your interview is on hold. Check the Admin remarks above for next steps.'
                  : data.interviewReadiness.ready ? 'Ready for interview. Waiting for Admin to schedule.'
                  : 'Complete the items below so Admin can schedule your interview.'}
              </p>
              <InterviewReadinessChecklist readiness={data.interviewReadiness} permissions={user?.permissions}
                onContinueSetup={outlet?.openOnboarding} />
              <p className="text-xs text-brand-muted">Resumes and certificates are optional for the interview.</p>
            </section>
          )}

          {data?.profileApprovalStatus === 'REJECTED' && (
            <TrainerProfileReviewFeedback fields={data.profileReviewFields} notes={data.profileReviewNotes} trainerView />
          )}

          {/* Profile Completion Banner */}
          <div className="rounded-card border border-brand-border bg-brand-light p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-brand-text">
                  Overall Profile Progress ({data?.profileCompletionPct ?? 0}%)
                </h2>
                <p className="text-xs text-brand-muted">
                  This tracks the full profile, not whether you’re ready to interview. See your next step below.
                </p>
              </div>
              <Link to="/trainer/profile">
                <Button size="sm" className="w-full sm:w-auto">
                  Update My Profile
                </Button>
              </Link>
            </div>
            <div className="h-2.5 w-full rounded-full bg-brand-border overflow-hidden">
              <div
                className="h-full bg-brand-primary rounded-full transition-all duration-300"
                style={{ width: `${data?.profileCompletionPct ?? 0}%` }}
              />
            </div>
          </div>

          {/* KPI Cards (Live Phase 2 + Phase 3 Data — clickable to jump to each setup section) */}
          <div className="fmt-dashboard-metrics fmt-dashboard-metrics-trainer">
            <StatCard
              title="Account Status"
              value={data?.interviewResult === 'PASSED' && data?.accountStatus === 'APPROVED' ? 'Interview passed' : data?.accountStatus.replace(/_/g, ' ') ?? 'PENDING'}
              subtitle={`Profile review: ${data?.profileApprovalStatus === 'APPROVED' ? 'Verified' : data?.profileApprovalStatus === 'REJECTED' ? 'Updates requested' : 'Pending'}`}
              icon={<ShieldCheck className="h-5 w-5" />}
              to="/trainer/profile"
            />
            <StatCard
              title="My Teaching Skills"
              value={data?.totalSkills ?? 0}
              subtitle={skillsAdded ? 'Teaching skills saved' : 'Add a skill you can teach'}
              icon={<Award className="h-5 w-5" />}
              to="/trainer/skills"
            />
            <StatCard
              title="Approved Demos"
              value={data?.approvedDemos ?? 0}
              subtitle={`${data?.pendingDemos ?? 0} pending • ${data?.rejectedDemos ?? 0} rejected`}
              icon={<Video className="h-5 w-5" />}
              to={data?.accountStatus === 'APPROVED' ? '/trainer/demos' : '/trainer/profile'}
            />
            <StatCard
              title="Marketplace Visibility"
              value={data?.isPublished ? 'Live' : 'Hidden'}
              subtitle="Published by Admin after verification"
              icon={<CheckCircle2 className="h-5 w-5" />}
              to="/trainer/profile"
            />
            <StatCard
              title="Delivery Modes"
              value={
                data?.modesConfigured
                  ? [data.onlineEnabled ? 'Online' : null, data.offlineEnabled ? 'Offline' : null]
                      .filter(Boolean)
                      .join(' + ') || 'Disabled'
                  : 'Not Set'
              }
              subtitle="Configured teaching channels"
              icon={<Laptop className="h-5 w-5" />}
              to={data?.accountStatus === 'APPROVED' ? '/trainer/offerings' : '/trainer/profile'}
            />
          </div>

          {/* Your Onboarding Steps */}
          <div className="rounded-card border border-brand-border bg-white p-5 space-y-4">
            <h3 className="text-base font-semibold text-brand-text">Your Onboarding Steps</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                {
                  to: '/trainer/profile',
                  label: '1. Onboarding submission',
                  done: Boolean(data?.onboardingPopupDone),
                  locked: false,
                  sub: data?.onboardingPopupDone ? undefined : 'Not submitted',
                },
                {
                  to: '/trainer/skills',
                  label: '2. Teaching skills',
                  done: skillsAdded,
                  locked: false,
                },
                {
                  to: '/trainer/demos',
                  label: '3. Skill Demos',
                  done: (data?.approvedDemos ?? 0) > 0,
                  locked: data?.accountStatus !== 'APPROVED',
                  sub:
                    (data?.approvedDemos ?? 0) === 0 && (data?.pendingDemos ?? 0) > 0
                      ? 'Pending review'
                      : undefined,
                },
                {
                  to: '/trainer/offerings',
                  label: '4. Delivery Modes',
                  done: Boolean(data?.modesConfigured),
                  locked: data?.accountStatus !== 'APPROVED',
                },

              ].map((step) =>
                step.locked ? (
                  <div
                    key={step.to}
                    aria-disabled="true"
                    className="rounded-control border border-brand-border bg-brand-light/30 p-3 flex flex-col justify-between gap-2 opacity-60 cursor-not-allowed"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-brand-muted">{step.label}</span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                        After account approval
                      </span>
                    </div>
                  </div>
                ) : (
                  <Link
                    key={step.to}
                    to={step.to}
                    className={`rounded-control border p-3 flex flex-col justify-between gap-2 transition-colors ${
                      step.done
                        ? 'border-[#BBF7D0] bg-[#DCFCE7]/40 hover:bg-[#DCFCE7]/70'
                        : 'border-brand-border bg-brand-light/40 hover:border-brand-primary'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-brand-text">{step.label}</span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          step.done
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : 'bg-[#FEF3C7] text-[#B45309]'
                        }`}
                      >
                        {step.done ? 'Done' : step.sub || 'To do'}
                      </span>
                    </div>
                  </Link>
                ),
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
