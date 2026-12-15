import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Calendar, CheckCircle2, FileText, Trash2, UserCheck } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Avatar,
  Badge,
  Button,
  ErrorState,
  LoadingSkeleton,
  Modal,
  PageHeader,
  StatusBadge,
  Switch,
  Textarea,
  VideoPlayer,
} from '../../../shared/components';
import { ManagedDocumentActions } from '../../../shared/components/ManagedDocumentActions';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { apiClient, getApiErrorMessage } from '../../../shared/services/apiClient';
import { ApiSuccessResponse } from '../../../shared/types/api.types';
import { formatDate, formatInterviewDateTime } from '../../../shared/utils/formatters';
import { useAuthStore } from '../../../shared/stores/authStore';
import { TRAINER_REVIEW_AREAS, TrainerProfileReviewFeedback } from '../../../shared/components/TrainerProfileReviewFeedback';

interface TrainerDetail {
  id: string;
  trainerInvite?: { expiresAt: string | null } | null;
  fullName: string;
  email: string;
  phone: string | null;
  headline: string | null;
  bio: string | null;
  primaryExpertise: string | null;
  totalExperienceYears: number;
  experienceProvided?: boolean;
  photoUrl: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  languages: string[];
  accountStatus: string;
  accountReviewNotes: string | null;
  profileApprovalStatus: string;
  profileReviewNotes: string | null;
  profileReviewFields?: string[];
  isPublished: boolean;
  profileCompletionPct: number;
  expectedFee?: number | null;
  expectedCurrency?: string;
  preferredModes?: string[];
  preferredBatches?: string[];
  availableFromMonth?: string | null;
  availableToMonth?: string | null;
  interviewReadiness?: { ready: boolean; checks: Array<{ label: string; done: boolean }> };
  interviewStatus?: string;
  interviewerName?: string | null;
  interviewScheduledAt?: string | null;
  interviewCompletedAt?: string | null;
  interviewResult?: string | null;
  interviewNotes?: string | null;
  isReadyForPublish?: boolean;
  onboardingProgress?: {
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
  modeSetting?: {
    onlineEnabled: boolean;
    onlinePlatforms: string[];
    primaryTimeZone: string;
    offlineEnabled: boolean;
    offlineCities: string[];
    preferredLocations: string[];
    travelAvailable: boolean;
    maxTravelDistanceKm: number | null;
  } | null;
  offerings?: Array<{
    id: string;
    title: string;
    skillName: string;
    trainingMode: string;
    trainingType: string;
    price: number;
    currency: string;
    minBatchSize: number;
    maxBatchSize: number;
    totalSessions: number;
    isActive: boolean;
  }>;
  availabilityRules?: Array<{
    id: string;
    skillName: string;
    offeringTitle: string | null;
    trainingMode: string;
    daysOfWeek: string[];
    startTime: string;
    endTime: string;
    timeZone: string;
    capacity: number;
    isActive: boolean;
  }>;
  experiences: Array<{
    id: string;
    organization: string;
    roleTitle: string;
    startDate: string;
    endDate: string | null;
    isCurrent: boolean;
    description: string | null;
  }>;
  certifications: Array<{
    id: string;
    title: string;
    issuingBody: string;
    issueDate: string | null;
    credentialId: string | null;
    certificateFileUrl: string | null;
    fileId?: string | null;
  }>;
  documents: Array<{
    id: string;
    documentType: string;
    fileName: string;
    fileUrl: string | null;
    fileId?: string | null;
  }>;
  skills: Array<{
    id: string;
    skillName: string;
    categoryName: string;
    proficiencyLevel: string;
    yearsExperience: number;
    description: string | null;
    demoVideos: Array<{
      id: string;
      title: string;
      description: string | null;
      videoUrl: string | null;
      mediaManaged?: boolean;
      processingStatus?: string;
      pendingReviewStatus?: string | null;
      pendingVersionId?: string | null;
      activeVersionId?: string | null;
      reviewStatus: string;
      reviewNotes: string | null;
    }>;
  }>;
}

export const AdminTrainerDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.showToast);
  const canReviewProfile = useAuthStore((state) => state.user?.permissions.includes('admin.trainers.approve'));

  // Modal state for reason/notes on account, profile, or demo actions
  const [modalAction, setModalAction] = useState<{
    kind: 'ACCOUNT' | 'PROFILE' | 'DEMO';
    targetId: string;
    versionId?: string;
    decision: string;
    title: string;
  } | null>(null);
  const [notes, setNotes] = useState('');
  const [reviewFields, setReviewFields] = useState<string[]>([]);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [cardPreviewOpen, setCardPreviewOpen] = useState(false);

  // Interview form state
  const [interviewerName, setInterviewerName] = useState('');
  const [interviewScheduledAt, setInterviewScheduledAt] = useState('');
  const [interviewNotes, setInterviewNotes] = useState('');
  const [interviewResult, setInterviewResult] = useState<'PASSED' | 'FAILED' | 'ON_HOLD'>('PASSED');
  const [interviewCompleteNotes, setInterviewCompleteNotes] = useState('');
  const [selectedTrainings, setSelectedTrainings] = useState<string[]>([]);

  const detailQuery = useQuery({
    queryKey: ['admin', 'trainer', id],
    enabled: Boolean(id),
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<TrainerDetail>>(`/admin/trainers/${id}`);
      return res.data.data;
    },
  });

  const refreshAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin', 'trainer', id] }),
      queryClient.invalidateQueries({ queryKey: ['admin', 'trainers'] }),
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard-overview'] }),
      queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] }),
    ]);
  };

  const inviteMutation = useMutation({
    mutationFn: () => apiClient.post<ApiSuccessResponse<{ loggedOnly: boolean }>>(`/admin/trainers/${id}/send-invite`),
    onSuccess: (response) => {
      showToast(response.data.data.loggedOnly ? 'Invite logged in this preview. No email was sent.' : 'Invite accepted by the email provider.', 'success');
      refreshAll();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const accountMutation = useMutation({
    mutationFn: (payload: { decision: string; notes?: string }) =>
      apiClient.post(`/admin/trainers/${id}/account-decision`, payload),
    onSuccess: () => {
      showToast('Account status updated', 'success');
      setModalAction(null);
      setNotes('');
      refreshAll();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const profileMutation = useMutation({
    mutationFn: (payload: { decision: string; notes?: string; fields?: string[] }) =>
      apiClient.post(`/admin/trainers/${id}/profile-decision`, payload),
    onSuccess: (_result, payload) => {
      showToast(payload.decision === 'APPROVED' ? 'Profile verified. This has not published the trainer.' : 'Profile updates requested.', 'success');
      setReviewFields([]);
      setModalAction(null);
      setNotes('');
      refreshAll();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const demoMutation = useMutation({
    mutationFn: ({ demoId, decision, reviewNotes, versionId }: { demoId: string; decision: string; reviewNotes?: string; versionId?: string }) =>
      apiClient.patch(`/admin/demos/${demoId}/review`, { decision, notes: reviewNotes, versionId }),
    onSuccess: () => {
      showToast('Demo review saved', 'success');
      setModalAction(null);
      setNotes('');
      refreshAll();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const publishMutation = useMutation({
    mutationFn: (isPublished: boolean) =>
      apiClient.patch(`/admin/trainers/${id}/publish`, { isPublished }),
    onSuccess: (_res, val) => {
      showToast(val ? 'Trainer published to marketplace' : 'Trainer unpublished', 'success');
      refreshAll();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const suspendMutation = useMutation({
    mutationFn: (suspend: boolean) =>
      apiClient.patch(`/admin/trainers/${id}/status`, { suspend }),
    onSuccess: (_res, val) => {
      showToast(val ? 'Trainer deactivated' : 'Trainer activated', 'success');
      refreshAll();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const scheduleInterviewMutation = useMutation({
    mutationFn: (payload: { interviewerName: string; interviewScheduledAt: string; interviewNotes?: string }) =>
      apiClient.post(`/admin/trainers/${id}/interview/schedule`, payload),
    onSuccess: () => {
      showToast('Interview scheduled. The trainer can see it on their dashboard.', 'success');
      refreshAll();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const completeInterviewMutation = useMutation({
    mutationFn: (payload: { result: 'PASSED' | 'FAILED' | 'ON_HOLD'; interviewNotes?: string }) =>
      apiClient.post(`/admin/trainers/${id}/interview/complete`, payload),
    onSuccess: () => {
      showToast('Interview result saved', 'success');
      refreshAll();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const markReadyMutation = useMutation({
    mutationFn: (notesText?: string) =>
      apiClient.post(`/admin/trainers/${id}/mark-ready`, { notes: notesText }),
    onSuccess: () => {
      showToast('Trainer marked ready (100% complete)', 'success');
      refreshAll();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const deleteTrainerMutation = useMutation({
    mutationFn: () => apiClient.delete(`/admin/trainers/${id}`),
    onSuccess: () => {
      showToast('Trainer deleted permanently', 'success');
      queryClient.invalidateQueries({ queryKey: ['admin', 'trainers'] });
      navigate('/admin/trainers');
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  if (detailQuery.isLoading) return <LoadingSkeleton rows={6} />;
  if (detailQuery.error || !detailQuery.data) {
    return (
      <ErrorState
        message={getApiErrorMessage(detailQuery.error, 'Trainer not found')}
        onRetry={() => detailQuery.refetch()}
      />
    );
  }

  const trainer = detailQuery.data;
  const passedInterview = trainer.interviewStatus === 'COMPLETED' && trainer.interviewResult === 'PASSED';
  const finalInterview = trainer.interviewStatus === 'COMPLETED' && trainer.interviewResult !== 'ON_HOLD';

  const verifying = modalAction?.kind === 'PROFILE' && modalAction.decision === 'APPROVED';
  const requestingUpdates = modalAction?.kind === 'PROFILE' && modalAction.decision === 'REJECTED';
  const profileStage = trainer.profileApprovalStatus === 'APPROVED' ? 'Verified' : trainer.profileApprovalStatus === 'REJECTED' ? 'Updates requested' : 'Pending verification';

  const submitModal = () => {
    if (!modalAction) return;
    if (modalAction.kind === 'ACCOUNT') {
      accountMutation.mutate({ decision: modalAction.decision, notes: notes || undefined });
    } else if (modalAction.kind === 'PROFILE') {
      profileMutation.mutate({ decision: modalAction.decision, notes: notes.trim() || undefined, ...(requestingUpdates && { fields: reviewFields }) });
    } else {
      demoMutation.mutate({
        demoId: modalAction.targetId,
        decision: modalAction.decision,
        reviewNotes: notes || undefined,
        versionId: modalAction.versionId,
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={trainer.fullName}
        description={trainer.headline || trainer.primaryExpertise || trainer.email}
        breadcrumbs={[
          { label: 'Admin', to: '/admin/dashboard' },
          { label: 'Trainers', to: '/admin/trainers' },
          { label: trainer.fullName },
        ]}
        actions={
          <Link to="/admin/trainers">
            <Button variant="outline" icon={<ArrowLeft className="h-4 w-4" />}>
              Back to Trainers
            </Button>
          </Link>
        }
      />

      {trainer.trainerInvite && (
        <section className="rounded-card border border-brand-border bg-white p-5 space-y-2">
          <h2 className="text-sm font-semibold text-brand-text">Trainer invitation</h2>
          <p className="text-sm text-brand-muted">
            {trainer.trainerInvite.expiresAt
              ? (Date.parse(trainer.trainerInvite.expiresAt) <= Date.now() ? 'Invite expired.' : 'Waiting for the trainer to accept.')
              : 'Unpublished draft. No invitation sent.'} The invite lets {trainer.email} verify their email and set their own password.
          </p>
          {canReviewProfile && (
            <Button loading={inviteMutation.isPending} onClick={() => inviteMutation.mutate()}>
              {trainer.trainerInvite.expiresAt ? 'Resend Invite' : 'Send Invite'}
            </Button>
          )}
        </section>
      )}

      {/* Onboarding Progress Tracker */}
      {trainer.onboardingProgress && (
        <div className="rounded-card border border-brand-border bg-white p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-brand-text">
                Trainer Onboarding Progress ({trainer.profileCompletionPct}%)
              </h2>
              <p className="text-xs text-brand-muted">
                Completed {trainer.onboardingProgress.completedStepsCount} of{' '}
                {trainer.onboardingProgress.totalStepsCount} setup steps · Next pending:{' '}
                <strong className="text-brand-primary">
                  {trainer.onboardingProgress.nextPendingStep}
                </strong>
              </p>
            </div>
            <Badge
              variant={
                trainer.onboardingProgress.completedStepsCount ===
                trainer.onboardingProgress.totalStepsCount
                  ? 'success'
                  : 'warning'
              }
            >
              {trainer.onboardingProgress.completedStepsCount}/
              {trainer.onboardingProgress.totalStepsCount} Complete
            </Badge>
          </div>
          <div className="h-2.5 w-full rounded-full bg-brand-border overflow-hidden">
            <div
              className="h-full bg-brand-primary rounded-full"
              style={{ width: `${trainer.profileCompletionPct}%` }}
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs">
            {[
              { label: '1. Profile & Docs', done: trainer.onboardingProgress.profileDetailsDone },
              { label: '2. Skills Added', done: trainer.onboardingProgress.skillsDone },
              { label: '3. Demo Uploaded', done: trainer.onboardingProgress.demoUploadedDone },
              { label: '4. Delivery Modes', done: trainer.onboardingProgress.modesDone },
              { label: '5. Demo Approved', done: trainer.onboardingProgress.demoApprovedDone },
            ].map((s) => (
              <div
                key={s.label}
                className={`rounded-control border px-2.5 py-2 font-medium ${
                  s.done
                    ? 'border-[#BBF7D0] bg-[#DCFCE7]/60 text-[#15803D]'
                    : 'border-brand-border bg-brand-light/40 text-brand-muted'
                }`}
              >
                <span className="block truncate">{s.label}</span>
                <span className="text-[11px]">{s.done ? 'Completed' : 'Pending'}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Streamlined Interview, Verification & Account Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Interview Workflow */}
        <div className="rounded-card border border-brand-border bg-white p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-brand-text flex items-center gap-2">
              <Calendar className="h-4 w-4 text-brand-primary" />
              Interview &amp; Evaluation
            </h2>
            <div className="flex items-center gap-1.5">
              <StatusBadge status={trainer.interviewStatus || 'NOT_SCHEDULED'} />
              {trainer.interviewResult && <StatusBadge status={trainer.interviewResult} />}
            </div>
          </div>

          {trainer.interviewerName && (
            <div className="rounded-control border border-brand-border bg-brand-light/40 p-3 text-xs space-y-1">
              <p className="text-brand-text">
                <strong>Interviewer:</strong> {trainer.interviewerName}
              </p>
              {trainer.interviewScheduledAt && (
                <p className="text-brand-muted">
                  <strong>Scheduled:</strong> {formatInterviewDateTime(trainer.interviewScheduledAt)}
                </p>
              )}
              {trainer.interviewNotes && (
                <p className="text-brand-muted">
                  <strong>Notes:</strong> {trainer.interviewNotes}
                </p>
              )}
            </div>
          )}

          {trainer.interviewReadiness && (
            <div className="rounded-control border border-brand-border p-3 text-xs space-y-2">
              <p className="font-semibold">{trainer.interviewReadiness.ready ? 'Ready to interview' : 'Not ready to interview'}</p>
              <ul className="space-y-1">
                {trainer.interviewReadiness.checks.map((check) => (
                  <li key={check.label}>{check.done ? 'Done' : 'Missing'}: {check.label}</li>
                ))}
              </ul>
              <p>Resume and certificates are optional at this stage.</p>
            </div>
          )}

          {/* Schedule Interview Form */}
          <div className="space-y-2.5 border-t border-brand-border pt-3">
            <p className="text-xs font-semibold text-brand-text">1. Assign Interviewer &amp; Schedule</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Interviewer Name *"
                value={interviewerName}
                onChange={(e) => setInterviewerName(e.target.value)}
                className="rounded-control border border-brand-border px-3 py-2 text-xs text-brand-text focus:border-brand-primary focus:outline-none"
              />
              <input
                type="datetime-local"
                min={new Date().toISOString().slice(0, 16)}
                aria-label="Interview date and time in your local timezone"
                value={interviewScheduledAt}
                onChange={(e) => setInterviewScheduledAt(e.target.value)}
                className="rounded-control border border-brand-border px-3 py-2 text-xs text-brand-text focus:border-brand-primary focus:outline-none"
              />
            </div>
            <p className="text-xs text-brand-muted">Choose a future time in your timezone: {Intl.DateTimeFormat().resolvedOptions().timeZone}.</p>
            <input
              type="text"
              placeholder="Interview notes or meeting link (optional)"
              value={interviewNotes}
              onChange={(e) => setInterviewNotes(e.target.value)}
              className="w-full rounded-control border border-brand-border px-3 py-2 text-xs text-brand-text focus:border-brand-primary focus:outline-none"
            />
            <Button
              size="sm"
              variant="outline"
              loading={scheduleInterviewMutation.isPending}
              disabled={finalInterview || trainer.interviewReadiness?.ready !== true || interviewerName.trim().length < 2 || interviewerName.trim().length > 120 || interviewNotes.trim().length > 1000 || !interviewScheduledAt || new Date(interviewScheduledAt).getTime() <= Date.now()}
              onClick={() =>
                scheduleInterviewMutation.mutate({
                  interviewerName: interviewerName.trim(),
                  interviewScheduledAt: new Date(interviewScheduledAt).toISOString(),
                  interviewNotes: interviewNotes.trim() || undefined,
                })
              }
            >
              Schedule Interview
            </Button>
          </div>

          {/* Complete Interview & Result Form */}
          <div className="space-y-2.5 border-t border-brand-border pt-3">
            <p className="text-xs font-semibold text-brand-text">
              2. Mark Interview Completed &amp; Result
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                value={interviewResult}
                onChange={(e) => setInterviewResult(e.target.value as 'PASSED' | 'FAILED' | 'ON_HOLD')}
                className="rounded-control border border-brand-border px-3 py-2 text-xs text-brand-text focus:border-brand-primary focus:outline-none"
              >
                <option value="PASSED">Passed (Unlocks Demo Videos)</option>
                <option value="ON_HOLD">On Hold / Needs Follow-up</option>
                <option value="FAILED">Failed</option>
              </select>
              <input
                type="text"
                placeholder={interviewResult === 'PASSED' ? 'Evaluation remarks (optional)' : 'Reason (at least 5 characters)'}
                value={interviewCompleteNotes}
                onChange={(e) => setInterviewCompleteNotes(e.target.value)}
                className="rounded-control border border-brand-border px-3 py-2 text-xs text-brand-text focus:border-brand-primary focus:outline-none"
              />
            </div>
            {interviewResult === 'PASSED' && trainer.skills.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-brand-muted">
                  Selected For Training(s):
                </p>
                <div className="flex flex-wrap gap-2">
                  {trainer.skills.map((s) => {
                    const checked = selectedTrainings.includes(s.skillName);
                    return (
                      <label
                        key={s.id}
                        className={`inline-flex items-center gap-1.5 rounded-control border px-2.5 py-1 text-xs cursor-pointer ${
                          checked
                            ? 'border-brand-primary bg-brand-primary/10 text-brand-primary font-medium'
                            : 'border-brand-border bg-white text-brand-text'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedTrainings((prev) => [...prev, s.skillName]);
                            } else {
                              setSelectedTrainings((prev) =>
                                prev.filter((name) => name !== s.skillName),
                              );
                            }
                          }}
                          className="rounded border-brand-border"
                        />
                        {s.skillName}
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
            <Button
              size="sm"
              loading={completeInterviewMutation.isPending}
              disabled={!trainer.interviewScheduledAt || trainer.interviewStatus !== 'SCHEDULED' || new Date(trainer.interviewScheduledAt).getTime() > Date.now() || (interviewResult !== 'PASSED' && interviewCompleteNotes.trim().length < 5)}
              onClick={() => {
                const selectedPrefix =
                  interviewResult === 'PASSED' && selectedTrainings.length > 0
                    ? `Selected for: ${selectedTrainings.join(', ')}. `
                    : '';
                const combinedNotes = `${selectedPrefix}${interviewCompleteNotes.trim()}`.trim();
                completeInterviewMutation.mutate({
                  result: interviewResult,
                  interviewNotes: combinedNotes || undefined,
                });
              }}
              icon={<UserCheck className="h-4 w-4" />}
            >
              Save Interview Result
            </Button>
          </div>
        </div>

        {/* Final Readiness, Publish & Account Controls */}
        <div className="rounded-card border border-brand-border bg-white p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-brand-text">
              Profile Readiness &amp; Account Controls
            </h2>
          </div>
          <dl className="grid gap-2 rounded-control bg-brand-light/40 p-3 text-xs">
            <div><dt className="font-semibold">Interview</dt><dd>{passedInterview ? (trainer.accountStatus === 'APPROVED' ? 'Passed · Demo upload unlocked' : 'Passed · Account access restricted') : trainer.interviewResult === 'FAILED' ? 'Failed' : trainer.interviewResult === 'ON_HOLD' ? 'On hold' : trainer.interviewStatus === 'SCHEDULED' ? 'Scheduled' : 'Not scheduled'}</dd></div>
            <div><dt className="font-semibold">Profile review</dt><dd>{profileStage}</dd></div>
            <div><dt className="font-semibold">Marketplace</dt><dd>{trainer.isPublished ? 'Published' : 'Not published'}</dd></div>
          </dl>
          {trainer.profileApprovalStatus === 'REJECTED' && (
            <TrainerProfileReviewFeedback fields={trainer.profileReviewFields} notes={trainer.profileReviewNotes} />
          )}

          <div className="rounded-control border border-brand-border bg-brand-light/40 p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-brand-text">
                Overall Profile Completion
              </span>
              <span className="font-semibold text-brand-primary tabular-nums">
                {trainer.profileCompletionPct}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-brand-border overflow-hidden">
              <div
                className="h-full bg-brand-primary rounded-full transition-all"
                style={{ width: `${trainer.profileCompletionPct}%` }}
              />
            </div>
            <p className="text-[11px] text-brand-muted">
              After the interview passes and the profile is verified, click{' '}
              <strong>Mark Ready (100%)</strong> to finalize the trainer profile.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              loading={markReadyMutation.isPending}
              disabled={Boolean(trainer.isReadyForPublish) || !passedInterview || trainer.accountStatus !== 'APPROVED' || trainer.profileApprovalStatus !== 'APPROVED'}
              onClick={() => markReadyMutation.mutate(undefined)}
              icon={<CheckCircle2 className="h-4 w-4" />}
            >
              {trainer.isReadyForPublish ? 'Marked Ready (100%)' : 'Mark Ready (100%)'}
            </Button>
            {canReviewProfile && <>
              <Button
                size="sm"
                disabled={!passedInterview || trainer.accountStatus !== 'APPROVED' || trainer.profileApprovalStatus === 'APPROVED'}
                onClick={() => setModalAction({ kind: 'PROFILE', targetId: trainer.id, decision: 'APPROVED', title: 'Verify trainer profile' })}
              >
                {trainer.profileApprovalStatus === 'APPROVED' ? 'Profile Verified' : 'Verify Profile'}
              </Button>
              <Button size="sm" variant="outline" onClick={() => {
                setReviewFields([]);
                setNotes('');
                setModalAction({ kind: 'PROFILE', targetId: trainer.id, decision: 'REJECTED', title: 'Request Profile Updates' });
              }}>
                Request Profile Updates
              </Button>
            </>}
          </div>

          <div className="border-t border-brand-border pt-3">
            <Switch
              label="Publish Trainer Publicly"
              description="Show this trainer on the public Find Trainers marketplace."
              checked={trainer.isPublished}
              disabled={publishMutation.isPending}
              onChange={(val) => publishMutation.mutate(val)}
            />
          </div>

          <div className="border-t border-brand-border pt-3 flex flex-wrap gap-2">
            <Button
              size="sm"
              variant={trainer.accountStatus === 'SUSPENDED' ? 'primary' : 'outline'}
              loading={suspendMutation.isPending}
              onClick={() => suspendMutation.mutate(trainer.accountStatus !== 'SUSPENDED')}
            >
              {trainer.accountStatus === 'SUSPENDED' ? 'Activate Trainer' : 'Deactivate Trainer'}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setCardPreviewOpen(true)}
            >
              Preview Public Card
            </Button>
            <Button
              size="sm"
              variant="danger"
              icon={<Trash2 className="h-4 w-4" />}
              onClick={() => setDeleteConfirmOpen(true)}
            >
              Delete Permanently
            </Button>
          </div>
        </div>
      </div>

      {/* Training Preferences & Availability Window */}
      <div className="rounded-card border border-brand-border bg-white p-5 space-y-3">
        <h3 className="text-sm font-semibold text-brand-text">
          Training Preferences &amp; Availability Window
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="rounded-control border border-brand-border bg-brand-light/40 p-3">
            <p className="text-brand-muted">Expected Fee</p>
            <p className="font-semibold text-brand-text mt-1">
              {trainer.expectedFee != null
                ? `${trainer.expectedCurrency || 'INR'} ${trainer.expectedFee.toLocaleString()}`
                : 'Not specified'}
            </p>
          </div>
          <div className="rounded-control border border-brand-border bg-brand-light/40 p-3">
            <p className="text-brand-muted">Preferred Modes</p>
            <p className="font-semibold text-brand-text mt-1">
              {trainer.preferredModes && trainer.preferredModes.length > 0
                ? trainer.preferredModes.join(', ')
                : 'Not specified'}
            </p>
          </div>
          <div className="rounded-control border border-brand-border bg-brand-light/40 p-3">
            <p className="text-brand-muted">Batch Formats</p>
            <p className="font-semibold text-brand-text mt-1">
              {trainer.preferredBatches && trainer.preferredBatches.length > 0
                ? trainer.preferredBatches.join(', ')
                : 'Not specified'}
            </p>
          </div>
          <div className="rounded-control border border-brand-border bg-brand-light/40 p-3">
            <p className="text-brand-muted">Availability Window</p>
            <p className="font-semibold text-brand-text mt-1">
              {trainer.availableFromMonth && trainer.availableToMonth
                ? `${trainer.availableFromMonth} → ${trainer.availableToMonth}`
                : 'Not specified'}
            </p>
          </div>
        </div>
      </div>

      {/* Professional Profile Details */}
      <div className="rounded-card border border-brand-border bg-white p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <Avatar src={trainer.photoUrl} name={trainer.fullName} size="xl" />
          <div className="space-y-1 min-w-0">
            <h3 className="text-lg font-semibold text-brand-text">{trainer.fullName}</h3>
            <p className="text-sm text-brand-muted break-all">
              {trainer.email} {trainer.phone ? `• ${trainer.phone}` : ''}
            </p>
            <p className="text-xs text-brand-muted">
              {[trainer.city, trainer.state, trainer.country].filter(Boolean).join(', ') || 'Location not set'}{' '}
              • {trainer.experienceProvided ? `${trainer.totalExperienceYears} yrs experience` : 'Total experience not entered'}
            </p>
            {trainer.languages.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {trainer.languages.map((lang) => (
                  <Badge key={lang} variant="neutral">
                    {lang}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>
        {trainer.bio && (
          <div className="pt-3 border-t border-brand-border">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-brand-muted mb-1">
              Professional Bio
            </h4>
            <p className="text-sm text-brand-text whitespace-pre-line leading-relaxed">{trainer.bio}</p>
          </div>
        )}
      </div>

      {/* Skill-wise Demo Videos Review */}
      <div className="rounded-card border border-brand-border bg-white p-5 space-y-4">
        <h3 className="text-base font-semibold text-brand-text">
          Skills &amp; Demo Video Review ({trainer.skills.length})
        </h3>
        {trainer.skills.length === 0 ? (
          <p className="text-sm text-brand-muted">No skills added yet.</p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {trainer.skills.map((s) => (
              <div key={s.id} className="rounded-card border border-brand-border bg-brand-light/40 p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-semibold text-brand-text">{s.skillName}</h4>
                    <p className="text-xs text-brand-muted">
                      {s.categoryName} • {s.proficiencyLevel} • {s.yearsExperience} yrs
                    </p>
                  </div>
                </div>
                {s.description && <p className="text-xs text-brand-text">{s.description}</p>}

                {s.demoVideos.length === 0 ? (
                  <p className="text-xs text-[#B45309] font-medium">No demo video uploaded for this skill.</p>
                ) : (
                  s.demoVideos.map((demo) => (
                    <div key={demo.id} className="rounded-control border border-brand-border bg-white p-3 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-brand-text truncate">{demo.title}</p>
                        <StatusBadge status={demo.pendingReviewStatus ?? demo.reviewStatus} />
                      </div>
                      {demo.processingStatus && demo.processingStatus !== 'READY' && (
                        <p className="text-xs text-brand-muted">Video processing: {demo.processingStatus}</p>
                      )}
                      {(demo.videoUrl || (demo.mediaManaged && (
                        demo.processingStatus === 'READY' || demo.reviewStatus === 'APPROVED'
                      ))) && (
                        <VideoPlayer
                          src={demo.videoUrl} title={demo.title} demoId={demo.id}
                          managed={Boolean(demo.mediaManaged && (!demo.videoUrl || demo.activeVersionId || demo.processingStatus === 'READY'))}
                          scope="preview"
                          versionKey={demo.processingStatus === 'READY' ? demo.pendingVersionId ?? demo.activeVersionId : demo.activeVersionId}
                        />
                      )}
                      {demo.reviewNotes && (
                        <p className="text-xs text-brand-muted">Review notes: {demo.reviewNotes}</p>
                      )}
                      <div className="flex flex-col sm:flex-row gap-2">
                        <Button
                          size="sm"
                          className="flex-1"
                          disabled={Boolean(demoMutation.isPending || (demo.processingStatus && demo.processingStatus !== 'READY'))}
                          onClick={() =>
                            demoMutation.mutate({ demoId: demo.id, decision: 'APPROVED', versionId: demo.pendingVersionId ?? undefined })
                          }
                        >
                          Approve Demo
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1"
                          disabled={Boolean(demoMutation.isPending || (demo.processingStatus && demo.processingStatus !== 'READY'))}
                          onClick={() =>
                            setModalAction({
                              kind: 'DEMO',
                              targetId: demo.id,
                              versionId: demo.pendingVersionId ?? undefined,
                              decision: 'REJECTED',
                              title: `Reject Demo: ${demo.title}`,
                            })
                          }
                        >
                          Reject Demo
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Experience, Certifications & Documents */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-card border border-brand-border bg-white p-5 space-y-3">
          <h3 className="text-base font-semibold text-brand-text">
            Experience ({trainer.experiences.length})
          </h3>
          {trainer.experiences.length === 0 ? (
            <p className="text-sm text-brand-muted">No experience entries added.</p>
          ) : (
            <div className="space-y-3">
              {trainer.experiences.map((exp) => (
                <div key={exp.id} className="border-b border-brand-border pb-2.5 last:border-b-0 last:pb-0">
                  <p className="text-sm font-medium text-brand-text">{exp.roleTitle}</p>
                  <p className="text-xs text-brand-primary">{exp.organization}</p>
                  <p className="text-xs text-brand-muted">
                    {formatDate(exp.startDate)} – {exp.isCurrent ? 'Present' : formatDate(exp.endDate)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-card border border-brand-border bg-white p-5 space-y-3">
          <h3 className="text-base font-semibold text-brand-text">
            Certifications &amp; Documents ({trainer.certifications.length + trainer.documents.length})
          </h3>
          <div className="space-y-2.5">
            {trainer.certifications.map((c) => (
              <div key={c.id} className="flex items-center justify-between gap-2 text-sm border-b border-brand-border pb-2">
                <div className="min-w-0">
                  <p className="font-medium text-brand-text truncate">{c.title}</p>
                  <p className="text-xs text-brand-muted">{c.issuingBody}</p>
                </div>
                <ManagedDocumentActions fileId={c.fileId} legacyUrl={c.certificateFileUrl} label="View" />
              </div>
            ))}
            {trainer.documents.map((d) => (
              <div key={d.id} className="flex items-center justify-between gap-2 text-sm border-b border-brand-border pb-2 last:border-b-0">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="h-4 w-4 text-brand-primary shrink-0" />
                  <div className="min-w-0">
                    <p className="font-medium text-brand-text truncate">{d.fileName}</p>
                    <p className="text-xs text-brand-muted">{d.documentType}</p>
                  </div>
                </div>
                <ManagedDocumentActions fileId={d.fileId} legacyUrl={d.fileUrl} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Reason / Notes Modal */}
      <Modal
        open={Boolean(modalAction)}
        onClose={() => {
          setModalAction(null);
          setNotes('');
          setReviewFields([]);
        }}
        title={modalAction?.title || 'Admin Review Notes'}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => {
                setModalAction(null);
                setNotes('');
          setReviewFields([]);
              }}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              variant={verifying ? 'primary' : 'danger'}
              disabled={!verifying && (notes.trim().length < 5 || (requestingUpdates && reviewFields.length === 0))}
              loading={accountMutation.isPending || profileMutation.isPending || demoMutation.isPending}
              onClick={submitModal}
              className="w-full sm:w-auto"
            >
              {verifying ? 'Verify Profile' : requestingUpdates ? 'Send Update Request' : 'Submit Decision'}
            </Button>
          </>
        }
      >
        <div className="space-y-3 pt-1">
          {verifying && <p className="text-sm text-brand-muted">Verify the reviewed profile without publishing it. Demo review and marketplace publishing are separate.</p>}
          {requestingUpdates && (
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold">What should the trainer update?</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {TRAINER_REVIEW_AREAS.map((area) => (
                  <label key={area.key} className="flex gap-2 text-xs">
                    <input type="checkbox" checked={reviewFields.includes(area.key)} onChange={(event) => {
                      const checked = event.currentTarget.checked;
                      setReviewFields((previous) => checked ? [...previous, area.key] : previous.filter((k) => k !== area.key));
                    }} />
                    {area.label}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          {!verifying && <Textarea
            label="Reason / Remarks for Trainer"
            required
            placeholder="Provide clear, actionable feedback (minimum 5 characters)..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />}
        </div>
      </Modal>

      <Modal
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        title="Delete Trainer Permanently"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setDeleteConfirmOpen(false)}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={deleteTrainerMutation.isPending}
              onClick={() => deleteTrainerMutation.mutate()}
              className="w-full sm:w-auto"
            >
              Confirm Delete
            </Button>
          </>
        }
      >
        <p className="text-sm text-brand-text">
          Are you sure you want to permanently delete <strong>{trainer.fullName}</strong>? This
          removes their account, profile, skills, and demo videos and cannot be undone.
        </p>
      </Modal>

      <Modal
        open={cardPreviewOpen}
        onClose={() => setCardPreviewOpen(false)}
        title="Public Profile Card Preview"
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs text-brand-muted">
              How this trainer appears on the public Find Trainers page.
            </p>
            <StatusBadge status={trainer.isPublished ? 'PUBLISHED' : 'UNPUBLISHED'} />
          </div>
          <div className="rounded-card border border-brand-border bg-white p-4 space-y-3 shadow-sm">
            <div className="flex items-center gap-3">
              <Avatar src={trainer.photoUrl} name={trainer.fullName} size="lg" />
              <div className="min-w-0">
                <p className="font-semibold text-brand-text truncate">{trainer.fullName}</p>
                <p className="text-xs text-brand-primary truncate">
                  {trainer.headline || trainer.primaryExpertise || 'Verified Trainer'}
                </p>
                <p className="text-[11px] text-brand-muted">
                  {trainer.totalExperienceYears} yrs exp
                </p>
              </div>
            </div>
            {(() => {
              const match = trainer.interviewNotes?.match(/Selected for:\s*([^.]+)/i);
              const parsedSelected = match
                ? match[1].split(',').map((s) => s.trim()).filter(Boolean)
                : [];
              const displaySkills =
                selectedTrainings.length > 0
                  ? selectedTrainings
                  : parsedSelected.length > 0
                    ? parsedSelected
                    : trainer.skills.slice(0, 4).map((s) => s.skillName);

              return displaySkills.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {displaySkills.map((skillName) => (
                    <Badge key={skillName} variant="neutral">
                      {skillName}
                    </Badge>
                  ))}
                </div>
              ) : null;
            })()}
            <div className="text-xs text-brand-muted space-y-1">
              {trainer.preferredModes && trainer.preferredModes.length > 0 && (
                <p>{trainer.preferredModes.join(' • ')}</p>
              )}
              {trainer.city && <p>{trainer.city}</p>}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};
