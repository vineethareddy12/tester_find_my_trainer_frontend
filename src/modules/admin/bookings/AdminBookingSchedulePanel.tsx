import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Input } from '../../../shared/components';
import { getApiErrorMessage } from '../../../shared/services/apiClient';
import { BookingDetailDto, bookingsApi } from '../../bookings/services/bookingsApi';

interface AdminBookingSchedulePanelProps {
  booking: BookingDetailDto;
  selectedTrainerId: string;
  selectedTrainerName: string;
  onUpdated: (booking: BookingDetailDto) => void;
}

export const AdminBookingSchedulePanel: React.FC<AdminBookingSchedulePanelProps> = ({
  booking, selectedTrainerId, selectedTrainerName, onUpdated,
}) => {
  const queryClient = useQueryClient();
  const [date, setDate] = useState(booking.scheduleProposal?.date ?? '');
  const [endDate, setEndDate] = useState((booking.scheduleProposal as { endDate?: string } | undefined)?.endDate ?? booking.scheduleProposal?.date ?? '');
  const [startTime, setStartTime] = useState(booking.scheduleProposal?.startTime ?? '');
  const [endTime, setEndTime] = useState(booking.scheduleProposal?.endTime ?? '');
  const trainerId = selectedTrainerId || booking.assignedTrainerId || booking.requestedTrainerId;
  const occupied = useQuery({
    queryKey: ['admin-booking-occupied', booking.id, trainerId, date],
    queryFn: () => bookingsApi.adminGetOccupiedSchedule(booking.id, { date, trainerId }),
    enabled: Boolean(date && trainerId),
    retry: false,
    refetchOnWindowFocus: true,
  });

  const proposal = useMutation({
    mutationFn: () => bookingsApi.adminSendScheduleProposal(booking.id, { date, startTime, endTime }),
    onSuccess: (updated) => onUpdated(updated),
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-booking-occupied', booking.id] });
      void queryClient.invalidateQueries({ queryKey: ['admin-booking-detail', booking.id] });
    },
  });

  const conflict = occupied.data?.occupied.find((window) => startTime && endTime
    && startTime < window.endTime && endTime > window.startTime);
  const isAssigned = Boolean(booking.assignedTrainerId && trainerId === booking.assignedTrainerId);
  const hasWindow = Boolean(date && startTime && endTime && startTime < endTime);
  const saved = booking.scheduleProposal;
  const hasQuote = booking.adminQuotedFee != null && Boolean(booking.adminQuotedCurrency);
  const offerHasQuote = saved?.applicantFee !== undefined && Boolean(saved.applicantCurrency);

  return (
    <section aria-label="Trainer allotment and scheduling" className="rounded-[8px] border border-brand-border bg-brand-light/30 p-3 space-y-3">
      <div className="space-y-1">
        <h5 className="text-sm font-semibold text-brand-text">Trainer allotment &amp; scheduling</h5>
        <p className="text-xs text-brand-muted">
          {booking.assignedTrainerName ? `Allotted: ${booking.assignedTrainerName}. ` : 'No trainer allotted yet. '}
          The applicant must accept the proposed time and fee before you confirm. The trainer sees the confirmed session.
        </p>
      </div>

      {saved && (
        <div className="rounded-[8px] bg-white border border-brand-border px-3 py-2 text-xs space-y-1">
          <p className="font-semibold text-brand-text">
            {saved.status === 'STALE' || !offerHasQuote ? 'Send an updated proposal with the current fee'
              : saved.status === 'ACCEPTED' ? 'Applicant accepted the time and fee'
              : saved.status === 'DECLINED' ? 'Applicant asked for another time' : 'Waiting for applicant response'}
          </p>
          <p>{saved.date} • {saved.startTime}–{saved.endTime} ({saved.timeZone})</p>
          {offerHasQuote && <p>Proposal total: {saved.applicantCurrency} {saved.applicantFee}</p>}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
        <Input
          id="proposal-date"
          label="From date"
          type="date"
          min={new Date().toISOString().split('T')[0]}
          value={date}
          onChange={(e) => {
            setDate(e.target.value);
            if (!endDate || endDate < e.target.value) setEndDate(e.target.value);
          }}
        />
        <Input
          id="proposal-end-date"
          label="To date"
          type="date"
          min={date || undefined}
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
        />
        <Input id="proposal-start" label="Start" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
        <Input id="proposal-end" label="End" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
      </div>
      {startTime && endTime && startTime >= endTime && <p className="text-xs text-red-800">End must be after start.</p>}

      <div className="rounded-[8px] bg-white border border-brand-border px-3 py-2 text-xs space-y-2">
        <div className="flex items-center justify-between gap-2">
          <p className="font-semibold text-brand-text">Occupied schedule: {selectedTrainerName}</p>
          {date && (
            <Button size="sm" variant="ghost" disabled={occupied.isFetching} onClick={() => { void occupied.refetch(); }}>
              Refresh
            </Button>
          )}
        </div>
        {!date && <p className="text-brand-muted">Select a date to check the selected trainer’s recorded commitments.</p>}
        {date && occupied.isPending && <p className="text-brand-muted">Checking schedule…</p>}
        {occupied.isError && <p className="text-red-800" role="alert">{getApiErrorMessage(occupied.error, 'Unable to check the schedule.')}</p>}
        {occupied.data && !occupied.isError && (
          <>
            <p className="text-brand-muted">{occupied.data.date} • {occupied.data.timeZone}</p>
            {occupied.data.occupied.length ? (
              <ul className="space-y-1" aria-label="Occupied windows">
                {occupied.data.occupied.map((window, index) => (
                  <li key={`${window.kind}-${window.startTime}-${window.endTime}-${index}`}>
                    <span className="font-medium">{window.startTime}–{window.endTime}</span>
                    {' '}• {window.kind === 'BOOKING' ? 'Confirmed or reserved session' : 'Blocked time'}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-brand-muted">No recorded conflict. This does not guarantee availability.</p>
            )}
          </>
        )}
      </div>

      {!hasQuote && <p className="text-xs text-brand-muted">Save the applicant session fee below before sending a proposal. Enter 0 only for a free session.</p>}
      {hasQuote && <p className="text-xs text-brand-muted">Saved applicant fee for this proposal: {booking.adminQuotedCurrency} {booking.adminQuotedFee} total.</p>}
      {conflict && <p className="text-xs text-red-800" role="alert">This time overlaps an occupied window. Choose a different time.</p>}
      {!isAssigned && <p className="text-xs text-brand-muted">Allot the selected trainer before sending a proposal.</p>}
      {proposal.isError && <p className="text-xs text-red-800" role="alert">{getApiErrorMessage(proposal.error)}</p>}
      <Button
        size="sm"
        variant="outline"
        loading={proposal.isPending}
        disabled={!hasQuote || !isAssigned || !hasWindow || !occupied.isSuccess || occupied.isFetching || Boolean(conflict)}
        onClick={() => proposal.mutate()}
      >
        {saved ? 'Send updated time and fee' : 'Send time and fee'}
      </Button>
    </section>
  );
};
