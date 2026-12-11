// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApplicantBookingsPage } from '../../applicant/bookings/ApplicantBookingsPage';
import { BookingDetailDto, bookingsApi } from '../../bookings/services/bookingsApi';
import { TrainerBookingsPage } from '../../trainer/bookings/TrainerBookingsPage';
import { TrainerSessionsPage } from '../../trainer/bookings/TrainerSessionsPage';
import { AdminBookingSchedulePanel } from './AdminBookingSchedulePanel';
import { AdminBookingsPage } from './AdminBookingsPage';

vi.mock('../../bookings/components/BookingCoordinatorChat', () => ({ BookingCoordinatorChat: () => null }));
vi.mock('./AdminBookingRelayPanel', () => ({ AdminBookingRelayPanel: () => null }));
vi.mock('../../../shared/services/apiClient', () => ({
  apiClient: { get: vi.fn().mockResolvedValue({ data: { data: [] } }) },
  getApiErrorMessage: (error: Error) => error.message,
}));
vi.mock('../../bookings/services/bookingsApi', () => ({
  bookingsApi: {
    listMyBookings: vi.fn(),
    getMyBookingDetail: vi.fn(),
    decideScheduleProposal: vi.fn(),
    adminGetOccupiedSchedule: vi.fn(),
    adminSendScheduleProposal: vi.fn(),
    adminListBookings: vi.fn(),
    adminGetBookingDetail: vi.fn(),
    adminListAllotmentCandidates: vi.fn(),
    adminConfirmBooking: vi.fn(),
    trainerListBookings: vi.fn(),
    trainerGetBookingDetail: vi.fn(),
    trainerListSessions: vi.fn(),
  },
}));

const id = 'req-1';
const trainerId = 'trainer-1';
const meta = { page: 1, limit: 12, total: 1, totalPages: 1 };
const date = '2030-12-22';
const booking = (update: Partial<BookingDetailDto> = {}): BookingDetailDto => ({
  id, bookingNumber: 'MT-2030-0001',
  coordinationMode: true, status: 'UNDER_ADMIN_REVIEW',
  applicantId: 'applicant-1', applicantName: 'Ananya', applicantEmail: 'ananya@example.test',
  requestedTrainerId: trainerId, requestedTrainerName: 'Priya',
  assignedTrainerId: trainerId, assignedTrainerName: 'Priya',
  offeringTitle: null, skillName: 'React',
  trainingMode: 'ONLINE', trainingType: 'ONE_TO_ONE', learnersCount: 1,
  preferredDate: null, preferredStartTime: null, preferredEndTime: null,
  confirmedDate: null, confirmedStartTime: null, confirmedEndTime: null, timeZone: 'Asia/Kolkata',
  meetingLinkOrVenue: null, requiresReplacementApproval: false, replacementApprovedByApplicant: null,
  adminQuotedFee: null, adminQuotedCurrency: null, trainerPayoutFee: null, trainerPayoutCurrency: null,
  createdAt: '2030-12-20T10:00:00.000Z', updatedAt: '2030-12-20T10:00:00.000Z',
  learningGoals: null, applicantNotes: null, adminNotes: null, cancellationReason: null,
  rescheduleRequestedDate: null, rescheduleRequestedStart: null, rescheduleRequestedEnd: null,
  rescheduleReason: null, availabilitySlotId: null, trainingOfferingId: null,
  offeringPrice: null, offeringCurrency: null, confirmation: null,
  confirmedSessionEndsAt: null, scheduleProposal: null, assignments: [], responses: [], statusHistory: [],
  ...update,
});

function mount(element: React.ReactElement, initialEntry = '/') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[initialEntry]}>{element}</MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('admin-coordinated booking screens', () => {
  beforeEach(() => { vi.clearAllMocks(); });
  afterEach(() => { cleanup(); });

  it('shows private occupied windows and refuses to propose an overlapping time', async () => {
    vi.mocked(bookingsApi.adminGetOccupiedSchedule).mockResolvedValue({
      trainerId, date, timeZone: 'Asia/Kolkata',
      occupied: [{ startTime: '17:00', endTime: '18:00', kind: 'BOOKING' }],
    });
    const onUpdated = vi.fn();
    const saved = booking({ scheduleProposal: {
      id: 'proposal-2', trainerId, date, startTime: '18:00', endTime: '19:00', timeZone: 'Asia/Kolkata', applicantFee: 1600, applicantCurrency: 'INR', status: 'PENDING',
    } });
    vi.mocked(bookingsApi.adminSendScheduleProposal).mockResolvedValue(saved);
    mount(<AdminBookingSchedulePanel booking={booking({ adminQuotedFee: 1600, adminQuotedCurrency: 'INR' })} selectedTrainerId={trainerId} selectedTrainerName="Priya" onUpdated={onUpdated} />);
    fireEvent.change(screen.getByLabelText('Proposal date'), { target: { value: date } });
    await screen.findByText('17:00–18:00');
    fireEvent.change(screen.getByLabelText('Start'), { target: { value: '17:30' } });
    fireEvent.change(screen.getByLabelText('End'), { target: { value: '19:00' } });
    expect(screen.getByRole('alert').textContent).toContain('overlaps');
    expect((screen.getByRole('button', { name: 'Send time and fee' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('Start'), { target: { value: '18:00' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send time and fee' }));
    await waitFor(() => expect(onUpdated).toHaveBeenCalledWith(saved));
    expect(bookingsApi.adminGetOccupiedSchedule).toHaveBeenCalledWith(id, { trainerId, date });
    expect(bookingsApi.adminSendScheduleProposal).toHaveBeenCalledWith(id, { date, startTime: '18:00', endTime: '19:00' });
  });

  it('lets the applicant accept the exact proposal without showing it as confirmed', async () => {
    const proposal = { id: 'offer-1', trainerId, date, startTime: '18:30', endTime: '19:30', timeZone: 'Asia/Kolkata', applicantFee: 1600, applicantCurrency: 'INR', status: 'PENDING' as const };
    const pending = booking({ status: 'PENDING_ADMIN_CONFIRMATION', scheduleProposal: proposal });
    const accepted = { ...pending, scheduleProposal: { ...proposal, status: 'ACCEPTED' as const } };
    vi.mocked(bookingsApi.listMyBookings).mockResolvedValue({ items: [pending], meta });
    vi.mocked(bookingsApi.getMyBookingDetail).mockResolvedValue(pending);
    vi.mocked(bookingsApi.decideScheduleProposal).mockImplementation(async () => {
      vi.mocked(bookingsApi.getMyBookingDetail).mockResolvedValue(accepted);
      return accepted;
    });
    mount(<ApplicantBookingsPage />, `/applicant/bookings?bookingId=${id}`);
    await screen.findByText('Review the proposed time and fee');
    expect(screen.queryByText('Confirmed Training Schedule')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Request Reschedule' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Accept time and fee' }));
    await screen.findByText('Time and fee accepted, waiting for confirmation');
    expect(bookingsApi.decideScheduleProposal).toHaveBeenCalledWith(id, { proposalId: 'offer-1', accepted: true });
    expect(screen.queryByText('Confirmed Training Schedule')).toBeNull();
  });

  it('shows a revised quote is needed without offering to accept stale terms', async () => {
    const stale = booking({ status: 'PENDING_ADMIN_CONFIRMATION', scheduleProposal: {
      id: 'offer-stale', trainerId, date, startTime: '18:30', endTime: '19:30', timeZone: 'Asia/Kolkata',
      applicantFee: 1600, applicantCurrency: 'INR', status: 'STALE',
    } });
    vi.mocked(bookingsApi.listMyBookings).mockResolvedValue({ items: [stale], meta });
    vi.mocked(bookingsApi.getMyBookingDetail).mockResolvedValue(stale);
    mount(<ApplicantBookingsPage />, `/applicant/bookings?bookingId=${id}`);
    await screen.findByText('Waiting for an updated time and fee proposal');
    expect(screen.queryByRole('button', { name: 'Accept time and fee' })).toBeNull();
  });

  it('keeps admin confirmation disabled while a coordinated request awaits acceptance', async () => {
    const pending = booking({ status: 'PENDING_ADMIN_CONFIRMATION', scheduleProposal: {
      id: 'offer-1', trainerId, date, startTime: '18:30', endTime: '19:30', timeZone: 'Asia/Kolkata', applicantFee: 1600, applicantCurrency: 'INR', status: 'PENDING',
    } });
    vi.mocked(bookingsApi.adminListBookings).mockResolvedValue({ items: [pending], meta });
    vi.mocked(bookingsApi.adminGetBookingDetail).mockResolvedValue(pending);
    vi.mocked(bookingsApi.adminListAllotmentCandidates).mockResolvedValue([{ id: trainerId, fullName: 'Priya' }]);
    vi.mocked(bookingsApi.adminGetOccupiedSchedule).mockResolvedValue({ trainerId, date, timeZone: 'Asia/Kolkata', occupied: [] });
    mount(<AdminBookingsPage />);
    fireEvent.click((await screen.findAllByRole('button', { name: 'Manage' }))[0]);
    const confirm = await screen.findByRole('button', { name: 'Finalize & Confirm Booking' });
    expect((confirm as HTMLButtonElement).disabled).toBe(true);
    expect(bookingsApi.adminConfirmBooking).not.toHaveBeenCalled();
  });

  it('shows why a confirmed future session cannot be marked complete', async () => {
    const future = booking({ status: 'CONFIRMED', confirmedSessionEndsAt: '2099-12-22T14:00:00.000Z' });
    vi.mocked(bookingsApi.adminListBookings).mockResolvedValue({ items: [future], meta });
    vi.mocked(bookingsApi.adminGetBookingDetail).mockResolvedValue(future);
    mount(<AdminBookingsPage />, `/admin/bookings?bookingId=${id}`);
    const complete = await screen.findByRole('button', { name: 'Mark Session Completed' });
    expect((complete as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/after its confirmed end time/i)).toBeTruthy();
  });

  it('shows the confirmed time separately and starts all reschedule fields blank', async () => {
    const confirmed = booking({ status: 'CONFIRMED', confirmedDate: date, confirmedStartTime: '11:00', confirmedEndTime: '12:00' });
    vi.mocked(bookingsApi.listMyBookings).mockResolvedValue({ items: [confirmed], meta });
    vi.mocked(bookingsApi.getMyBookingDetail).mockResolvedValue(confirmed);
    mount(<ApplicantBookingsPage />, `/applicant/bookings?bookingId=${id}`);
    fireEvent.click(await screen.findByRole('button', { name: 'Request Reschedule' }));
    const modal = await screen.findByRole('dialog', { name: /Request Schedule Change/ });
    expect(modal.textContent).toContain('11:00–12:00');
    const fields = [...modal.querySelectorAll<HTMLInputElement>('input[type=date], input[type=time]')];
    expect(fields.map(f => f.value)).toEqual(['', '', '']);
    expect((screen.getByRole('button', { name: 'Submit Reschedule' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(fields[1], { target: { value: '14:00' } });
    fireEvent.change(fields[2], { target: { value: '13:00' } });
    expect(screen.getByRole('alert').textContent).toContain('End time must be after start time');
  });

  it('opens the admin notification link and confirms an accepted proposal without editing its time', async () => {
    const accepted = booking({ status: 'PENDING_ADMIN_CONFIRMATION', scheduleProposal: {
      id: 'offer-1', trainerId, date, startTime: '18:30', endTime: '19:30', timeZone: 'Asia/Kolkata', applicantFee: 1600, applicantCurrency: 'INR', status: 'ACCEPTED',
    } });
    vi.mocked(bookingsApi.adminListBookings).mockResolvedValue({ items: [accepted], meta });
    vi.mocked(bookingsApi.adminGetBookingDetail).mockResolvedValue(accepted);
    vi.mocked(bookingsApi.adminListAllotmentCandidates).mockResolvedValue([{ id: trainerId, fullName: 'Priya' }]);
    vi.mocked(bookingsApi.adminGetOccupiedSchedule).mockResolvedValue({ trainerId, date, timeZone: 'Asia/Kolkata', occupied: [] });
    vi.mocked(bookingsApi.adminConfirmBooking).mockResolvedValue({ ...accepted, status: 'CONFIRMED' });
    mount(<AdminBookingsPage />, `/admin/bookings?bookingId=${id}`);
    await screen.findByText(/Accepted: 2030-12-22/);
    await screen.findByRole('option', { name: 'Priya (Requested)' });
    expect(bookingsApi.adminListAllotmentCandidates).toHaveBeenCalledWith(id);
    fireEvent.click(screen.getByRole('button', { name: 'Finalize & Confirm Booking' }));
    await waitFor(() => expect(bookingsApi.adminConfirmBooking).toHaveBeenCalledOnce());
    expect(vi.mocked(bookingsApi.adminConfirmBooking).mock.calls[0][1]).toMatchObject({
      confirmedDate: undefined, confirmedStartTime: undefined, confirmedEndTime: undefined,
    });
  });

  it('does not present a separate trainer approval for a coordinated assignment', async () => {
    const assigned = booking({ status: 'ASSIGNED_TO_TRAINER' });
    vi.mocked(bookingsApi.trainerListBookings).mockResolvedValue({ items: [assigned], meta });
    vi.mocked(bookingsApi.trainerGetBookingDetail).mockResolvedValue(assigned);
    mount(<TrainerBookingsPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'View Booking' }));
    await screen.findByText(/There is nothing to approve/);
    expect(screen.queryByRole('button', { name: 'Inspect & Respond' })).toBeNull();
  });

  it('shows the confirmed time and meeting link in the trainer sessions dashboard', async () => {
    const confirmed = booking({
      status: 'CONFIRMED', confirmedDate: date, confirmedStartTime: '18:30', confirmedEndTime: '19:30',
      meetingLinkOrVenue: 'https://example.test/meet/react',
    });
    vi.mocked(bookingsApi.trainerListSessions).mockResolvedValue({ items: [confirmed], meta });
    mount(<TrainerSessionsPage />);
    await screen.findByText('18:30–19:30 (Asia/Kolkata)');
    expect(screen.getByRole('link', { name: 'Open meeting link' }).getAttribute('href')).toBe('https://example.test/meet/react');
  });
});
