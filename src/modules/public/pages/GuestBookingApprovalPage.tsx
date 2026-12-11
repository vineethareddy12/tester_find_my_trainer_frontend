import React, { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Button } from '../../../shared/components';
import { apiClient, getApiErrorMessage } from '../../../shared/services/apiClient';
import { ApiSuccessResponse } from '../../../shared/types/api.types';
import { formatCurrency } from '../../../shared/utils/formatters';

interface Offer {
  bookingNumber: string; trainer: string; skill: string; mode: string; learners: number;
  date: string; startTime: string; endTime: string; timeZone: string;
  fee: number; currency: string; proposalId: string;
}

export const GuestBookingApprovalPage: React.FC = () => {
  const [token] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('token') ?? '');
  useEffect(() => {
    if (window.location.hash) window.history.replaceState(window.history.state, '', window.location.pathname);
  }, []);
  const valid = /^[a-f0-9]{64}$/.test(token);
  const offer = useQuery({
    // No secret in React Query's key or a GET URL.
    queryKey: ['current-guest-booking-offer'], enabled: valid, retry: false, gcTime: 0, staleTime: 0,
    queryFn: async () => (await apiClient.post<ApiSuccessResponse<Offer>>('/guest-bookings/offer', { token })).data.data,
  });
  const decision = useMutation({
    mutationFn: async (accepted: boolean) => (await apiClient.post<ApiSuccessResponse<{ accepted: boolean }>>(
      '/guest-bookings/decision', { token, proposalId: offer.data!.proposalId, accepted },
    )).data.data,
  });
  const data = offer.data;
  return (
    <main className="fmt-auth min-h-screen p-5 sm:py-14">
      <section className="mx-auto max-w-xl fmt-auth-card rounded-card border border-brand-border bg-white p-6 space-y-4">
        <span className="fmt-logo"><img src="/find-my-trainer-blue.png" width="2172" height="724" alt="Find MY Trainer" /></span>
        <h1 className="text-2xl font-bold tracking-tight text-brand-text">Review your booking offer</h1>
        {decision.data ? (
          <p role="status">{decision.data.accepted
            ? 'Time and fee accepted. The coordinator will send final confirmation. Nothing has been charged.'
            : 'Your request for a different proposal was sent to the coordinator.'}</p>
        ) : !valid || offer.isError ? (
          <p role="alert">This link is missing, expired, or no longer current. Ask the coordinator for a new link.</p>
        ) : !data ? <p role="status">Loading your current offer…</p> : (
          <>
            <dl className="space-y-2 text-sm">
              <div><dt className="font-semibold">Booking</dt><dd>{data.bookingNumber} · {data.skill} · {data.trainer}</dd></div>
              <div><dt className="font-semibold">Time</dt><dd>{data.date} · {data.startTime}–{data.endTime} ({data.timeZone})</dd></div>
              <div><dt className="font-semibold">Training</dt><dd>{data.mode === 'ONLINE' ? 'Online' : 'Offline'} · {data.learners} learner(s)</dd></div>
              <div><dt className="font-semibold">Total session fee</dt><dd>{formatCurrency(data.fee, data.currency, 2)}</dd></div>
            </dl>
            <div className="flex flex-wrap gap-2">
              <Button loading={decision.isPending} onClick={() => decision.mutate(true)}>Accept Time and Fee</Button>
              <Button variant="outline" disabled={decision.isPending} onClick={() => decision.mutate(false)}>Ask for a Change</Button>
            </div>
            {decision.isError && <p role="alert" className="text-sm text-red-800">{getApiErrorMessage(decision.error)}</p>}
          </>
        )}
      </section>
    </main>
  );
};
