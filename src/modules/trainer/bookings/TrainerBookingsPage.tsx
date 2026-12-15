import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, CheckCircle2, Clock, Eye, Info, MessageSquare, XCircle } from 'lucide-react';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Input,
  LoadingSkeleton,
  PageHeader,
  Pagination,
  StatusBadge,
  Tabs,
  Textarea,
} from '../../../shared/components';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { getTrainerFacingStatusConfig } from '../../../shared/constants/statusConfig';
import { getApiErrorMessage } from '../../../shared/services/apiClient';
import { formatCurrency } from '../../../shared/utils/formatters';
import { BookingCoordinatorChat } from '../../bookings/components/BookingCoordinatorChat';
import { BookingTimeline } from '../../bookings/components/BookingTimeline';
import { bookingsApi } from '../../bookings/services/bookingsApi';

export const TrainerBookingsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.showToast);

  const [tab, setTab] = useState('ALL');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [decisionMode, setDecisionMode] = useState<'ACCEPT' | 'REJECT' | 'SUGGEST_ALTERNATIVE_TIMING'>('ACCEPT');
  const [reason, setReason] = useState('');
  const [remarksForAdmin, setRemarksForAdmin] = useState('');
  const [altDate, setAltDate] = useState('');
  const [altStart, setAltStart] = useState('10:00');
  const [altEnd, setAltEnd] = useState('11:00');
  const [actionError, setActionError] = useState<string | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['trainer-assigned-bookings', { tab, page }],
    queryFn: () => bookingsApi.trainerListBookings({ tab, page, limit: 10 }),
  });

  const { data: detail, isLoading: loadingDetail } = useQuery({
    queryKey: ['trainer-booking-detail', selectedId],
    queryFn: () => bookingsApi.trainerGetBookingDetail(selectedId!),
    enabled: Boolean(selectedId),
  });

  const respondMutation = useMutation({
    mutationFn: () =>
      bookingsApi.trainerRespond(selectedId!, {
        decision: decisionMode,
        reason: reason.trim() || undefined,
        remarksForAdmin: remarksForAdmin.trim() || undefined,
        ...(decisionMode === 'SUGGEST_ALTERNATIVE_TIMING'
          ? { suggestedSlots: [{ date: altDate, startTime: altStart, endTime: altEnd }] }
          : {}),
      }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['trainer-assigned-bookings'] });
      queryClient.setQueryData(['trainer-booking-detail', updated.id], updated);
      setReason('');
      setRemarksForAdmin('');
      setActionError(null);
      showToast('Response sent to Admin successfully. Processing confirmation.', 'success');
    },
    onError: (err) => setActionError(getApiErrorMessage(err, 'Failed to record trainer response.')),
  });

  const isAwaitingTrainerResponse = (status: string) =>
    status === 'ASSIGNED_TO_TRAINER' ||
    status === 'ALTERNATIVE_TRAINER_ASSIGNED' ||
    status === 'PENDING_ADMIN_CONFIRMATION';

  const hasAlreadyResponded = (status: string) =>
    status === 'ACCEPTED_BY_TRAINER' ||
    status === 'REJECTED_BY_TRAINER';

  return (
    <div className="space-y-6">
      {!selectedId && (
        <>
          <PageHeader
        title="Assigned Booking Requests"
        description="Review assigned requests. For admin-coordinated bookings your confirmed meetings appear in My Sessions."
        breadcrumbs={[{ label: 'Trainer', to: '/trainer/dashboard' }, { label: 'Booking Requests' }]}
      />

      <Tabs
        value={tab}
        onChange={(v) => {
          setTab(v);
          setPage(1);
        }}
        items={[
          { value: 'ALL', label: 'All Assigned' },
          { value: 'AWAITING_RESPONSE', label: 'Awaiting Response' },
          { value: 'ACCEPTED', label: 'Response Sent (Accepted)' },
          { value: 'REJECTED', label: 'Declined' },
          { value: 'ALTERNATIVE_TIMING', label: 'Alternative Slot Suggested' },
        ]}
      />

      {isLoading ? (
        <LoadingSkeleton variant="card" rows={4} />
      ) : isError ? (
        <ErrorState message={getApiErrorMessage(error)} onRetry={() => refetch()} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          title="No booking requests assigned"
          description="Training requests coordinated by Admin for your schedule appear here."
        />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.items.map((bk) => {
              const statusCfg = getTrainerFacingStatusConfig(bk.status);
              const awaiting = !bk.coordinationMode && isAwaitingTrainerResponse(bk.status);
              return (
                <div
                  key={bk.id}
                  className="rounded-card border border-brand-border bg-white p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-brand-primary tabular-nums">{bk.bookingNumber}</span>
                      <StatusBadge
                        status={bk.status}
                        label={bk.coordinationMode && !bk.confirmedDate && !['CANCELLED', 'COMPLETED'].includes(bk.status) ? 'Awaiting scheduling' : statusCfg.label}
                        variant={statusCfg.variant}
                      />
                    </div>
                    <h3 className="text-base font-semibold text-brand-text">
                      {bk.offeringTitle || bk.skillName}
                    </h3>
                    <p className="text-xs text-brand-muted">
                      {bk.trainingMode} • {bk.trainingType.replace(/_/g, ' ')} • {bk.learnersCount} learner
                      {bk.learnersCount > 1 ? 's' : ''}
                    </p>
                    <p className="text-xs font-medium text-brand-text tabular-nums">
                      Trainer Payout (Admin):{' '}
                      {bk.trainerPayoutFee !== null
                        ? formatCurrency(bk.trainerPayoutFee, bk.trainerPayoutCurrency || 'INR')
                        : 'Pending Admin Allocation'}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-brand-muted">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-brand-primary" />
                        {bk.confirmedDate || bk.preferredDate || 'Awaiting scheduling'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-brand-primary" />
                        {(bk.confirmedStartTime || bk.preferredStartTime) && (bk.confirmedEndTime || bk.preferredEndTime)
                          ? `${bk.confirmedStartTime || bk.preferredStartTime}–${bk.confirmedEndTime || bk.preferredEndTime} (${bk.timeZone})`
                          : 'No time assigned'}
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-brand-border flex items-center justify-between gap-2">
                    <Button
                      size="sm"
                      variant={awaiting ? 'primary' : 'outline'}
                      icon={<Eye className="h-3.5 w-3.5" />}
                      onClick={() => {
                        setSelectedId(bk.id);
                        setActionError(null);
                      }}
                    >
                      {awaiting ? 'Inspect & Respond' : bk.coordinationMode ? 'View Booking' : 'View Response Status'}
                    </Button>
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
        </>
      )}

      {/* Full-Page Assigned Request View */}
      {selectedId && (
        <>
          <PageHeader
            title={detail ? `Request ${detail.bookingNumber}` : 'Assigned Request'}
            description={detail ? `${detail.offeringTitle || detail.skillName} • ${detail.trainingMode}` : 'Review assignment, respond, and message Admin Operations.'}
            breadcrumbs={[
              { label: 'Trainer', to: '/trainer/dashboard' },
              { label: 'Booking Requests', to: '/trainer/bookings' },
              { label: detail ? detail.bookingNumber : 'Details' },
            ]}
            actions={
              <Button size="sm" variant="outline" onClick={() => setSelectedId(null)}>
                ← Back to Booking Requests
              </Button>
            }
          />
          <div className="rounded-card border border-brand-border bg-white p-6 space-y-5">
        {loadingDetail ? (
          <p className="text-sm text-brand-muted">Loading request details...</p>
        ) : !detail ? (
          <p className="text-sm text-red-700">Unable to load request details. Please try again.</p>
        ) : (
          <div className="space-y-5">
            <div className="rounded-[8px] border border-brand-border bg-brand-light px-3.5 py-2.5 text-xs text-brand-text flex items-start gap-2">
              <Info className="h-4 w-4 text-brand-primary shrink-0 mt-0.5" />
              <span>
                Your availability response is processed centrally by Admin Operations before final
                confirmation is dispatched.
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(() => {
                const cfg = getTrainerFacingStatusConfig(detail.status);
                return (
                  <StatusBadge
                    status={detail.status}
                    label={detail.coordinationMode && !detail.confirmedDate && !['CANCELLED', 'COMPLETED'].includes(detail.status) ? 'Awaiting scheduling' : cfg.label}
                    variant={cfg.variant}
                  />
                );
              })()}
              <Badge variant="neutral">{detail.trainingMode}</Badge>
              <Badge variant="neutral">{detail.trainingType.replace(/_/g, ' ')}</Badge>
            </div>

            <div className="rounded-[8px] border border-brand-border p-4 space-y-2 text-xs">
              <p>
                <span className="text-brand-muted">Skill / Course:</span>{' '}
                <strong>{detail.offeringTitle || detail.skillName}</strong>
              </p>
              <p>
                <span className="text-brand-muted">Schedule:</span>{' '}
                {detail.confirmedDate && detail.confirmedStartTime && detail.confirmedEndTime
                  ? `${detail.confirmedDate} • ${detail.confirmedStartTime}–${detail.confirmedEndTime} (${detail.timeZone})`
                  : detail.preferredDate && detail.preferredStartTime && detail.preferredEndTime
                    ? `Requested ${detail.preferredDate} • ${detail.preferredStartTime}–${detail.preferredEndTime} (${detail.timeZone})`
                    : 'Awaiting scheduling'}
              </p>
              <p>
                <span className="text-brand-muted">Learners Count:</span> {detail.learnersCount}
              </p>
              <p>
                <span className="text-brand-muted">Your Quoted Rate:</span>{' '}
                <strong>
                  {detail.offeringPrice !== null
                    ? formatCurrency(detail.offeringPrice, detail.offeringCurrency || 'INR')
                    : 'Custom / Not Listed'}
                </strong>
              </p>
              <p>
                <span className="text-brand-muted">Given by Admin (Your Payout):</span>{' '}
                <strong className="text-[#15803D]">
                  {detail.trainerPayoutFee !== null
                    ? formatCurrency(detail.trainerPayoutFee, detail.trainerPayoutCurrency || 'INR')
                    : 'Pending Admin Allocation'}
                </strong>
              </p>
              {detail.learningGoals && (
                <div className="pt-2 border-t border-brand-border">
                  <p className="font-semibold text-brand-text mb-0.5">Training Requirements</p>
                  <p className="text-brand-muted whitespace-pre-line">{detail.learningGoals}</p>
                </div>
              )}
            </div>

            {actionError && (
              <div className="rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                {actionError}
              </div>
            )}

            {/* Clear "Response Sent" Panel when trainer has already responded */}
            {hasAlreadyResponded(detail.status) && (
              <div className="rounded-[8px] border border-[#BBF7D0] bg-[#F0FDF4] p-4 space-y-2 text-xs text-[#14532D]">
                <div className="flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="h-4 w-4 text-[#15803D] shrink-0" />
                  <span>Response Sent to Admin — Currently Processing Confirmation</span>
                </div>
                {detail.responses[0] && (
                  <div className="space-y-1 pl-6 text-[#166534]">
                    <p>
                      <strong>Submitted Decision:</strong>{' '}
                      {detail.responses[0].decision.replace(/_/g, ' ')} •{' '}
                      {new Date(detail.responses[0].createdAt).toLocaleString()}
                    </p>
                    {detail.responses[0].reason && (
                      <p>
                        <strong>Reason:</strong> {detail.responses[0].reason}
                      </p>
                    )}
                    {detail.responses[0].remarksForAdmin && (
                      <p>
                        <strong>Your Notes to Admin:</strong> {detail.responses[0].remarksForAdmin}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Interactive Response Form ONLY while awaiting response */}
            {isAwaitingTrainerResponse(detail.status) && (
              <div className="rounded-[8px] border border-brand-border p-4 space-y-3">
                <h4 className="text-sm font-semibold text-brand-text">Submit Response to Admin</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <Button
                    size="sm"
                    variant={decisionMode === 'ACCEPT' ? 'primary' : 'outline'}
                    icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                    onClick={() => setDecisionMode('ACCEPT')}
                  >
                    Accept
                  </Button>
                  <Button
                    size="sm"
                    variant={decisionMode === 'REJECT' ? 'danger' : 'outline'}
                    icon={<XCircle className="h-3.5 w-3.5" />}
                    onClick={() => setDecisionMode('REJECT')}
                  >
                    Reject
                  </Button>
                  <Button
                    size="sm"
                    variant={decisionMode === 'SUGGEST_ALTERNATIVE_TIMING' ? 'primary' : 'outline'}
                    icon={<MessageSquare className="h-3.5 w-3.5" />}
                    onClick={() => setDecisionMode('SUGGEST_ALTERNATIVE_TIMING')}
                  >
                    Suggest Slot
                  </Button>
                </div>

                {decisionMode === 'REJECT' && (
                  <Textarea
                    label="Rejection Reason (Required) *"
                    rows={2}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Explain unavailability so Admin can reassign promptly..."
                  />
                )}

                {decisionMode === 'SUGGEST_ALTERNATIVE_TIMING' && (
                  <div className="space-y-3">
                    <Input
                      label="Alternative Date *"
                      type="date"
                      min={new Date().toISOString().split('T')[0]}
                      value={altDate}
                      onChange={(e) => setAltDate(e.target.value)}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        label="Start *"
                        type="time"
                        value={altStart}
                        onChange={(e) => setAltStart(e.target.value)}
                      />
                      <Input
                        label="End *"
                        type="time"
                        value={altEnd}
                        onChange={(e) => setAltEnd(e.target.value)}
                      />
                    </div>
                  </div>
                )}

                <Textarea
                  label="Remarks for Admin (Optional)"
                  rows={2}
                  value={remarksForAdmin}
                  onChange={(e) => setRemarksForAdmin(e.target.value)}
                  placeholder="Any schedule prerequisites or notes for Admin..."
                />

                <Button
                  fullWidth
                  loading={respondMutation.isPending}
                  onClick={() => respondMutation.mutate()}
                  disabled={
                    respondMutation.isPending ||
                    (decisionMode === 'REJECT' && reason.trim().length < 3) ||
                    (decisionMode === 'SUGGEST_ALTERNATIVE_TIMING' && !altDate)
                  }
                >
                  Send Response to Admin
                </Button>
              </div>
            )}

            <BookingCoordinatorChat bookingId={detail.id} role="TRAINER" />

            <div className="space-y-3 pt-2 border-t border-brand-border">
              <h4 className="text-sm font-semibold text-brand-text">Request Processing History</h4>
              <BookingTimeline history={detail.statusHistory} audience="TRAINER" />
            </div>
          </div>
        )}
          </div>
        </>
      )}
    </div>
  );
};
