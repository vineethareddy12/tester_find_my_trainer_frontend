import React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  UserCheck,
  GraduationCap,
  ShieldCheck,
  Users,
  Video,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Badge,
  Button,
  ErrorState,
  LoadingSkeleton,
  PageHeader,
  StatCard,
  StatusBadge,
} from '../../../shared/components';
import { apiClient, getApiErrorMessage } from '../../../shared/services/apiClient';
import { ApiSuccessResponse } from '../../../shared/types/api.types';
import { useAuthStore } from '../../../shared/stores/authStore';

interface TrainerProgressSummary {
  id: string;
  fullName: string;
  email: string;
  accountStatus: string;
  isPublished: boolean;
  profileCompletionPct: number;
  onboardingSubmitted: boolean;
  readyToInterview: boolean;
  interviewStatus: string;
  interviewResult: string | null;
  onboardingProgress: {
    profileDetailsDone: boolean;
    skillsDone: boolean;
    demoUploadedDone: boolean;
    demoApprovedDone: boolean;
    modesDone: boolean;
    offeringsDone: boolean;
    availabilityDone: boolean;
    completedStepsCount: number;
    totalStepsCount: number;
    nextPendingStep: string;
  };
}

interface AdminDashboardOverview {
  totalUsers: number;
  activeUsers: number;
  totalTrainers: number;
  publishedTrainers: number;
  pendingTrainerApprovals: number;
  pendingDemoReviews: number;
  totalApplicants: number;
  recentAuditCount: number;
  readyForInterviewCount: number;
  scheduledInterviewCount: number;
  trainerProgressList: TrainerProgressSummary[];
}

function trainerStage(tr: TrainerProgressSummary): string {
  if (tr.accountStatus === 'SUSPENDED') return 'Account suspended';
  if (tr.accountStatus === 'REJECTED') return 'Account not approved';
  if (tr.accountStatus === 'MORE_INFO_REQUIRED') return 'Waiting for trainer updates';
  if (tr.isPublished) return 'Published';
  if (tr.interviewStatus === 'SCHEDULED') return 'Interview scheduled';
  if (tr.readyToInterview) return tr.interviewResult === 'ON_HOLD' ? 'Ready for follow-up' : 'Ready to interview';
  if (tr.interviewResult === 'ON_HOLD') return 'Interview on hold';
  if (tr.interviewResult === 'PASSED') {
    return tr.onboardingProgress.demoApprovedDone
      ? 'Demo approved; check publishing requirements'
      : tr.onboardingProgress.demoUploadedDone
        ? 'Review the submitted demo'
        : 'Waiting for a skill demo';
  }
  return tr.onboardingSubmitted ? 'Submitted; interview details incomplete' : 'Setup in progress';
}

export const AdminDashboardPage: React.FC = () => {
  const permissions = useAuthStore((state) => state.user?.permissions);
  const canReview = Boolean(permissions?.includes('admin.trainers.view'));
  const canManageSettings = Boolean(permissions?.includes('admin.settings.manage'));
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['admin', 'dashboard-overview'],
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<AdminDashboardOverview>>(
        '/admin/dashboard-overview',
      );
      return res.data.data;
    },
  });

  return (
    <div className="fmt-overview fmt-overview-admin space-y-6">
      <PageHeader
        workspaceIntro="Marketplace operations"
        title="Admin Dashboard"
        description="Review trainers, track interviews, and see what needs your decision."
        breadcrumbs={[{ label: 'Admin' }, { label: 'Dashboard' }]}
        actions={
          <div className="flex flex-col sm:flex-row gap-2">
            {canReview && <Link to="/admin/trainers">
              <Button className="w-full sm:w-auto">Review Trainers</Button>
            </Link>}
            {canManageSettings && <Link to="/admin/settings">
              <Button variant="outline" className="w-full sm:w-auto">
                Manage RBAC &amp; Settings
              </Button>
            </Link>}
          </div>
        }
      />

      {isLoading ? (
        <LoadingSkeleton rows={4} variant="card" />
      ) : error ? (
        <ErrorState message={getApiErrorMessage(error)} onRetry={() => refetch()} />
      ) : (
        <>
          <div className="fmt-dashboard-metrics fmt-dashboard-metrics-admin">
            <StatCard
              title="Registered Trainers"
              value={data?.totalTrainers ?? 0}
              subtitle={`${data?.publishedTrainers ?? 0} published`}
              icon={<GraduationCap className="h-5 w-5" />}
              to={canReview ? "/admin/trainers" : undefined}
            />
            <StatCard
              title="Pending Demo Videos"
              value={data?.pendingDemoReviews ?? 0}
              subtitle="Teaching demos awaiting review"
              icon={<Video className="h-5 w-5" />}
              to={canReview ? "/admin/trainers" : undefined}
            />
            <StatCard
              title="Ready to Interview"
              value={data?.readyForInterviewCount ?? 0}
              subtitle="Readiness checks passed; needs an interview or follow-up"
              icon={<UserCheck className="h-5 w-5" />}
              to={canReview ? "/admin/trainers" : undefined}
            />
            <StatCard
              title="Scheduled Interviews"
              value={data?.scheduledInterviewCount ?? 0}
              subtitle="Interviews with a time set and no recorded result"
              icon={<Calendar className="h-5 w-5" />}
              to={canReview ? "/admin/interviews" : undefined}
            />
            <StatCard
              title="Platform Accounts"
              value={data?.totalUsers ?? 0}
              subtitle={`${data?.activeUsers ?? 0} verified active • ${data?.totalApplicants ?? 0} applicants`}
              icon={<Users className="h-5 w-5" />}
              to={canManageSettings ? "/admin/settings?tab=users" : undefined}
            />
            <StatCard
              title="Audit Trail Events"
              value={data?.recentAuditCount ?? 0}
              subtitle="Recorded governance & RBAC actions"
              icon={<ClipboardList className="h-5 w-5" />}
              to={canManageSettings ? "/admin/settings?tab=audit" : undefined}
            />
          </div>

          {/* Live Trainer Onboarding Progress Tracker */}
          <div className="rounded-card border border-brand-border bg-white p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-brand-border pb-3">
              <div>
                <h2 className="text-base font-semibold text-brand-text">
                  Trainer Onboarding Progress Tracker
                </h2>
                <p className="text-xs text-brand-muted">
                  See recent trainers, what’s complete, and which step comes next.
                </p>
              </div>
              {canReview && <Link to="/admin/trainers">
                <Button size="sm" variant="outline">
                  View All Trainers
                </Button>
              </Link>}
            </div>

            {(data?.trainerProgressList?.length ?? 0) === 0 ? (
              <p className="text-sm text-brand-muted">No trainers registered yet.</p>
            ) : (
              <div className="space-y-3">
                {data!.trainerProgressList.map((tr) => {
                  const p = tr.onboardingProgress;
                  const chips = [
                    { label: 'Onboarding submitted', done: tr.onboardingSubmitted },
                    { label: 'Skills', done: p.skillsDone },
                    { label: 'Demo', done: p.demoUploadedDone },
                    { label: 'Modes', done: p.modesDone },
                    { label: 'Demo Approved', done: p.demoApprovedDone },
                  ];
                  return (
                    <div
                      key={tr.id}
                      className="rounded-control border border-brand-border bg-brand-light/30 p-4 space-y-3"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-sm text-brand-text">{tr.fullName}</p>
                            <StatusBadge status={tr.accountStatus} />
                            <StatusBadge status={tr.isPublished ? 'PUBLISHED' : 'UNPUBLISHED'} />
                          </div>
                          <p className="text-xs text-brand-muted break-all">{tr.email}</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <div className="w-40 space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="text-brand-muted">
                                {p.completedStepsCount}/{p.totalStepsCount} steps
                              </span>
                              <span className="font-semibold text-brand-primary tabular-nums">
                                {tr.profileCompletionPct}%
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-brand-border overflow-hidden">
                              <div
                                className="h-full bg-brand-primary rounded-full transition-all"
                                style={{ width: `${tr.profileCompletionPct}%` }}
                              />
                            </div>
                          </div>
                          {canReview && <Link to={`/admin/trainers/${tr.id}`}>
                            <Button size="sm" variant="outline" icon={<Eye className="h-3.5 w-3.5" />}>
                              Inspect
                            </Button>
                          </Link>}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {chips.map((c) => (
                          <span
                            key={c.label}
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium border ${
                              c.done
                                ? 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]'
                                : 'bg-white text-brand-muted border-brand-border'
                            }`}
                          >
                            {c.done ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : (
                              <Clock className="h-3 w-3" />
                            )}
                            {c.label}
                          </span>
                        ))}
                        <Badge variant={tr.readyToInterview || tr.isPublished ? 'success' : 'warning'}>
                          {trainerStage(tr)}
                        </Badge>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-card border border-brand-border bg-white p-5 space-y-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-brand-primary" />
              <h2 className="text-base font-semibold text-brand-text">
                Trainer Review and Publishing
              </h2>
            </div>
            <p className="text-sm text-brand-muted leading-relaxed">
              Check interview readiness, record the result, then review the profile and teaching demo before publishing.
            </p>
          </div>
        </>
      )}
    </div>
  );
};
