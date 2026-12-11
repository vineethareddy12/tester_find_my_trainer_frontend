import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeftRight, Forward, MessageSquare, Send } from 'lucide-react';
import { Button, Textarea } from '../../../shared/components';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { getApiErrorMessage } from '../../../shared/services/apiClient';
import { bookingsApi, BookingMessageDto } from '../../bookings/services/bookingsApi';

export interface AdminBookingRelayPanelProps {
  bookingId: string;
  hasAssignedTrainer: boolean;
  guestBooking?: boolean;
}

export const AdminBookingRelayPanel: React.FC<AdminBookingRelayPanelProps> = ({
  bookingId,
  hasAssignedTrainer,
  guestBooking = false,
}) => {
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.showToast);

  const [activeChannel, setActiveChannel] = useState<'APPLICANT_ADMIN' | 'TRAINER_ADMIN'> (guestBooking ? 'TRAINER_ADMIN' : 'APPLICANT_ADMIN');
  const [composerText, setComposerText] = useState('');
  const [relaySourceId, setRelaySourceId] = useState<string | undefined>(undefined);
  const [relayError, setRelayError] = useState<string | null>(null);

  const queryKey = ['admin-booking-messages', bookingId];
  const { data, isLoading } = useQuery({
    queryKey,
    queryFn: () => bookingsApi.adminListMessages(bookingId),
    refetchInterval: 10000,
  });

  const sendMutation = useMutation({
    mutationFn: () =>
      relaySourceId
        ? bookingsApi.adminRelayMessage(bookingId, {
            sourceMessageId: relaySourceId,
            targetChannel: activeChannel,
            body: composerText.trim(),
          })
        : bookingsApi.adminSendMessage(bookingId, {
            channel: activeChannel,
            body: composerText.trim(),
          }),
    onSuccess: () => {
      setComposerText('');
      setRelaySourceId(undefined);
      setRelayError(null);
      queryClient.invalidateQueries({ queryKey });
      showToast(
        activeChannel === 'APPLICANT_ADMIN'
          ? 'Message sent to Applicant'
          : 'Message sent to Trainer',
        'success',
      );
    },
    onError: (err) => setRelayError(getApiErrorMessage(err, 'Unable to send coordinator message.')),
  });

  const currentMessages: BookingMessageDto[] =
    activeChannel === 'APPLICANT_ADMIN'
      ? data?.applicantChannel ?? []
      : data?.trainerChannel ?? [];

  const handleRelayToOpposite = (msg: BookingMessageDto) => {
    const target: 'APPLICANT_ADMIN' | 'TRAINER_ADMIN' =
      msg.channel === 'APPLICANT_ADMIN' ? 'TRAINER_ADMIN' : 'APPLICANT_ADMIN';
    setActiveChannel(target);
    setRelaySourceId(msg.id);
    setComposerText(`[Coordinator Relay] ${msg.body}`);
    setRelayError(null);
  };

  return (
    <div className="rounded-[8px] border border-brand-border p-4 space-y-3 bg-white">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-sm font-semibold text-brand-text flex items-center gap-1.5">
          <ArrowLeftRight className="h-4 w-4 text-brand-primary" />
          Admin-Mediated Message Relay
        </h4>
      </div>

      <p className="text-[11px] text-brand-muted">
        {guestBooking ? 'This guest has no portal chat. Use their contact details for follow-up; only the trainer thread is available here.' : 'Applicant and Trainer communicate only with Admin. Switch channels below or relay approved updates across sides.'}
      </p>

      <div className="grid grid-cols-2 gap-2">
        {!guestBooking && <button
          type="button"
          onClick={() => {
            setActiveChannel('APPLICANT_ADMIN');
            setRelaySourceId(undefined);
          }}
          className={`px-3 py-2 rounded-control text-xs font-semibold border transition-colors ${
            activeChannel === 'APPLICANT_ADMIN'
              ? 'bg-brand-primary text-white border-brand-primary'
              : 'bg-brand-light/40 text-brand-text border-brand-border hover:bg-brand-light'
          }`}
        >
          Applicant ↔ Admin ({data?.applicantChannel.length ?? 0})
        </button>}
        <button
          type="button"
          onClick={() => {
            setActiveChannel('TRAINER_ADMIN');
            setRelaySourceId(undefined);
          }}
          className={`px-3 py-2 rounded-control text-xs font-semibold border transition-colors ${
            activeChannel === 'TRAINER_ADMIN'
              ? 'bg-brand-primary text-white border-brand-primary'
              : 'bg-brand-light/40 text-brand-text border-brand-border hover:bg-brand-light'
          }`}
        >
          Trainer ↔ Admin ({data?.trainerChannel.length ?? 0})
        </button>
      </div>

      <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
        {isLoading ? (
          <p className="text-xs text-brand-muted">Loading messages...</p>
        ) : currentMessages.length === 0 ? (
          <div className="text-xs text-brand-muted py-3 flex items-center gap-2">
            <MessageSquare className="h-4 w-4 opacity-60" />
            <span>No messages on this channel yet.</span>
          </div>
        ) : (
          currentMessages.map((msg) => {
            const isAdminSender = msg.senderRole === 'ADMIN';
            return (
              <div
                key={msg.id}
                className={`rounded-[8px] px-3 py-2 text-xs space-y-1 ${
                  isAdminSender
                    ? 'bg-brand-light/70 border border-brand-border ml-4'
                    : 'bg-white border border-brand-border mr-4'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[10px] text-brand-muted">
                  <span className="font-semibold text-brand-text">{msg.senderLabel}</span>
                  <span className="tabular-nums">
                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="text-brand-text whitespace-pre-line">{msg.body}</p>
                {!guestBooking && !isAdminSender && (msg.channel === 'TRAINER_ADMIN' || hasAssignedTrainer) && (
                  <button
                    type="button"
                    onClick={() => handleRelayToOpposite(msg)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-primary hover:underline pt-0.5"
                  >
                    <Forward className="h-3 w-3" />
                    Relay to {msg.channel === 'APPLICANT_ADMIN' ? 'Trainer' : 'Applicant'}
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>

      {relayError && (
        <div className="rounded bg-red-50 border border-red-200 px-2.5 py-1.5 text-[11px] text-red-800">
          {relayError}
        </div>
      )}

      <div className="space-y-2 pt-2 border-t border-brand-border">
        <Textarea
          label={
            relaySourceId
              ? `Relay Message to ${activeChannel === 'APPLICANT_ADMIN' ? 'Applicant' : 'Trainer'} (Review & Edit Before Sending)`
              : `Send Update to ${activeChannel === 'APPLICANT_ADMIN' ? 'Applicant' : 'Trainer'}`
          }
          rows={2}
          value={composerText}
          onChange={(e) => setComposerText(e.target.value)}
          placeholder={
            activeChannel === 'TRAINER_ADMIN' && !hasAssignedTrainer
              ? 'Assign a trainer first before messaging the trainer...'
              : 'Write coordination update...'
          }
        />
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            fullWidth
            loading={sendMutation.isPending}
            disabled={
              !composerText.trim() ||
              sendMutation.isPending ||
              (activeChannel === 'TRAINER_ADMIN' && !hasAssignedTrainer)
            }
            icon={<Send className="h-3.5 w-3.5" />}
            onClick={() => sendMutation.mutate()}
          >
            {relaySourceId
              ? `Relay to ${activeChannel === 'APPLICANT_ADMIN' ? 'Applicant' : 'Trainer'}`
              : `Send to ${activeChannel === 'APPLICANT_ADMIN' ? 'Applicant' : 'Trainer'}`}
          </Button>
          {relaySourceId && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setRelaySourceId(undefined);
                setComposerText('');
              }}
            >
              Clear
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
