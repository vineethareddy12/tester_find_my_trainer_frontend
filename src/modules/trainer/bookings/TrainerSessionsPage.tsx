import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Calendar, Clock, MapPin, MessageSquare, Users } from 'lucide-react';
import {
  Badge,
  Button,
  Drawer,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  PageHeader,
  Pagination,
  StatusBadge,
  Tabs,
} from '../../../shared/components';
import { getApiErrorMessage } from '../../../shared/services/apiClient';
import { formatCurrency } from '../../../shared/utils/formatters';
import { BookingCoordinatorChat } from '../../bookings/components/BookingCoordinatorChat';
import { bookingsApi, BookingSummaryDto } from '../../bookings/services/bookingsApi';

function meetingUrl(value?: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

export const TrainerSessionsPage: React.FC = () => {
  const [tab, setTab] = useState<'UPCOMING_CONFIRMED' | 'COMPLETED' | 'CANCELLED' | 'ALL'>('UPCOMING_CONFIRMED');
  const [page, setPage] = useState(1);
  const [selectedSession, setSelectedSession] = useState<BookingSummaryDto | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['trainer-sessions', { tab, page }],
    queryFn: () => bookingsApi.trainerListSessions({ tab, page, limit: 12 }),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Confirmed Sessions"
        description="Your confirmed dates, times, and meeting details. No trainer approval is required for an admin-coordinated session."
        breadcrumbs={[{ label: 'Trainer', to: '/trainer/dashboard' }, { label: 'My Sessions' }]}
      />

      <Tabs
        value={tab}
        onChange={(v) => {
          setTab(v as typeof tab);
          setPage(1);
        }}
        items={[
          { value: 'UPCOMING_CONFIRMED', label: 'Upcoming Confirmed' },
          { value: 'COMPLETED', label: 'Completed' },
          { value: 'CANCELLED', label: 'Cancelled' },
          { value: 'ALL', label: 'All Sessions' },
        ]}
      />

      {isLoading ? (
        <LoadingSkeleton variant="card" rows={4} />
      ) : isError ? (
        <ErrorState message={getApiErrorMessage(error)} onRetry={() => refetch()} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          title="No training sessions in this view"
          description="Admin-confirmed training sessions will appear here with confirmed timings and delivery details."
        />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.items.map((session) => (
              <div
                key={session.id}
                className="rounded-card border border-brand-border bg-white p-5 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-brand-primary tabular-nums">
                      {session.bookingNumber}
                    </span>
                    <StatusBadge status={session.status} />
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-brand-text">
                      {session.offeringTitle || session.skillName}
                    </h3>
                    <p className="text-xs text-brand-muted mt-0.5">
                      {session.trainingType.replace(/_/g, ' ')} • Admin Coordinated Session
                    </p>
                    <p className="text-xs font-medium text-brand-text mt-1 tabular-nums">
                      Trainer Payout (Given by Admin):{' '}
                      <strong className="text-[#15803D]">
                        {session.trainerPayoutFee !== null
                          ? formatCurrency(
                              session.trainerPayoutFee,
                              session.trainerPayoutCurrency || 'INR',
                            )
                          : 'Pending Allocation'}
                      </strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-3 text-xs text-brand-muted">
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Calendar className="h-3.5 w-3.5 text-brand-primary" />
                      {session.confirmedDate || session.preferredDate || 'No confirmed date'}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="h-3.5 w-3.5 text-brand-primary" />
                      {(session.confirmedStartTime || session.preferredStartTime) && (session.confirmedEndTime || session.preferredEndTime)
                        ? `${session.confirmedStartTime || session.preferredStartTime}–${session.confirmedEndTime || session.preferredEndTime} (${session.timeZone})`
                        : 'No confirmed time'}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Users className="h-3.5 w-3.5 text-brand-primary" />
                      {session.learnersCount} seat{session.learnersCount > 1 ? 's' : ''}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-brand-border text-xs">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <Badge variant="neutral">{session.trainingMode}</Badge>
                    {session.meetingLinkOrVenue && (
                      <span className="inline-flex items-center gap-1 text-brand-text truncate">
                        <MapPin className="h-3.5 w-3.5 text-brand-primary shrink-0" />
                        {session.status === 'CONFIRMED' && meetingUrl(session.meetingLinkOrVenue) ? (
                          <a className="font-medium text-brand-primary underline" href={meetingUrl(session.meetingLinkOrVenue)!}
                            target="_blank" rel="noreferrer">Open meeting link</a>
                        ) : session.meetingLinkOrVenue}
                      </span>
                    )}
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    icon={<MessageSquare className="h-3.5 w-3.5" />}
                    onClick={() => setSelectedSession(session)}
                  >
                    Coordinator Chat
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <Pagination
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            totalItems={data.meta.total}
            onPageChange={setPage}
          />
        </div>
      )}

      <Drawer
        open={Boolean(selectedSession)}
        onClose={() => setSelectedSession(null)}
        title={selectedSession ? `Session ${selectedSession.bookingNumber}` : 'Coordinator Chat'}
        subtitle={
          selectedSession
            ? `${selectedSession.offeringTitle || selectedSession.skillName} • ${selectedSession.confirmedDate || selectedSession.preferredDate || 'No confirmed date'}`
            : undefined
        }
      >
        {selectedSession && (
          <div className="space-y-4">
            <div className="rounded-[8px] border border-brand-border bg-brand-light/40 p-3.5 text-xs space-y-1">
              <p>
                <span className="text-brand-muted">Mode:</span>{' '}
                <strong>{selectedSession.trainingMode}</strong> • {selectedSession.learnersCount} seats
              </p>
              {selectedSession.meetingLinkOrVenue && (
                <p>
                  <span className="text-brand-muted">Venue / Link:</span>{' '}
                  <strong>{selectedSession.meetingLinkOrVenue}</strong>
                </p>
              )}
            </div>
            <BookingCoordinatorChat bookingId={selectedSession.id} role="TRAINER" />
          </div>
        )}
      </Drawer>
    </div>
  );
};
