import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, CheckCircle2, Clock, Eye, RefreshCw, XCircle } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Badge,
  Button,
  Drawer,
  EmptyState,
  ErrorState,
  Input,
  LoadingSkeleton,
  Modal,
  PageHeader,
  Pagination,
  StatusBadge,
  Tabs,
  Textarea,
} from '../../../shared/components';
import { getApplicantFacingStatusConfig } from '../../../shared/constants/statusConfig';
import { getApiErrorMessage } from '../../../shared/services/apiClient';
import { formatCurrency } from '../../../shared/utils/formatters';
import { BookingCoordinatorChat } from '../../bookings/components/BookingCoordinatorChat';
import { BookingTimeline } from '../../bookings/components/BookingTimeline';
import { bookingsApi } from '../../bookings/services/bookingsApi';

export const ApplicantBookingsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const newlyCreatedRef = searchParams.get('created');

  const [statusTab, setStatusTab] = useState('ALL');
  const [page, setPage] = useState(1);
  const selectedId = searchParams.get('bookingId');
  const setSelectedId = (id: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (id) next.set('bookingId', id);
    else next.delete('bookingId');
    setActionError(null);
    setSearchParams(next, { replace: true });
  };

  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  const [rescheduleTargetId, setRescheduleTargetId] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleStart, setRescheduleStart] = useState('');
  const [rescheduleEnd, setRescheduleEnd] = useState('');
  const [rescheduleReason, setRescheduleReason] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['applicant-bookings', { statusTab, page }],
    queryFn: () =>
      bookingsApi.listMyBookings({
        status: statusTab === 'ALL' ? undefined : statusTab,
        page,
        limit: 10,
      }),
  });

  const { data: detail, isLoading: loadingDetail, isError: detailError, error: bookingError, refetch: refetchDetail } = useQuery({
    queryKey: ['applicant-booking-detail', selectedId],
    queryFn: () => bookingsApi.getMyBookingDetail(selectedId!),
    enabled: Boolean(selectedId),
    refetchInterval: (query) => {
      const booking = query.state.data;
      return booking?.coordinationMode && !['CONFIRMED', 'CANCELLED', 'COMPLETED'].includes(booking.status) ? 8000 : false;
    },
  });

  const refreshAll = () => {
    queryClient.invalidateQueries({ queryKey: ['applicant-bookings'] });
    if (selectedId) {
      queryClient.invalidateQueries({ queryKey: ['applicant-booking-detail', selectedId] });
    }
  };

  const cancelMutation = useMutation({
    mutationFn: () => bookingsApi.cancelMyBooking(cancelTargetId!, cancelReason.trim()),
    onSuccess: () => {
      setCancelTargetId(null);
      setCancelReason('');
      setActionError(null);
      refreshAll();
    },
    onError: (err) => setActionError(getApiErrorMessage(err)),
  });

  const replacementMutation = useMutation({
    mutationFn: ({ id, approved }: { id: string; approved: boolean }) =>
      bookingsApi.replacementDecision(id, approved),
    onSuccess: () => {
      setActionError(null);
      refreshAll();
    },
    onError: (err) => setActionError(getApiErrorMessage(err)),
  });

  const scheduleDecisionMutation = useMutation({
    mutationFn: ({ id, proposalId, accepted }: { id: string; proposalId: string; accepted: boolean }) =>
      bookingsApi.decideScheduleProposal(id, { proposalId, accepted }),
    onSuccess: (updated) => {
      queryClient.setQueryData(['applicant-booking-detail', updated.id], updated);
      setActionError(null);
      refreshAll();
    },
    onError: (err) => {
      setActionError(getApiErrorMessage(err));
      refreshAll();
    },
  });

  const rescheduleMutation = useMutation({
    mutationFn: () =>
      bookingsApi.requestReschedule(rescheduleTargetId!, {
        preferredDate: rescheduleDate,
        preferredStartTime: rescheduleStart,
        preferredEndTime: rescheduleEnd,
        reason: rescheduleReason.trim(),
      }),
    onSuccess: () => {
      setRescheduleTargetId(null);
      setRescheduleReason('');
      setActionError(null);
      refreshAll();
    },
    onError: (err) => setActionError(getApiErrorMessage(err)),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Booking Requests"
        description="Track centralized booking requests, Admin review progress, trainer assignment, and confirmed schedules."
        breadcrumbs={[{ label: 'Applicant', to: '/applicant/dashboard' }, { label: 'My Bookings' }]}
        actions={
          <Link to="/applicant/find-trainers">
            <Button size="sm">New Booking Request</Button>
          </Link>
        }
      />

      {newlyCreatedRef && (
        <div className="rounded-[8px] border border-green-200 bg-green-50 px-4 py-3 text-xs text-green-900 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-green-700 shrink-0" />
          <span>
            Booking request <strong>{newlyCreatedRef}</strong> has been submitted for Admin review.
          </span>
        </div>
      )}

      <Tabs
        value={statusTab}
        onChange={(v) => {
          setStatusTab(v);
          setPage(1);
        }}
        items={[
          { value: 'ALL', label: 'All Bookings' },
          { value: 'IN_PROGRESS', label: 'In Progress' },
          { value: 'CONFIRMED', label: 'Confirmed' },
          { value: 'RESCHEDULE_REQUESTED', label: 'Reschedule Requested' },
          { value: 'CANCELLED', label: 'Cancelled' },
          { value: 'COMPLETED', label: 'Completed' },
        ]}
      />

      {isLoading ? (
        <LoadingSkeleton variant="card" rows={4} />
      ) : isError ? (
        <ErrorState message={getApiErrorMessage(error)} onRetry={() => refetch()} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          title="No booking requests in this status"
          description="Browse verified trainers inside the portal to submit a new booking request."
          action={
            <Link to="/applicant/find-trainers">
              <Button size="sm">Find Trainers</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.items.map((bk) => {
              const displayStatus = getApplicantFacingStatusConfig(
                bk.status,
                bk.requiresReplacementApproval,
              );
              const visibleTrainerName =
                bk.status === 'CONFIRMED' ||
                bk.status === 'COMPLETED' ||
                (bk.requiresReplacementApproval && bk.assignedTrainerName)
                  ? bk.assignedTrainerName || bk.requestedTrainerName
                  : bk.requestedTrainerName;

              return (
                <div
                  key={bk.id}
                  className="rounded-card border border-brand-border bg-white p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold tracking-wide text-brand-primary tabular-nums">
                        {bk.bookingNumber}
                      </span>
                      <StatusBadge
                        status={bk.status}
                        label={bk.coordinationMode && !bk.confirmedDate && !['CANCELLED', 'COMPLETED'].includes(bk.status)
                          ? 'Awaiting scheduling' : displayStatus.label}
                        variant={displayStatus.variant}
                      />
                    </div>
                    <h3 className="text-base font-semibold text-brand-text">
                      {bk.offeringTitle || bk.skillName}
                    </h3>
                    <p className="text-xs text-brand-muted">
                      Trainer: <strong className="text-brand-text">{visibleTrainerName}</strong> •{' '}
                      {bk.trainingMode} • {bk.learnersCount} learner{bk.learnersCount > 1 ? 's' : ''}
                    </p>
                    <p className="text-xs font-medium text-brand-text tabular-nums">
                      Session Fee:{' '}
                      {bk.adminQuotedFee !== null
                        ? formatCurrency(bk.adminQuotedFee, bk.adminQuotedCurrency || 'INR', 2)
                        : 'Pending Admin Quote'}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-brand-muted pt-1">
                      {bk.confirmedDate || bk.preferredDate ? (
                        <>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Calendar className="h-3.5 w-3.5 text-brand-primary" />
                            {bk.confirmedDate || bk.preferredDate}
                          </span>
                          {(bk.confirmedStartTime || bk.preferredStartTime) && (bk.confirmedEndTime || bk.preferredEndTime) && (
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Clock className="h-3.5 w-3.5 text-brand-primary" />
                              {bk.confirmedStartTime || bk.preferredStartTime}–
                              {bk.confirmedEndTime || bk.preferredEndTime} ({bk.timeZone})
                            </span>
                          )}
                        </>
                      ) : <span>No time scheduled yet</span>}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-brand-border flex items-center justify-between gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      icon={<Eye className="h-3.5 w-3.5" />}
                      onClick={() => setSelectedId(bk.id)}
                    >
                      Track &amp; Timeline
                    </Button>
                    {bk.status !== 'CANCELLED' && bk.status !== 'COMPLETED' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setCancelTargetId(bk.id);
                          setCancelReason('');
                        }}
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <Pagination
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            totalItems={data.meta.total}
            onPageChange={setPage}
          />
        </div>
      )}

      {/* Detail & Vertical Timeline Drawer */}
      <Drawer
        open={Boolean(selectedId)}
        onClose={() => setSelectedId(null)}
        title={detail ? `Booking ${detail.bookingNumber}` : 'Booking Details'}
        subtitle={detail ? `${detail.offeringTitle || detail.skillName}` : undefined}
      >
        {detailError && !detail ? (
          <ErrorState message={getApiErrorMessage(bookingError)} onRetry={() => refetchDetail()} />
        ) : loadingDetail || !detail ? (
          <p className="text-sm text-brand-muted">Loading booking timeline...</p>
        ) : (
          <div className="space-y-6">
            {actionError && (
              <div className="rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                {actionError}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {(() => {
                const cfg = getApplicantFacingStatusConfig(
                  detail.status,
                  detail.requiresReplacementApproval,
                );
                return (
                  <StatusBadge
                    status={detail.status}
                    label={detail.coordinationMode && !detail.confirmedDate && !['CANCELLED', 'COMPLETED'].includes(detail.status)
                      ? 'Awaiting scheduling' : cfg.label}
                    variant={cfg.variant}
                  />
                );
              })()}
              <Badge variant="neutral">{detail.trainingMode}</Badge>
              <Badge variant="neutral">{detail.trainingType.replace(/_/g, ' ')}</Badge>
            </div>

            {!detail.coordinationMode && detail.status === 'ALTERNATIVE_TRAINER_ASSIGNED' && detail.requiresReplacementApproval && (
              <div className="rounded-[8px] border border-amber-200 bg-amber-50 p-4 space-y-3">
                <p className="text-xs font-semibold text-amber-900">
                  Admin proposed replacement trainer: {detail.assignedTrainerName}
                </p>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    loading={replacementMutation.isPending}
                    onClick={() => replacementMutation.mutate({ id: detail.id, approved: true })}
                  >
                    Accept Replacement
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    loading={replacementMutation.isPending}
                    onClick={() => replacementMutation.mutate({ id: detail.id, approved: false })}
                  >
                    Decline
                  </Button>
                </div>
              </div>
            )}

            {detail.coordinationMode && !detail.confirmation && !['CANCELLED', 'COMPLETED'].includes(detail.status) && (
              <section aria-label="Schedule proposal" className="rounded-[8px] border border-amber-200 bg-amber-50 p-4 space-y-2 text-xs text-amber-900">
                {detail.scheduleProposal ? (
                  <>
                    <p className="font-semibold">
                      {detail.scheduleProposal.status === 'STALE' || detail.scheduleProposal.applicantFee === undefined || !detail.scheduleProposal.applicantCurrency
                        ? 'Waiting for an updated time and fee proposal'
                        : detail.scheduleProposal.status === 'ACCEPTED' ? 'Time and fee accepted, waiting for confirmation'
                        : detail.scheduleProposal.status === 'DECLINED' ? 'Another time requested' : 'Review the proposed time and fee'}
                    </p>
                    <p>Trainer: <strong>{detail.assignedTrainerName || detail.requestedTrainerName}</strong></p>
                    <p>{detail.scheduleProposal.date} • {detail.scheduleProposal.startTime}–{detail.scheduleProposal.endTime} ({detail.scheduleProposal.timeZone})</p>
                    {detail.scheduleProposal.status !== 'STALE' && detail.scheduleProposal.applicantFee !== undefined && detail.scheduleProposal.applicantCurrency && (
                      <p><strong>Total session fee: {formatCurrency(detail.scheduleProposal.applicantFee, detail.scheduleProposal.applicantCurrency, 2)}</strong>
                        {detail.learnersCount > 1 ? ` for all ${detail.learnersCount} learners` : ''}
                      </p>
                    )}
                    {detail.scheduleProposal.status === 'PENDING' && detail.scheduleProposal.applicantFee !== undefined &&
                      detail.scheduleProposal.applicantCurrency && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        <Button size="sm" loading={scheduleDecisionMutation.isPending}
                          onClick={() => scheduleDecisionMutation.mutate({ id: detail.id, proposalId: detail.scheduleProposal!.id, accepted: true })}>
                          Accept time and fee
                        </Button>
                        <Button size="sm" variant="outline" disabled={scheduleDecisionMutation.isPending}
                          onClick={() => scheduleDecisionMutation.mutate({ id: detail.id, proposalId: detail.scheduleProposal!.id, accepted: false })}>
                          Ask for another time
                        </Button>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <p className="font-semibold">Admin will propose a time and fee</p>
                    <p>You do not have a confirmed session yet. Check back here or use Coordinator Chat.</p>
                  </>
                )}
              </section>
            )}

            {detail.confirmation && (
              <div className="rounded-[8px] border border-green-200 bg-green-50 p-4 space-y-1.5 text-xs text-green-900">
                <p className="font-semibold">Confirmed Training Schedule</p>
                <p>
                  Date: {detail.confirmation.confirmedDate} • {detail.confirmation.confirmedStartTime}–
                  {detail.confirmation.confirmedEndTime} ({detail.confirmation.timeZone})
                </p>
                {detail.confirmation.meetingLinkOrVenue && (
                  <p>
                    Location / Meeting Link: <strong>{detail.confirmation.meetingLinkOrVenue}</strong>
                  </p>
                )}
              </div>
            )}

            <div className="rounded-[8px] border border-brand-border p-4 space-y-2 text-xs">
              <p>
                <span className="text-brand-muted">Trainer:</span>{' '}
                <strong>
                  {detail.status === 'CONFIRMED' ||
                  detail.status === 'COMPLETED' ||
                  (detail.requiresReplacementApproval && detail.assignedTrainerName)
                    ? detail.assignedTrainerName || detail.requestedTrainerName
                    : detail.requestedTrainerName}
                </strong>
              </p>
              {detail.preferredDate && detail.preferredStartTime && detail.preferredEndTime && (
                <p>
                  <span className="text-brand-muted">Preferred Window:</span> {detail.preferredDate} •{' '}
                  {detail.preferredStartTime}–{detail.preferredEndTime} ({detail.timeZone})
                </p>
              )}
              <p>
                <span className="text-brand-muted">Session Fee (Admin Managed):</span>{' '}
                <strong>
                  {detail.confirmation
                    ? formatCurrency(detail.confirmation.finalFee, detail.confirmation.currency, 2)
                    : detail.adminQuotedFee !== null
                      ? formatCurrency(detail.adminQuotedFee, detail.adminQuotedCurrency || 'INR', 2)
                      : 'Pending Admin Quote'}
                </strong>
              </p>
              {detail.learningGoals && (
                <p className="pt-1 text-brand-text">{detail.learningGoals}</p>
              )}
            </div>

            <BookingCoordinatorChat bookingId={detail.id} role="APPLICANT" />

            {detail.status !== 'CANCELLED' && detail.status !== 'COMPLETED' && (
              <div className="flex flex-wrap gap-2">
                {(!detail.coordinationMode || detail.status === 'CONFIRMED') && (
                  <Button
                    size="sm"
                    variant="outline"
                    icon={<RefreshCw className="h-3.5 w-3.5" />}
                    onClick={() => {
                      setRescheduleTargetId(detail.id);
                      setRescheduleDate('');
                      setRescheduleStart('');
                      setRescheduleEnd('');
                      setRescheduleReason('');
                    }}
                  >
                    Request Reschedule
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  icon={<XCircle className="h-3.5 w-3.5" />}
                  onClick={() => setCancelTargetId(detail.id)}
                >
                  Cancel Request
                </Button>
              </div>
            )}

            <div className="space-y-3 pt-2 border-t border-brand-border">
              <h4 className="text-sm font-semibold text-brand-text">Progress History</h4>
              <BookingTimeline history={detail.statusHistory} audience="APPLICANT" />
            </div>
          </div>
        )}
      </Drawer>

      {/* Cancel Modal */}
      <Modal
        open={Boolean(cancelTargetId)}
        onClose={() => setCancelTargetId(null)}
        title="Cancel Booking Request"
        subtitle="If already confirmed, reserved batch or slot seats will be restored automatically."
        footer={
          <>
            <Button variant="outline" onClick={() => setCancelTargetId(null)}>
              Keep Booking
            </Button>
            <Button
              variant="danger"
              loading={cancelMutation.isPending}
              disabled={cancelReason.trim().length < 3}
              onClick={() => cancelMutation.mutate()}
            >
              Confirm Cancel
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Textarea
            label="Cancellation Reason *"
            rows={3}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Let our Admin team know why you are cancelling..."
          />
        </div>
      </Modal>

      {/* Reschedule Modal */}
      <Modal
        open={Boolean(rescheduleTargetId)}
        onClose={() => setRescheduleTargetId(null)}
        title="Request Schedule Change"
        subtitle="Admin will check trainer availability before approving the new window."
        footer={
          <>
            <Button variant="outline" onClick={() => setRescheduleTargetId(null)}>Close</Button>
            <Button
              loading={rescheduleMutation.isPending}
              disabled={!rescheduleDate || !rescheduleStart || !rescheduleEnd || rescheduleStart >= rescheduleEnd || rescheduleReason.trim().length < 3}
              onClick={() => rescheduleMutation.mutate()}
            >
              Submit Reschedule
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {detail?.id === rescheduleTargetId && detail?.confirmedDate && (
            <p className="text-sm text-brand-muted">
              <strong>Current confirmed time:</strong>{' '}
              {detail.confirmedDate} · {detail.confirmedStartTime}–{detail.confirmedEndTime} ({detail.timeZone}).
              This stays booked until Admin approves a change.
            </p>
          )}
          <Input
            label="New Preferred Date *"
            type="date"
            min={new Date().toISOString().split('T')[0]}
            value={rescheduleDate}
            onChange={(e) => setRescheduleDate(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Start Time *"
              type="time"
              value={rescheduleStart}
              onChange={(e) => setRescheduleStart(e.target.value)}
            />
            <Input
              label="End Time *"
              type="time"
              value={rescheduleEnd}
              onChange={(e) => setRescheduleEnd(e.target.value)}
            />
          </div>
          {rescheduleStart && rescheduleEnd && rescheduleStart >= rescheduleEnd && (
            <p className="text-xs text-red-700" role="alert">End time must be after start time.</p>
          )}
          <Textarea
            label="Reason *"
            rows={2}
            value={rescheduleReason}
            onChange={(e) => setRescheduleReason(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  );
};
