import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Lock, MessageSquare, Send } from 'lucide-react';
import { Button, Textarea } from '../../../shared/components';
import { getApiErrorMessage } from '../../../shared/services/apiClient';
import { bookingsApi } from '../services/bookingsApi';

export interface BookingCoordinatorChatProps {
  bookingId: string;
  role: 'APPLICANT' | 'TRAINER';
}

export const BookingCoordinatorChat: React.FC<BookingCoordinatorChatProps> = ({
  bookingId,
  role,
}) => {
  const queryClient = useQueryClient();
  const [messageText, setMessageText] = useState('');
  const [sendError, setSendError] = useState<string | null>(null);

  const queryKey = ['booking-coordinator-messages', role, bookingId];

  const { data: messages = [], isLoading } = useQuery({
    queryKey,
    queryFn: () =>
      role === 'APPLICANT'
        ? bookingsApi.listApplicantMessages(bookingId)
        : bookingsApi.listTrainerMessages(bookingId),
    refetchInterval: 10000,
  });

  const sendMutation = useMutation({
    mutationFn: () =>
      role === 'APPLICANT'
        ? bookingsApi.sendApplicantMessage(bookingId, messageText.trim())
        : bookingsApi.sendTrainerMessage(bookingId, messageText.trim()),
    onSuccess: () => {
      setMessageText('');
      setSendError(null);
      queryClient.invalidateQueries({ queryKey });
    },
    onError: (err) => setSendError(getApiErrorMessage(err, 'Unable to send message.')),
  });

  return (
    <div className="rounded-[8px] border border-brand-border bg-white p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-sm font-semibold text-brand-text flex items-center gap-1.5">
          <MessageSquare className="h-4 w-4 text-brand-primary" />
          Messages with Operations Coordinator
        </h4>
        <span className="inline-flex items-center gap-1 text-[11px] text-brand-muted">
          <Lock className="h-3 w-3" /> Admin Managed
        </span>
      </div>

      <p className="text-[11px] text-brand-muted bg-brand-light/50 rounded px-2.5 py-1.5 border border-brand-border">
        All messages pass through Admin Operations. Do not share personal phone numbers, emails, or external links.
      </p>

      <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
        {isLoading ? (
          <p className="text-xs text-brand-muted">Loading coordinator thread...</p>
        ) : messages.length === 0 ? (
          <p className="text-xs text-brand-muted py-2">
            No messages yet. Ask Admin Operations about session prerequisites, timings, or coordination.
          </p>
        ) : (
          messages.map((m) => {
            const isOwn = m.senderRole === role;
            return (
              <div
                key={m.id}
                className={`rounded-[8px] px-3 py-2 text-xs space-y-0.5 ${
                  isOwn
                    ? 'bg-brand-primary text-white ml-6'
                    : 'bg-brand-light text-brand-text border border-brand-border mr-6'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[10px] opacity-85">
                  <span className="font-semibold">{m.senderLabel}</span>
                  <span className="tabular-nums">{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <p className="whitespace-pre-line leading-relaxed">{m.body}</p>
              </div>
            );
          })
        )}
      </div>

      {sendError && (
        <div className="rounded bg-red-50 border border-red-200 px-2.5 py-1.5 text-[11px] text-red-800">
          {sendError}
        </div>
      )}

      <div className="space-y-2 pt-1 border-t border-brand-border">
        <Textarea
          rows={2}
          value={messageText}
          onChange={(e) => setMessageText(e.target.value)}
          placeholder="Write a message to Admin Operations..."
        />
        <Button
          size="sm"
          fullWidth
          loading={sendMutation.isPending}
          disabled={!messageText.trim() || sendMutation.isPending}
          icon={<Send className="h-3.5 w-3.5" />}
          onClick={() => sendMutation.mutate()}
        >
          Send to Coordinator
        </Button>
      </div>
    </div>
  );
};
