import { useAuthStore } from '../../../shared/stores/authStore';
import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, Plus } from 'lucide-react';
import {
  Badge,
  Button,
  DataTable,
  DataTableColumn,
  Input,
  Modal,
  PageHeader,
  SearchBar,
  StatusBadge,
  Textarea,
} from '../../../shared/components';
import { useDebounce } from '../../../shared/hooks/useDebounce';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { apiClient, getApiErrorMessage } from '../../../shared/services/apiClient';
import { ApiSuccessResponse } from '../../../shared/types/api.types';
import { BookingTimeline } from '../../bookings/components/BookingTimeline';
import { AdminBookingQueueKey, bookingsApi, BookingSummaryDto } from '../../bookings/services/bookingsApi';
import { AdminBookingRelayPanel } from './AdminBookingRelayPanel';
import { AdminBookingSchedulePanel } from './AdminBookingSchedulePanel';

const ADMIN_QUEUES: Array<{ key: AdminBookingQueueKey; label: string }> = [
  { key: 'ALL', label: 'All Bookings' },
  { key: 'NEW_REQUESTS', label: 'New Requests' },
  { key: 'UNDER_ADMIN_REVIEW', label: 'Under Admin Review' },
  { key: 'ASSIGNED_TO_TRAINERS', label: 'Assigned to Trainers' },
  { key: 'AWAITING_TRAINER_RESPONSE', label: 'Awaiting Response' },
  { key: 'TRAINER_ACCEPTED', label: 'Trainer Accepted' },
  { key: 'TRAINER_REJECTED', label: 'Trainer Rejected' },
  { key: 'ALTERNATIVE_TRAINER_ASSIGNMENT', label: 'Alternative Trainer' },
  { key: 'PENDING_ADMIN_CONFIRMATION', label: 'Pending Confirmation' },
  { key: 'CONFIRMED', label: 'Confirmed' },
  { key: 'RESCHEDULE_REQUESTS', label: 'Reschedule Requests' },
  { key: 'CANCELLED', label: 'Cancelled' },
  { key: 'COMPLETED', label: 'Completed' },
];

type DraftRow = {
  id: string; name: string; email: string; phone?: string | null; skillName?: string | null;
  preferredMode?: string | null; preferredDate?: string | null; message?: string | null;
  trainingType?: string | null; learnersCount?: number | null; trainerName?: string | null;
  status: string; convertedBooking?: { id: string; bookingNumber: string } | null;
  bookingDraft?: {
    name: string; email: string; phone?: string; skillName: string; preferredMode: 'ONLINE' | 'OFFLINE';
    preferredDate?: string; trainerProfileId?: string; applicantType: 'INDIVIDUAL' | 'CORPORATE';
    organizationName?: string; seatCount: number; message?: string;
  } | null;
};

export const AdminBookingsPage: React.FC = () => {
  const queryClient = useQueryClient();

  const [queue, setQueue] = useState<AdminBookingQueueKey>('ALL');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [page, setPage] = useState(1);
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedId = searchParams.get('bookingId');
  const initializedDetail = useRef<string | null>(null);
  const setSelectedId = (id: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (id) next.set('bookingId', id);
    else next.delete('bookingId');
    setSearchParams(next, { replace: true });
  };

  const [assignTrainerId, setAssignTrainerId] = useState('');
  const [requiresApproval, setRequiresApproval] = useState(false);
  const [adminNotes, setAdminNotes] = useState('');
  const [confirmedDate, setConfirmedDate] = useState('');
  const [confirmedStart, setConfirmedStart] = useState('');
  const [confirmedEnd, setConfirmedEnd] = useState('');
  const [meetingLinkOrVenue, setMeetingLinkOrVenue] = useState('');
  const [adminFee, setAdminFee] = useState('');
  const [adminCurrency, setAdminCurrency] = useState('INR');
  const [payoutFee, setPayoutFee] = useState('');
  const [payoutCurrency, setPayoutCurrency] = useState('INR');
  const [cancelReason, setCancelReason] = useState('');

  const canViewInquiries = useAuthStore(state => Boolean(state.user?.permissions.includes('admin.inquiries.view')));
  const canCreateDraft = useAuthStore(state => Boolean(state.user?.permissions.includes('admin.bookings.assign')));
  const canRecordGuestApproval = useAuthStore(state => Boolean(state.user?.permissions.includes('admin.bookings.confirm')));
  const [createOpen, setCreateOpen] = useState(false);
  const [manualDraftId, setManualDraftId] = useState(() => crypto.randomUUID());
  const [guestMethod, setGuestMethod] = useState<'PHONE' | 'EMAIL'>('PHONE');
  const [guestEvidence, setGuestEvidence] = useState('');
  const [guestRecording, setGuestRecording] = useState(false);
  const inquiryRef = searchParams.get('inquiryId');
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newSkill, setNewSkill] = useState('');
  const [newMode, setNewMode] = useState<'ONLINE' | 'OFFLINE'>('ONLINE');
  const [newPreferredDate, setNewPreferredDate] = useState('');
  const [newAssignMode, setNewAssignMode] = useState<'NORMAL' | 'DIRECT'>('NORMAL');
  const [newTrainerId, setNewTrainerId] = useState('');
  const [newApplicantType, setNewApplicantType] = useState<'INDIVIDUAL' | 'CORPORATE'>('INDIVIDUAL');
  const [newOrganizationName, setNewOrganizationName] = useState('');
  const [newMemberCount, setNewMemberCount] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [selectedInquiryId, setSelectedInquiryId] = useState('');

  const inquiriesQuery = useQuery({
    queryKey: ['admin', 'inquiries-for-booking'],
    enabled: createOpen && canViewInquiries,
    queryFn: async () => {
      const res = await apiClient.get<
        ApiSuccessResponse<
          | Array<{
              id: string;
              fullName: string;
              email: string;
              phone: string;
              subject: string | null;
              message: string | null;
              skillName: string | null;
              trainingMode: string | null;
              preferredDate: string | null;
            }>
          | { items: Array<any> }
        >
      >('/admin/inquiries', { params: { limit: 50 } });
      const payload = res.data.data;
      return Array.isArray(payload) ? payload : (payload?.items ?? []);
    },
  });

  const approvedTrainersQuery = useQuery({
    queryKey: ['admin', 'published-trainers-for-booking'],
    enabled: createOpen,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<Array<{ id: string; fullName: string; primaryExpertise: string | null }>>>(
        '/admin/trainers',
        { params: { accountStatus: 'APPROVED', isPublished: true, limit: 100 } },
      );
      return Array.isArray(res.data.data) ? res.data.data : [];
    },
  });

  const drafts = useQuery({
    queryKey: ['admin-booking-drafts'], enabled: canCreateDraft,
    queryFn: async () => (await apiClient.get<ApiSuccessResponse<DraftRow[]>>('/admin/booking-drafts')).data.data,
  });
  const openedInquiry = useQuery({
    queryKey: ['admin-booking-draft', inquiryRef], enabled: Boolean(inquiryRef && canCreateDraft && canViewInquiries),
    queryFn: async () => (await apiClient.get<ApiSuccessResponse<DraftRow>>(`/admin/booking-drafts/${inquiryRef}`)).data.data,
  });
  const loadDraft = (row?: DraftRow) => {
    setManualDraftId(crypto.randomUUID());
    setSelectedInquiryId(row?.id || '');
    const saved = row?.bookingDraft;
    setNewName(saved?.name || row?.name || '');
    setNewEmail(saved?.email || row?.email || '');
    setNewPhone(saved?.phone || row?.phone || '');
    setNewSkill(saved?.skillName || row?.skillName || '');
    const mode = saved?.preferredMode || row?.preferredMode;
    setNewMode(mode === 'OFFLINE' ? 'OFFLINE' : 'ONLINE');
    setNewPreferredDate((saved?.preferredDate || row?.preferredDate || '').slice(0, 10));
    setNewApplicantType(saved?.applicantType || (row?.trainingType === 'CORPORATE' || row?.message?.startsWith('[CORPORATE]') ? 'CORPORATE' : 'INDIVIDUAL'));
    setNewOrganizationName(saved?.organizationName || '');
    setNewMemberCount(saved?.seatCount ? String(saved.seatCount) : row?.learnersCount ? String(row.learnersCount) : '');
    setNewNotes(saved?.message || row?.message || '');
    setNewAssignMode(saved?.trainerProfileId ? 'DIRECT' : 'NORMAL');
    setNewTrainerId(saved?.trainerProfileId || '');
    setCreateOpen(true);
  };
  const openOnce = useRef<string | null>(null);
  useEffect(() => {
    const row = openedInquiry.data;
    if (!row || !inquiryRef || openOnce.current === inquiryRef) return;
    openOnce.current = inquiryRef;
    const next = new URLSearchParams(searchParams);
    next.delete('inquiryId');
    if (row.convertedBooking) next.set('bookingId', row.convertedBooking.id);
    else loadDraft(row);
    setSearchParams(next, { replace: true });
  }, [openedInquiry.data, inquiryRef]);
  const releaseDraft = useMutation({
    mutationFn: (id: string) => apiClient.post<ApiSuccessResponse<{ id: string }>>(`/admin/booking-drafts/${id}/release`, {}),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['admin-booking-drafts'] });
      queryClient.invalidateQueries({ queryKey: ['admin-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'inquiries'] });
      setSelectedId(response.data.data.id);
      showToast('Booking created. Propose the time and fee next.', 'success');
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const createBookingMutation = useMutation({
    mutationFn: async () => {
      return apiClient.post<ApiSuccessResponse<DraftRow>>('/admin/bookings', {
        draftId: manualDraftId,
        inquiryId: selectedInquiryId || undefined,
        name: newName.trim(),
        email: newEmail.trim(),
        phone: newPhone.trim(),
        trainerProfileId: newAssignMode === 'DIRECT' && newTrainerId ? newTrainerId : undefined,
        skillName: newSkill.trim(),
        preferredMode: newMode,
        preferredDate: newPreferredDate || undefined,
        applicantType: newApplicantType,
        organizationName: newApplicantType === 'CORPORATE' ? newOrganizationName.trim() || undefined : undefined,
        seatCount: newApplicantType === 'CORPORATE' ? Number(newMemberCount || 1) : 1,
        message: newNotes.trim() || undefined,
      });
    },
    onSuccess: (response) => {
      const linked = response.data.data.convertedBooking;
      if (linked) setSelectedId(linked.id);
      useToastStore.getState().showToast(linked ? 'Opened existing booking' : 'Booking draft saved. No time has been reserved.', 'success');
      setCreateOpen(false);
      setNewName('');
      setNewEmail('');
      setNewPhone('');
      setNewSkill('');
      setNewPreferredDate('');
      setNewTrainerId('');
      setNewNotes('');
      queryClient.invalidateQueries({ queryKey: ['admin-booking-drafts'] });
      queryClient.invalidateQueries({ queryKey: ['admin-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'inquiries'] });
    },
    onError: (err) => useToastStore.getState().showToast(getApiErrorMessage(err), 'error'),
  });
  const [actionError, setActionError] = useState<string | null>(null);
  const showToast = useToastStore((s) => s.showToast);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-bookings', { queue, search: debouncedSearch, page }],
    queryFn: () =>
      bookingsApi.adminListBookings({
        queue,
        search: debouncedSearch || undefined,
        page,
        limit: 12,
      }),
  });

  const { data: detail, isLoading: loadingDetail, isError: detailError, error: bookingError, refetch: refetchDetail } = useQuery({
    queryKey: ['admin-booking-detail', selectedId],
    queryFn: () => bookingsApi.adminGetBookingDetail(selectedId!),
    enabled: Boolean(selectedId),
    refetchInterval: (query) => {
      const booking = query.state.data;
      return booking?.coordinationMode && booking.scheduleProposal?.status === 'PENDING' ? 8000 : false;
    },
  });

  const { data: approvedTrainers = [] } = useQuery({
    queryKey: ['admin-approved-trainers-lookup'],
    enabled: Boolean(detail && !detail.coordinationMode),
    queryFn: async () => {
      const res = await apiClient.get<
        ApiSuccessResponse<Array<{ id: string; fullName: string; email: string }>>
      >('/admin/trainers', { params: { accountStatus: 'APPROVED', isPublished: true, limit: 50 } });
      return res.data.data;
    },
  });

  const candidatesQuery = useQuery({
    queryKey: ['admin-booking-allotment-candidates', selectedId],
    queryFn: () => bookingsApi.adminListAllotmentCandidates(selectedId!),
    enabled: Boolean(selectedId && detail?.coordinationMode),
    retry: false,
  });

  const coordinatedCandidates = candidatesQuery.data ?? [];
  const eligibleSelection = coordinatedCandidates.find((trainer) => trainer.id === assignTrainerId);
  const canAllotSelectedTrainer = candidatesQuery.isSuccess && Boolean(eligibleSelection);

  // Initialize the selected record once, including when a notification opened this page.
  // A background refresh must not overwrite text an admin is actively editing.
  useEffect(() => {
    if (!selectedId) {
      initializedDetail.current = null;
      return;
    }
    if (!detail || detail.id !== selectedId || initializedDetail.current === selectedId) return;
    initializedDetail.current = selectedId;
    setAssignTrainerId(detail.assignedTrainerId || detail.requestedTrainerId);
    setConfirmedDate(detail.confirmedDate || detail.preferredDate || '');
    setConfirmedStart(detail.confirmedStartTime || detail.preferredStartTime || '');
    setConfirmedEnd(detail.confirmedEndTime || detail.preferredEndTime || '');
    setMeetingLinkOrVenue(detail.meetingLinkOrVenue || '');
    setAdminFee(detail.adminQuotedFee !== null ? String(detail.adminQuotedFee) : '');
    setAdminCurrency(detail.adminQuotedCurrency || 'INR');
    setPayoutFee(detail.trainerPayoutFee !== null ? String(detail.trainerPayoutFee) : '');
    setPayoutCurrency(detail.trainerPayoutCurrency || detail.adminQuotedCurrency || 'INR');
    setRequiresApproval(false);
    setAdminNotes('');
    setCancelReason('');
    setGuestEvidence('');
    setGuestRecording(false);
    setActionError(null);
  }, [selectedId, detail]);

  const onSuccessRefresh = (updated: Awaited<ReturnType<typeof bookingsApi.adminGetBookingDetail>>) => {
    queryClient.invalidateQueries({ queryKey: ['admin-bookings'] });
    queryClient.setQueryData(['admin-booking-detail', updated.id], updated);
    setActionError(null);
  };

  const reviewMutation = useMutation({
    mutationFn: () => bookingsApi.adminReviewBooking(selectedId!, adminNotes || undefined),
    onSuccess: onSuccessRefresh,
    onError: (e) => setActionError(getApiErrorMessage(e)),
  });

  const assignMutation = useMutation({
    mutationFn: () =>
      bookingsApi.adminAssignTrainer(selectedId!, {
        trainerId: assignTrainerId || undefined,
        notes: adminNotes || undefined,
      }),
    onSuccess: onSuccessRefresh,
    onError: (e) => setActionError(getApiErrorMessage(e)),
  });

  const reassignMutation = useMutation({
    mutationFn: () =>
      bookingsApi.adminReassignAlternative(selectedId!, {
        trainerId: assignTrainerId,
        requiresApplicantApproval: requiresApproval,
        notes: adminNotes || 'Assigned alternative trainer due to unavailability',
      }),
    onSuccess: onSuccessRefresh,
    onError: (e) => setActionError(getApiErrorMessage(e)),
  });

  const confirmMutation = useMutation({
    mutationFn: () =>
      bookingsApi.adminConfirmBooking(selectedId!, {
        confirmedDate: detail?.coordinationMode ? undefined : confirmedDate || undefined,
        confirmedStartTime: detail?.coordinationMode ? undefined : confirmedStart || undefined,
        confirmedEndTime: detail?.coordinationMode ? undefined : confirmedEnd || undefined,
        meetingLinkOrVenue: meetingLinkOrVenue || undefined,
        finalFee: detail?.coordinationMode ? undefined : adminFee !== '' ? Number(adminFee) : undefined,
        currency: detail?.coordinationMode ? undefined : adminCurrency,
        trainerPayoutFee: payoutFee !== '' ? Number(payoutFee) : undefined,
        trainerPayoutCurrency: payoutCurrency,
        adminNotes: adminNotes || undefined,
      }),
    onSuccess: (updated) => {
      onSuccessRefresh(updated);
      void queryClient.invalidateQueries({ queryKey: ['admin-booking-occupied'] });
      showToast('Booking confirmed and official schedule sent', 'success');
    },
    onError: (e) => setActionError(getApiErrorMessage(e)),
  });

  const sendGuestLink = useMutation({
    mutationFn: () => apiClient.post<ApiSuccessResponse<{ loggedOnly: boolean }>>(`/admin/bookings/${selectedId}/guest-approval/send`,
      { proposalId: detail?.scheduleProposal?.id }),
    onSuccess: (r) => showToast(r.data.data.loggedOnly ? 'Approval link logged in preview; no email sent.' : 'Approval link accepted by email provider.', 'success'),
    onError: (err) => setActionError(getApiErrorMessage(err)),
  });
  const recordGuestApproval = useMutation({
    mutationFn: () => apiClient.post(`/admin/bookings/${selectedId}/guest-approval/record`,
      { proposalId: detail?.scheduleProposal?.id, method: guestMethod, evidence: guestEvidence.trim() }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-booking-detail', selectedId] });
      setGuestEvidence(''); setGuestRecording(false);
      showToast('Guest approval recorded', 'success');
    },
    onError: (err) => setActionError(getApiErrorMessage(err)),
  });

  const pricingMutation = useMutation({
    mutationFn: () =>
      bookingsApi.adminUpdatePricing(selectedId!, {
        finalFee: detail?.coordinationMode && detail.confirmation ? detail.confirmation.finalFee : Number(adminFee || 0),
        currency: detail?.coordinationMode && detail.confirmation ? detail.confirmation.currency : adminCurrency,
        trainerPayoutFee: payoutFee !== '' ? Number(payoutFee) : undefined,
        trainerPayoutCurrency: payoutCurrency,
        notes: adminNotes || undefined,
      }),
    onSuccess: (updated) => {
      onSuccessRefresh(updated);
      showToast('Official Applicant & Trainer pricing saved', 'success');
    },
    onError: (e) => setActionError(getApiErrorMessage(e)),
  });

  const acceptedQuote = detail?.scheduleProposal?.status === 'ACCEPTED'
    && detail.scheduleProposal.applicantFee !== undefined
    && Boolean(detail.scheduleProposal.applicantCurrency);
  const [completionClock, setCompletionClock] = useState(() => Date.now());
  const sessionEndsAt = detail?.confirmedSessionEndsAt ? Date.parse(detail.confirmedSessionEndsAt) : NaN;
  const canComplete = Number.isFinite(sessionEndsAt) && completionClock >= sessionEndsAt;
  useEffect(() => {
    if (!Number.isFinite(sessionEndsAt)) return;
    setCompletionClock(Date.now());
    const delay = sessionEndsAt - Date.now();
    if (delay <= 0) return;
    const timer = window.setTimeout(() => setCompletionClock(Date.now()), Math.min(delay + 100, 2147483647));
    return () => window.clearTimeout(timer);
  }, [sessionEndsAt, completionClock >= sessionEndsAt]);

  const completeMutation = useMutation({
    mutationFn: () => bookingsApi.adminCompleteBooking(selectedId!, adminNotes || undefined),
    onSuccess: onSuccessRefresh,
    onError: (e) => setActionError(getApiErrorMessage(e)),
  });

  const cancelMutation = useMutation({
    mutationFn: () =>
      bookingsApi.adminCancelBooking(selectedId!, cancelReason || 'Cancelled by Admin coordinator'),
    onSuccess: onSuccessRefresh,
    onError: (e) => setActionError(getApiErrorMessage(e)),
  });

  const rescheduleDecisionMutation = useMutation({
    mutationFn: (approved: boolean) =>
      bookingsApi.adminDecideReschedule(selectedId!, {
        approved,
        meetingLinkOrVenue: meetingLinkOrVenue || undefined,
        reason: adminNotes || undefined,
      }),
    onSuccess: onSuccessRefresh,
    onError: (e) => setActionError(getApiErrorMessage(e)),
  });

  const columns: DataTableColumn<BookingSummaryDto>[] = [
    {
      key: 'ref',
      header: 'Reference',
      render: (r) => (
        <div>
          <p className="text-xs font-bold text-brand-primary tabular-nums">{r.bookingNumber}</p>
          <p className="text-xs text-brand-muted">{r.offeringTitle || r.skillName}</p>
        </div>
      ),
    },
    {
      key: 'applicant',
      header: 'Applicant',
      render: (r) => (
        <div>
          <p className="text-sm font-medium text-brand-text">{r.applicantName}</p>
          <p className="text-xs text-brand-muted">{r.applicantEmail}</p>
        </div>
      ),
    },
    {
      key: 'trainer',
      header: 'Trainer',
      hideOnMobile: true,
      render: (r) => (
        <span className="text-xs font-medium text-brand-text">
          {r.assignedTrainerName || r.requestedTrainerName}
        </span>
      ),
    },
    {
      key: 'schedule',
      header: 'Date & Window',
      hideOnMobile: true,
      render: (r) => (
        <div className="text-xs text-brand-muted tabular-nums">
          <p className="text-brand-text font-medium">{r.confirmedDate || r.preferredDate || 'Awaiting scheduling'}</p>
          {(r.confirmedStartTime || r.preferredStartTime) && (r.confirmedEndTime || r.preferredEndTime) && (
            <p>{r.confirmedStartTime || r.preferredStartTime}–{r.confirmedEndTime || r.preferredEndTime}</p>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusBadge status={r.status} />,
    },
  ];

  return (
    <div className="space-y-6">
      {!selectedId && (
        <>
          <PageHeader
            title="Centralized Booking Governance"
            description="Coordinate all booking queues: review requests, assign verified trainers, prevent conflicts, and issue final confirmations."
            breadcrumbs={[{ label: 'Admin', to: '/admin/dashboard' }, { label: 'Bookings' }]}
            actions={canCreateDraft && (
              <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => loadDraft()}>
                Create Booking Draft
              </Button>
            )}
          />

      {canCreateDraft && (drafts.data ?? []).length > 0 && (
        <section className="rounded-card border border-brand-border bg-white p-4 space-y-2">
          <h2 className="font-semibold text-brand-text">Booking Drafts</h2>
          {(drafts.data ?? []).map(d => (
            <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-border pb-2 text-sm">
              <span>{d.name} · {d.bookingDraft?.skillName} · {d.bookingDraft?.seatCount} learner(s)
                {!d.bookingDraft?.trainerProfileId && ' · No trainer chosen'}</span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => loadDraft(d)}>Edit Draft</Button>
                <Button size="sm" disabled={!d.bookingDraft?.trainerProfileId || releaseDraft.isPending}
                  onClick={() => releaseDraft.mutate(d.id)}>Release to Booking</Button>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* All 13 Booking Queues */}
      <div className="flex flex-wrap gap-2">
        {ADMIN_QUEUES.map((q) => (
          <button
            key={q.key}
            type="button"
            onClick={() => {
              setQueue(q.key);
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              queue === q.key
                ? 'bg-brand-primary text-white border-brand-primary'
                : 'bg-white text-brand-text border-brand-border hover:bg-brand-light'
            }`}
          >
            {q.label}
          </button>
        ))}
      </div>

      <div className="max-w-lg">
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          placeholder="Search MT-YYYY-NNNNN, applicant, email, or skill..."
        />
      </div>

      <DataTable
        columns={columns}
        rows={data?.items ?? []}
        rowKey={(r) => r.id}
        loading={isLoading}
        error={isError ? getApiErrorMessage(error) : null}
        onRetry={() => refetch()}
        emptyTitle="No bookings in this queue"
        emptyDescription="Bookings routed through this stage will appear here."
        pagination={
          data
            ? {
                page: data.meta.page,
                totalPages: data.meta.totalPages,
                totalItems: data.meta.total,
                onPageChange: setPage,
              }
            : undefined
        }
        rowActions={(row) => (
          <Button
            size="sm"
            variant="outline"
            icon={<Eye className="h-3.5 w-3.5" />}
            onClick={() => setSelectedId(row.id)}
          >
            Manage
          </Button>
        )}
      />
        </>
      )}

      {/* Full-Page Booking Governance View */}
      {selectedId && (
        <>
          <PageHeader
            title={detail ? `Manage Booking ${detail.bookingNumber}` : 'Manage Booking'}
            description={detail ? `${detail.applicantName} • ${detail.skillName}` : 'Review, allot trainer, schedule, and confirm booking.'}
            breadcrumbs={[
              { label: 'Admin', to: '/admin/dashboard' },
              { label: 'Bookings', to: '/admin/bookings' },
              { label: detail ? detail.bookingNumber : 'Manage' },
            ]}
            actions={
              <Button size="sm" variant="outline" onClick={() => setSelectedId(null)}>
                ← Back to Bookings
              </Button>
            }
          />
          <div className="rounded-card border border-brand-border bg-white p-6 space-y-5">
        {detailError && !detail ? (
          <div className="space-y-2">
            <p className="text-sm text-red-800" role="alert">{getApiErrorMessage(bookingError)}</p>
            <Button size="sm" variant="outline" onClick={() => { void refetchDetail(); }}>Try again</Button>
          </div>
        ) : loadingDetail || !detail ? (
          <p className="text-sm text-brand-muted">Loading booking governance details...</p>
        ) : (
          <div className="space-y-5">
            {actionError && (
              <div className="rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                {actionError}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={detail.status} />
              <Badge variant="neutral">{detail.trainingMode}</Badge>
              <Badge variant="neutral">{detail.learnersCount} seat{detail.learnersCount > 1 ? 's' : ''}</Badge>
            </div>

            <div className="rounded-[8px] border border-brand-border bg-brand-light/30 p-4 space-y-1.5 text-xs">
              <p>
                <span className="text-brand-muted">Applicant:</span>{' '}
                <strong>{detail.applicantName}</strong> ({detail.applicantEmail})
              </p>
              <p>
                <span className="text-brand-muted">Requested Trainer:</span>{' '}
                <strong>{detail.requestedTrainerName}</strong>
              </p>
              {detail.assignedTrainerName && (
                <p>
                  <span className="text-brand-muted">Assigned Trainer:</span>{' '}
                  <strong>{detail.assignedTrainerName}</strong>
                </p>
              )}
              <p>
                <span className="text-brand-muted">Schedule:</span>{' '}
                {detail.confirmedDate && detail.confirmedStartTime && detail.confirmedEndTime
                  ? `${detail.confirmedDate} • ${detail.confirmedStartTime}–${detail.confirmedEndTime} (${detail.timeZone})`
                  : detail.preferredDate && detail.preferredStartTime && detail.preferredEndTime
                    ? `Preferred ${detail.preferredDate} • ${detail.preferredStartTime}–${detail.preferredEndTime} (${detail.timeZone})`
                    : 'Awaiting scheduling'}
              </p>
              {detail.learningGoals && (
                <p className="pt-1 text-brand-text">Goals: {detail.learningGoals}</p>
              )}
            </div>

            {detail.responses.length > 0 && (
              <div className="rounded-[8px] border border-brand-border p-4 space-y-2 text-xs">
                <h4 className="font-semibold text-brand-text">Latest Trainer Response</h4>
                {detail.responses.slice(0, 2).map((resp) => (
                  <div key={resp.id} className="border-t border-brand-border pt-2 first:border-t-0 first:pt-0">
                    <p>
                      <strong>{resp.trainerName}</strong> — {resp.decision.replace(/_/g, ' ')}
                    </p>
                    {resp.reason && <p className="text-brand-muted">Reason: {resp.reason}</p>}
                    {resp.remarksForAdmin && <p className="text-brand-muted">Remarks: {resp.remarksForAdmin}</p>}
                  </div>
                ))}
              </div>
            )}

            {/* Admin Actions */}
            {detail.status !== 'CANCELLED' && detail.status !== 'COMPLETED' && (
              <div className="rounded-[8px] border border-brand-border p-4 space-y-3">
                <h4 className="text-sm font-semibold text-brand-text">Admin Operations</h4>

                {detail.status === 'REQUESTED' && (
                  <Button
                    size="sm"
                    fullWidth
                    loading={reviewMutation.isPending}
                    onClick={() => reviewMutation.mutate()}
                  >
                    Move to Under Admin Review
                  </Button>
                )}

                {detail.status === 'RESCHEDULE_REQUESTED' && (
                  <div className="rounded bg-amber-50 border border-amber-200 p-3 space-y-2 text-xs">
                    <p className="font-semibold text-amber-900">
                      Applicant Reschedule: {detail.rescheduleRequestedDate} •{' '}
                      {detail.rescheduleRequestedStart}–{detail.rescheduleRequestedEnd}
                    </p>
                    <p className="text-amber-800">{detail.rescheduleReason}</p>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        loading={rescheduleDecisionMutation.isPending}
                        onClick={() => rescheduleDecisionMutation.mutate(true)}
                      >
                        Approve Reschedule
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        loading={rescheduleDecisionMutation.isPending}
                        onClick={() => rescheduleDecisionMutation.mutate(false)}
                      >
                        Decline
                      </Button>
                    </div>
                  </div>
                )}

                {detail.status !== 'CONFIRMED' && (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-brand-text mb-1">
                        {detail.coordinationMode ? 'Trainer to allot' : 'Assign / Alternative Trainer'}
                      </label>
                      {detail.coordinationMode ? (
                        <>
                          <select
                            aria-label="Trainer to allot"
                            value={eligibleSelection ? assignTrainerId : ''}
                            disabled={!candidatesQuery.isSuccess || coordinatedCandidates.length === 0}
                            onChange={(e) => setAssignTrainerId(e.target.value)}
                            className="w-full h-10 px-3 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text"
                          >
                            <option value="">Select an eligible trainer</option>
                            {coordinatedCandidates.map((trainer) => (
                              <option key={trainer.id} value={trainer.id}>
                                {trainer.fullName}{trainer.id === detail.requestedTrainerId ? ' (Requested)' : ''}
                              </option>
                            ))}
                          </select>
                          {candidatesQuery.isPending && <p className="text-xs text-brand-muted">Looking up eligible trainers…</p>}
                          {candidatesQuery.isError && (
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-xs text-red-800" role="alert">{getApiErrorMessage(candidatesQuery.error, 'Unable to load eligible trainers.')}</p>
                              <Button size="sm" variant="ghost" onClick={() => { void candidatesQuery.refetch(); }}>Try lookup again</Button>
                            </div>
                          )}
                          {candidatesQuery.isSuccess && !coordinatedCandidates.length && (
                            <p className="text-xs text-brand-muted">No eligible trainers match this request.</p>
                          )}
                        </>
                      ) : (
                        <select
                          aria-label="Assign / Alternative Trainer"
                          value={assignTrainerId}
                          onChange={(e) => setAssignTrainerId(e.target.value)}
                          className="w-full h-10 px-3 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text"
                        >
                          <option value={detail.requestedTrainerId}>
                            {detail.requestedTrainerName} (Requested)
                          </option>
                          {detail.assignedTrainerId && detail.assignedTrainerId !== detail.requestedTrainerId
                            && !approvedTrainers.some((t) => t.id === detail.assignedTrainerId) && (
                              <option value={detail.assignedTrainerId}>{detail.assignedTrainerName || 'Allotted trainer'}</option>
                            )}
                          {approvedTrainers.filter((t) => t.id !== detail.requestedTrainerId).map((t) => (
                            <option key={t.id} value={t.id}>{t.fullName} ({t.email})</option>
                          ))}
                        </select>
                      )}
                    </div>

                    <Textarea
                      label="Admin Coordination Notes"
                      rows={2}
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                      placeholder="Assignment notes, trainer context, or confirmation remarks..."
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <Button
                        size="sm"
                        loading={assignMutation.isPending}
                        disabled={Boolean(detail.coordinationMode && !canAllotSelectedTrainer)}
                        onClick={() => assignMutation.mutate()}
                      >
                        {detail.coordinationMode ? 'Allot trainer' : 'Assign to Trainer'}
                      </Button>
                      {!detail.coordinationMode && (
                        <Button
                          size="sm"
                          variant="outline"
                          loading={reassignMutation.isPending}
                          disabled={!assignTrainerId}
                          onClick={() => reassignMutation.mutate()}
                        >
                          Reassign Alternative
                        </Button>
                      )}
                    </div>

                    {detail.coordinationMode ? (
                      canAllotSelectedTrainer && eligibleSelection ? (
                        <AdminBookingSchedulePanel
                          key={detail.id}
                          booking={detail}
                          selectedTrainerId={eligibleSelection.id}
                          selectedTrainerName={eligibleSelection.fullName}
                          onUpdated={onSuccessRefresh}
                        />
                      ) : null
                    ) : (
                      <label className="flex items-center gap-2 text-xs text-brand-muted cursor-pointer">
                        <input
                          type="checkbox"
                          checked={requiresApproval}
                          onChange={(e) => setRequiresApproval(e.target.checked)}
                          className="accent-brand-primary"
                        />
                        Require applicant approval for alternative trainer
                      </label>
                    )}

                    {/* Official Session Pricing (Decided by Admin) */}
                    <div className="pt-3 border-t border-brand-border space-y-2.5">
                      <p className="text-xs font-semibold text-brand-text">
                        3-Tier Session Pricing (Admin Managed)
                      </p>
                      <div className="grid grid-cols-3 gap-2 rounded bg-brand-light/60 border border-brand-border p-2.5 text-[11px] tabular-nums">
                        <div>
                          <p className="text-brand-muted">Trainer Quoted</p>
                          <p className="font-semibold text-brand-text">
                            {detail.offeringPrice !== null
                              ? `${detail.offeringCurrency} ${detail.offeringPrice}`
                              : 'N/A'}
                          </p>
                        </div>
                        <div>
                          <p className="text-brand-muted">Applicant Price</p>
                          <p className="font-semibold text-brand-primary">
                            {detail.adminQuotedFee !== null
                              ? `${detail.adminQuotedCurrency || 'INR'} ${detail.adminQuotedFee}`
                              : 'Not set'}
                          </p>
                        </div>
                        <div>
                          <p className="text-brand-muted">Given to Trainer</p>
                          <p className="font-semibold text-[#15803D]">
                            {detail.trainerPayoutFee !== null
                              ? `${detail.trainerPayoutCurrency || 'INR'} ${detail.trainerPayoutFee}`
                              : 'Not set'}
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="col-span-1">
                          <label className="block text-xs font-medium text-brand-text mb-1">Currency</label>
                          <select
                            value={adminCurrency}
                            onChange={(e) => {
                              setAdminCurrency(e.target.value);
                              setPayoutCurrency(e.target.value);
                            }}
                            className="w-full h-10 px-2.5 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text"
                          >
                            <option value="INR">INR</option>
                            <option value="USD">USD</option>
                            <option value="EUR">EUR</option>
                            <option value="GBP">GBP</option>
                          </select>
                        </div>
                        <div className="col-span-2">
                          <Input
                            label="Applicant Session Fee *"
                            type="number"
                            min={0}
                            value={adminFee}
                            onChange={(e) => setAdminFee(e.target.value)}
                            placeholder="Set fee for applicant"
                          />
                        </div>
                      </div>
                      <Input
                        label="Trainer Payout (Given to Trainer)"
                        type="number"
                        min={0}
                        value={payoutFee}
                        onChange={(e) => setPayoutFee(e.target.value)}
                        placeholder={
                          detail.offeringPrice !== null
                            ? `Ref quoted: ${detail.offeringPrice}`
                            : 'Amount Admin pays trainer'
                        }
                      />
                      <Button
                        size="sm"
                        variant="outline"
                        fullWidth
                        loading={pricingMutation.isPending}
                        disabled={adminFee === ''}
                        onClick={() => pricingMutation.mutate()}
                      >
                        Save Official Applicant &amp; Trainer Pricing
                      </Button>
                    </div>

                    {/* Finalize & Confirm Section */}
                    <div className="pt-3 border-t border-brand-border space-y-2.5">
                      <p className="text-xs font-semibold text-brand-text">
                        Finalize &amp; Confirm Schedule
                      </p>
                      {detail.coordinationMode ? (
                        <p className="text-xs text-brand-muted">
                          {acceptedQuote && detail.scheduleProposal
                            ? `Accepted: ${detail.scheduleProposal.date} • ${detail.scheduleProposal.startTime}–${detail.scheduleProposal.endTime} (${detail.scheduleProposal.timeZone}) • ${detail.scheduleProposal.applicantCurrency} ${detail.scheduleProposal.applicantFee} total. The server checks conflicts again at confirmation.`
                            : 'The applicant must accept the proposed time and total fee before confirmation.'}
                        </p>
                      ) : (
                      <div className="grid grid-cols-3 gap-2">
                        <Input
                          label="Date"
                          type="date"
              min={new Date().toISOString().split('T')[0]}
                          min={new Date().toISOString().split('T')[0]}
                          value={confirmedDate}
                          onChange={(e) => setConfirmedDate(e.target.value)}
                        />
                        <Input
                          label="Start"
                          type="time"
                          value={confirmedStart}
                          onChange={(e) => setConfirmedStart(e.target.value)}
                        />
                        <Input
                          label="End"
                          type="time"
                          value={confirmedEnd}
                          onChange={(e) => setConfirmedEnd(e.target.value)}
                        />
                      </div>
                      )}
                      {detail.guestBooking && canRecordGuestApproval && detail.scheduleProposal?.status === 'PENDING' && detail.scheduleProposal.applicantFee !== undefined && (
                        <section className="space-y-2 rounded-control border border-brand-border p-3">
                          <p className="font-semibold text-sm">Guest approval (no account needed)</p>
                          <p className="text-xs text-brand-muted">{detail.scheduleProposal.date} · {detail.scheduleProposal.startTime}–{detail.scheduleProposal.endTime} ({detail.scheduleProposal.timeZone}) · {detail.scheduleProposal.applicantCurrency} {detail.scheduleProposal.applicantFee} total</p>
                          <Button size="sm" loading={sendGuestLink.isPending} onClick={() => sendGuestLink.mutate()}>Send Guest Approval Link</Button>
                          <Button size="sm" variant="outline" onClick={() => setGuestRecording(!guestRecording)}>Record Phone or Email Approval</Button>
                          {guestRecording && (
                            <div className="space-y-2">
                              <label className="text-xs">Approval method{' '}
                                <select value={guestMethod} onChange={e => setGuestMethod(e.target.value as 'PHONE' | 'EMAIL')}>
                                  <option value="PHONE">Phone</option><option value="EMAIL">Email</option>
                                </select>
                              </label>
                              <Textarea label="Approval evidence" placeholder="Record when and how the guest explicitly accepted this time and total fee."
                                value={guestEvidence} onChange={(e) => setGuestEvidence(e.target.value)} />
                              <Button size="sm" loading={recordGuestApproval.isPending} disabled={guestEvidence.trim().length < 10}
                                onClick={() => recordGuestApproval.mutate()}>Record Guest Acceptance</Button>
                            </div>
                          )}
                        </section>
                      )}
                      <Input
                        label="Meeting Link or Classroom Venue"
                        value={meetingLinkOrVenue}
                        onChange={(e) => setMeetingLinkOrVenue(e.target.value)}
                        placeholder="https://zoom.us/j/... or Hyderabad Hitech City Center"
                      />
                      <Button
                        fullWidth
                        loading={confirmMutation.isPending}
                        disabled={Boolean(detail.coordinationMode && !acceptedQuote)}
                        onClick={() => confirmMutation.mutate()}
                      >
                        Finalize &amp; Confirm Booking
                      </Button>
                    </div>
                  </>
                )}

                {detail.status === 'CONFIRMED' && (
                  <div className="space-y-3 pt-2 border-t border-brand-border">
                    {detail.coordinationMode ? (
                      <div className="space-y-2">
                        <p className="text-xs text-brand-muted">Confirmed fee: {detail.confirmation?.currency} {detail.confirmation?.finalFee}. The applicant’s accepted fee is locked.</p>
                        <Input label="Trainer payout" type="number" min={0} value={payoutFee}
                          onChange={(e) => setPayoutFee(e.target.value)} />
                        <Button size="sm" variant="outline" loading={pricingMutation.isPending}
                          disabled={payoutFee === '' || !detail.confirmation} onClick={() => pricingMutation.mutate()}>
                          Update Trainer Payout
                        </Button>
                      </div>
                    ) : (<>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-xs font-medium text-brand-text mb-1">Currency</label>
                        <select
                          value={adminCurrency}
                          onChange={(e) => setAdminCurrency(e.target.value)}
                          className="w-full h-10 px-2.5 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text"
                        >
                          <option value="INR">INR</option>
                          <option value="USD">USD</option>
                          <option value="EUR">EUR</option>
                          <option value="GBP">GBP</option>
                        </select>
                      </div>
                      <div className="col-span-2">
                        <Input
                          label="Admin Session Fee"
                          type="number"
                          min={0}
                          value={adminFee}
                          onChange={(e) => setAdminFee(e.target.value)}
                          placeholder={
                            detail.confirmation
                              ? String(detail.confirmation.finalFee)
                              : 'Update fee'
                          }
                        />
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      fullWidth
                      loading={pricingMutation.isPending}
                      disabled={adminFee === ''}
                      onClick={() => pricingMutation.mutate()}
                    >
                      Update Official Session Fee
                    </Button>
                    </>)}
                    <Button
                      fullWidth
                      loading={completeMutation.isPending}
                      disabled={!canComplete}
                      onClick={() => completeMutation.mutate()}
                    >
                      Mark Session Completed
                    </Button>
                    {!canComplete && (
                      <p className="text-xs text-brand-muted">
                        {Number.isFinite(sessionEndsAt)
                          ? 'You can mark this session complete after its confirmed end time.'
                          : 'A valid confirmed end time is required to mark this session complete.'}
                      </p>
                    )}
                  </div>
                )}

                <div className="pt-3 border-t border-brand-border space-y-2">
                  <Input
                    label="Admin Cancellation Reason"
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="Reason for cancellation (releases locked seats)..."
                  />
                  <Button
                    size="sm"
                    variant="danger"
                    fullWidth
                    loading={cancelMutation.isPending}
                    disabled={cancelReason.trim().length < 3}
                    onClick={() => cancelMutation.mutate()}
                  >
                    Cancel Booking
                  </Button>
                </div>
              </div>
            )}

            <AdminBookingRelayPanel
              key={detail.id}
              guestBooking={detail.guestBooking}
              bookingId={detail.id}
              hasAssignedTrainer={Boolean(detail.assignedTrainerId)}
            />

            <div className="space-y-3 pt-2 border-t border-brand-border">
              <h4 className="text-sm font-semibold text-brand-text">Booking Status History</h4>
              <BookingTimeline history={detail.statusHistory} />
            </div>
          </div>
        )}
          </div>
        </>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Booking Draft"
        footer={
          <>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              loading={createBookingMutation.isPending}
              disabled={!newName.trim() || !newEmail.trim() || !newSkill.trim() || (newAssignMode === 'DIRECT' && !newTrainerId) || (newApplicantType === 'CORPORATE' && (!Number.isInteger(Number(newMemberCount)) || Number(newMemberCount) < 2 || Number(newMemberCount) > 500))}
              onClick={() => createBookingMutation.mutate()}
            >
              Save Booking Draft
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {canViewInquiries && <div>
            <label className="block text-xs font-medium text-brand-text mb-1">
              Load from Public Inquiry (Optional — or enter manually below)
            </label>
            <select
              value={selectedInquiryId}
              onChange={(e) => {
                const val = e.target.value;
                const found = (inquiriesQuery.data as DraftRow[] | undefined)?.find(inq => inq.id === val);
                if (found) loadDraft(found);
                else loadDraft();
              }}
              className="w-full rounded-control border border-brand-border bg-white px-3 py-2 text-xs text-brand-text focus:border-brand-primary focus:outline-none"
            >
              <option value="">-- Enter details manually or pick an inquiry --</option>
              {(Array.isArray(inquiriesQuery.data) ? inquiriesQuery.data : []).map((inq) => (
                <option key={inq.id} value={inq.id}>
                  {inq.name} ({inq.email}) — {inq.skillName || inq.subject || 'Inquiry'}
                </option>
              ))}
            </select>
          </div>}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Client / Applicant Name *"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Full name"
            />
            <Input
              label="Phone Number (optional)"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder="+91 98765 43210"
            />
          </div>
          <Input
            label="Email Address *"
            type="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="client@example.com"
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Skill / Technology *"
              value={newSkill}
              onChange={(e) => setNewSkill(e.target.value)}
              placeholder="e.g. Angular, Java"
            />
            <div>
              <label className="block text-xs font-medium text-brand-text mb-1">
                Training Mode
              </label>
              <select
                value={newMode}
                onChange={(e) => setNewMode(e.target.value as 'ONLINE' | 'OFFLINE')}
                className="w-full rounded-control border border-brand-border bg-white px-3 py-2 text-sm text-brand-text focus:border-brand-primary focus:outline-none"
              >
                <option value="ONLINE">Online</option>
                <option value="OFFLINE">Offline</option>
              </select>
            </div>
            <Input
              label="Preferred Start Date"
              type="date"
              min={new Date().toISOString().split('T')[0]}
              value={newPreferredDate}
              onChange={(e) => setNewPreferredDate(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-brand-text mb-1">
                Applicant Type
              </label>
              <select
                value={newApplicantType}
                onChange={(e) => setNewApplicantType(e.target.value as 'INDIVIDUAL' | 'CORPORATE')}
                className="w-full rounded-control border border-brand-border bg-white px-3 py-2 text-sm text-brand-text focus:border-brand-primary focus:outline-none"
              >
                <option value="INDIVIDUAL">Individual</option>
                <option value="CORPORATE">Corporate</option>
              </select>
            </div>
            {newApplicantType === 'CORPORATE' && (
              <>
                <Input
                  label="Organization / Company Name"
                  value={newOrganizationName}
                  onChange={(e) => setNewOrganizationName(e.target.value)}
                  placeholder="Company name"
                />
                <Input
                  label="Number of Members"
                  type="number"
                  min={2}
                  max={500}
                  value={newMemberCount}
                  onChange={(e) => setNewMemberCount(e.target.value)}
                  placeholder="e.g. 10"
                />
              </>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-brand-text mb-1">
              Booking Workflow
            </label>
            <div className="flex flex-wrap gap-3 text-xs">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="assignMode"
                  checked={newAssignMode === 'NORMAL'}
                  onChange={() => setNewAssignMode('NORMAL')}
                />
                Save without choosing a trainer
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="assignMode"
                  checked={newAssignMode === 'DIRECT'}
                  onChange={() => setNewAssignMode('DIRECT')}
                />
                Choose a trainer
              </label>
            </div>
          </div>
          {newAssignMode === 'DIRECT' && (
            <div>
              <label className="block text-xs font-medium text-brand-text mb-1">
                Select Approved Trainer
              </label>
              <select
                value={newTrainerId}
                onChange={(e) => setNewTrainerId(e.target.value)}
                className="w-full rounded-control border border-brand-border bg-white px-3 py-2 text-sm text-brand-text focus:border-brand-primary focus:outline-none"
              >
                <option value="">-- Choose a trainer --</option>
                {(Array.isArray(approvedTrainersQuery.data) ? approvedTrainersQuery.data : []).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName} {t.primaryExpertise ? `(${t.primaryExpertise})` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}
          <Textarea
            label="Client Requirements / Notes"
            value={newNotes}
            onChange={(e) => setNewNotes(e.target.value)}
            placeholder="Share batch size, timings, or specific topics..."
          />
        </div>
      </Modal>
    </div>
  );
};
