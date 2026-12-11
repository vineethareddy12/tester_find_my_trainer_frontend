import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Calendar, CheckCircle2, MapPin, ShieldCheck, Users, XCircle } from 'lucide-react';
import {
  Badge,
  Button,
  Drawer,
  EmptyState,
  ErrorState,
  Input,
  LoadingSkeleton,
  PageHeader,
  Tabs,
  Textarea,
} from '../../../shared/components';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { getApiErrorMessage } from '../../../shared/services/apiClient';
import {
  SHORTLIST_STATUS_LABELS,
  TrainerCorporateInquiryDto,
  corporateApi,
} from '../../corporate/services/corporateApi';

const INQUIRY_TABS = [
  { value: 'ALL', label: 'All Inquiries' },
  { value: 'INQUIRY_SENT', label: 'Awaiting Response' },
  { value: 'TRAINER_AVAILABLE', label: 'Available' },
  { value: 'TRAINER_DECLINED', label: 'Declined' },
  { value: 'SELECTED', label: 'Finalized Cohort' },
];

export const TrainerCorporateInquiriesPage: React.FC = () => {
  const showToast = useToastStore((s) => s.showToast);
  const queryClient = useQueryClient();

  const [statusTab, setStatusTab] = useState('ALL');
  const [activeInquiry, setActiveInquiry] = useState<TrainerCorporateInquiryDto | null>(null);
  const [available, setAvailable] = useState(true);
  const [proposedFee, setProposedFee] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [responseNote, setResponseNote] = useState('');

  const inquiriesQuery = useQuery({
    queryKey: ['trainer', 'corporate-inquiries', statusTab],
    queryFn: () =>
      corporateApi.listTrainerInquiries({
        page: 1,
        limit: 50,
        status: statusTab === 'ALL' ? undefined : statusTab,
      }),
  });

  const respondMutation = useMutation({
    mutationFn: () => {
      if (!activeInquiry) throw new Error('No inquiry selected');
      return corporateApi.respondToTrainerInquiry(activeInquiry.shortlistId, {
        available,
        trainerProposedFee: proposedFee.trim() ? Number(proposedFee) : undefined,
        currency: currency.trim().toUpperCase() || 'INR',
        responseNote: responseNote.trim() || undefined,
      });
    },
    onSuccess: (updated) => {
      showToast(`Corporate availability response sent for ${updated.referenceCode}`, 'success');
      setActiveInquiry(updated);
      queryClient.invalidateQueries({ queryKey: ['trainer', 'corporate-inquiries'] });
    },
    onError: (err) => {
      showToast(getApiErrorMessage(err), 'error');
    },
  });

  const openRespondDrawer = (inq: TrainerCorporateInquiryDto) => {
    setActiveInquiry(inq);
    setAvailable(inq.shortlistStatus !== 'TRAINER_DECLINED');
    setProposedFee(inq.trainerProposedFee !== null ? String(inq.trainerProposedFee) : '');
    setCurrency(inq.currency || 'INR');
    setResponseNote(inq.trainerResponseNote || '');
  };

  const inquiries = inquiriesQuery.data?.items ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Corporate Training Inquiries"
        description="Respond to Admin-shortlisted enterprise cohort inquiries, confirm your schedule availability, and submit your proposed trainer fee."
      />

      <div className="rounded-control border border-brand-border bg-brand-light px-4 py-3 text-xs text-brand-text flex items-start gap-2.5">
        <ShieldCheck className="h-4 w-4 text-brand-primary shrink-0 mt-0.5" />
        <span>
          Corporate client contacts and commercial proposals remain Admin-managed. Submit your delivery availability and expected trainer fee directly to Admin here.
        </span>
      </div>

      <Tabs items={INQUIRY_TABS} value={statusTab} onChange={setStatusTab} />

      {inquiriesQuery.isLoading ? (
        <LoadingSkeleton rows={4} />
      ) : inquiriesQuery.isError ? (
        <ErrorState
          title="Could not load corporate inquiries"
          message={getApiErrorMessage(inquiriesQuery.error)}
          onRetry={() => inquiriesQuery.refetch()}
        />
      ) : inquiries.length === 0 ? (
        <EmptyState
          title="No shortlisted corporate inquiries"
          description="When Admin shortlists your profile for an enterprise training cohort, it will appear here for availability & fee confirmation."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {inquiries.map((inq) => {
            const st = SHORTLIST_STATUS_LABELS[inq.shortlistStatus];
            return (
              <div
                key={inq.shortlistId}
                className="rounded-card border border-brand-border bg-white p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2 flex-wrap">
                    <div>
                      <p className="text-xs font-semibold text-brand-primary">{inq.referenceCode}</p>
                      <h3 className="text-base font-semibold text-brand-text mt-0.5">
                        {inq.technologyScope}
                      </h3>
                      <p className="text-xs text-brand-muted flex items-center gap-1 mt-0.5">
                        <Building2 className="h-3.5 w-3.5 text-brand-primary" />
                        {inq.organizationSectorLabel}
                      </p>
                    </div>
                    <Badge variant={st.variant}>{st.label}</Badge>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-brand-muted">
                    <div className="flex items-center gap-1.5">
                      <Users className="h-4 w-4 text-brand-primary shrink-0" />
                      <span>{inq.participantCount} Learners • {inq.deliveryMode}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-brand-primary shrink-0" />
                      <span>
                        {inq.preferredStartDate} ({inq.preferredStartTime}–{inq.preferredEndTime})
                      </span>
                    </div>
                    {inq.locationCity && (
                      <div className="flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-brand-primary shrink-0" />
                        <span>{inq.locationCity}</span>
                      </div>
                    )}
                  </div>

                  {inq.trainerProposedFee !== null && (
                    <p className="text-xs font-medium text-brand-primary bg-brand-light rounded-control px-3 py-1.5">
                      Your Submitted Fee: {inq.currency} {inq.trainerProposedFee.toLocaleString()}
                    </p>
                  )}
                </div>

                <div className="pt-2 border-t border-brand-border flex items-center justify-end">
                  <Button variant="outline" size="sm" onClick={() => openRespondDrawer(inq)}>
                    {inq.shortlistStatus === 'SELECTED' ? 'View Finalized Details' : 'Respond to Admin'}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Drawer
        open={Boolean(activeInquiry)}
        onClose={() => setActiveInquiry(null)}
        title={activeInquiry ? `Inquiry ${activeInquiry.referenceCode}` : 'Corporate Inquiry'}
        subtitle={activeInquiry?.technologyScope}
      >
        {activeInquiry && (
          <div className="space-y-5">
            <div className="rounded-control border border-brand-border bg-brand-light p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-brand-text">Cohort Summary</span>
                <Badge variant={SHORTLIST_STATUS_LABELS[activeInquiry.shortlistStatus].variant}>
                  {SHORTLIST_STATUS_LABELS[activeInquiry.shortlistStatus].label}
                </Badge>
              </div>
              <p className="text-brand-text">{activeInquiry.organizationSectorLabel}</p>
              <p className="text-brand-muted">
                Schedule: {activeInquiry.preferredStartDate}
                {activeInquiry.preferredEndDate ? ` to ${activeInquiry.preferredEndDate}` : ''} •{' '}
                {activeInquiry.preferredStartTime}–{activeInquiry.preferredEndTime} ({activeInquiry.applicantTimezone})
              </p>
              {activeInquiry.durationHours && (
                <p className="text-brand-muted">Estimated Hours: {activeInquiry.durationHours} hrs</p>
              )}
              {activeInquiry.trainingObjectives && (
                <p className="text-brand-text pt-1">
                  <strong>Objectives:</strong> {activeInquiry.trainingObjectives}
                </p>
              )}
              {activeInquiry.inquiryNotes && (
                <p className="text-brand-text pt-1">
                  <strong>Admin Shortlist Note:</strong> {activeInquiry.inquiryNotes}
                </p>
              )}
            </div>

            {activeInquiry.shortlistStatus !== 'SELECTED' && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-brand-text">
                    Availability Status
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <Button
                      type="button"
                      variant={available ? 'primary' : 'outline'}
                      onClick={() => setAvailable(true)}
                      className="w-full"
                    >
                      <CheckCircle2 className="h-4 w-4 mr-1.5" />
                      Available for Cohort
                    </Button>
                    <Button
                      type="button"
                      variant={!available ? 'danger' : 'outline'}
                      onClick={() => setAvailable(false)}
                      className="w-full"
                    >
                      <XCircle className="h-4 w-4 mr-1.5" />
                      Unavailable / Decline
                    </Button>
                  </div>
                </div>

                {available && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <Input
                        label="Proposed Trainer Fee (Your Payout)"
                        type="number"
                        min={0}
                        value={proposedFee}
                        onChange={(e) => setProposedFee(e.target.value)}
                        placeholder="e.g., 120000"
                      />
                    </div>
                    <Input
                      label="Currency"
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                      maxLength={6}
                    />
                  </div>
                )}

                <Textarea
                  label="Notes for Admin (Prerequisites, Lab Setup, Alternate Times)"
                  rows={3}
                  value={responseNote}
                  onChange={(e) => setResponseNote(e.target.value)}
                  placeholder="Share schedule notes, course customization thoughts, or prerequisites..."
                />

                <Button
                  className="w-full"
                  loading={respondMutation.isPending}
                  onClick={() => respondMutation.mutate()}
                >
                  Send Corporate Response to Admin
                </Button>
              </div>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
};
