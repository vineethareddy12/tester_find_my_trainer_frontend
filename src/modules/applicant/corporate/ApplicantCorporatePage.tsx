import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  Calendar,
  CheckCircle2,
  FileText,
  MapPin,
  Plus,
  Users,
  XCircle,
} from 'lucide-react';
import {
  Badge,
  Button,
  ConfirmDialog,
  Drawer,
  EmptyState,
  ErrorState,
  Input,
  LoadingSkeleton,
  Modal,
  PageHeader,
  Select,
  Tabs,
  Textarea,
} from '../../../shared/components';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { getApiErrorMessage } from '../../../shared/services/apiClient';
import { useAuthStore } from '../../../shared/stores/authStore';
import {
  CORPORATE_STATUS_LABELS,
  CorporateDeliveryMode,
  CorporateQuotationDto,
  CorporateRequestSummaryDto,
  QUOTATION_STATUS_LABELS,
  corporateApi,
} from '../../corporate/services/corporateApi';

const STATUS_TABS = [
  { value: 'ALL', label: 'All' },
  { value: 'SUBMITTED', label: 'Submitted' },
  { value: 'SHORTLISTING', label: 'Shortlisting' },
  { value: 'QUOTED', label: 'Quotation Sent' },
  { value: 'PROPOSAL_ACCEPTED', label: 'Proposal Accepted' },
  { value: 'BOOKING_CONFIRMED', label: 'Confirmed' },
];

const DELIVERY_MODE_OPTIONS = [
  { value: 'ONLINE', label: 'Online Live Cohort' },
  { value: 'ONSITE', label: 'On-Site at Company Premises' },
  { value: 'HYBRID', label: 'Hybrid (Online + On-Site)' },
];

const formatMoney = (amount: number, currency = 'INR') =>
  `${currency} ${amount.toLocaleString()}`;

export const ApplicantCorporatePage: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const showToast = useToastStore((s) => s.showToast);
  const queryClient = useQueryClient();

  const [statusTab, setStatusTab] = useState('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [decisionRemarks, setDecisionRemarks] = useState('');
  const [pendingDecision, setPendingDecision] = useState<{
    quoteId: string;
    quotationNumber: string;
    decision: 'ACCEPT' | 'DECLINE';
  } | null>(null);

  const [form, setForm] = useState({
    companyName: '',
    contactPersonName: user?.fullName || '',
    contactEmail: user?.email || '',
    contactPhone: '',
    gstOrTaxId: '',
    billingAddress: '',
    technologyScope: '',
    trainingObjectives: '',
    participantCount: '15',
    deliveryMode: 'ONLINE' as CorporateDeliveryMode,
    preferredStartDate: '',
    preferredEndDate: '',
    preferredStartTime: '09:30',
    preferredEndTime: '17:30',
    applicantTimezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
    durationHours: '24',
    durationDays: '3',
    locationCity: '',
    locationVenue: '',
  });

  const requestsQuery = useQuery({
    queryKey: ['applicant', 'corporate-requests', statusTab],
    queryFn: () =>
      corporateApi.listApplicantRequests({
        page: 1,
        limit: 50,
        status: statusTab === 'ALL' ? undefined : statusTab,
      }),
  });

  const detailQuery = useQuery({
    queryKey: ['applicant', 'corporate-request', selectedId],
    enabled: Boolean(selectedId),
    queryFn: () => corporateApi.getApplicantRequestDetail(selectedId!),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      corporateApi.createRequest({
        companyName: form.companyName.trim(),
        contactPersonName: form.contactPersonName.trim(),
        contactEmail: form.contactEmail.trim(),
        contactPhone: form.contactPhone.trim(),
        gstOrTaxId: form.gstOrTaxId.trim() || undefined,
        billingAddress: form.billingAddress.trim() || undefined,
        technologyScope: form.technologyScope.trim(),
        trainingObjectives: form.trainingObjectives.trim() || undefined,
        participantCount: Number(form.participantCount) || 10,
        deliveryMode: form.deliveryMode,
        preferredStartDate: form.preferredStartDate,
        preferredEndDate: form.preferredEndDate || undefined,
        preferredStartTime: form.preferredStartTime,
        preferredEndTime: form.preferredEndTime,
        applicantTimezone: form.applicantTimezone.trim() || 'Asia/Kolkata',
        durationHours: form.durationHours ? Number(form.durationHours) : undefined,
        durationDays: form.durationDays ? Number(form.durationDays) : undefined,
        locationCity: form.locationCity.trim() || undefined,
        locationVenue: form.locationVenue.trim() || undefined,
      }),
    onSuccess: (created) => {
      showToast(`Corporate request ${created.referenceCode} submitted to Admin`, 'success');
      setFormOpen(false);
      setSelectedId(created.id);
      queryClient.invalidateQueries({ queryKey: ['applicant', 'corporate-requests'] });
    },
    onError: (err) => {
      showToast(getApiErrorMessage(err), 'error');
    },
  });

  const decideMutation = useMutation({
    mutationFn: ({ quoteId, decision }: { quoteId: string; decision: 'ACCEPT' | 'DECLINE' }) =>
      corporateApi.decideQuotation(quoteId, {
        decision,
        remarks: decisionRemarks.trim() || undefined,
      }),
    onSuccess: (qt) => {
      showToast(
        `Quotation ${qt.quotationNumber} ${qt.status === 'ACCEPTED' ? 'accepted' : 'declined'}`,
        'success',
      );
      setPendingDecision(null);
      setDecisionRemarks('');
      queryClient.invalidateQueries({ queryKey: ['applicant', 'corporate-requests'] });
      queryClient.invalidateQueries({ queryKey: ['applicant', 'corporate-request', selectedId] });
    },
    onError: (err) => {
      showToast(getApiErrorMessage(err), 'error');
    },
  });

  const requests = requestsQuery.data?.items ?? [];
  const detail = detailQuery.data;

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.companyName.trim() || !form.technologyScope.trim() || !form.preferredStartDate) {
      showToast('Please complete organization, technology scope, and start date', 'error');
      return;
    }
    createMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Corporate Training & Quotations"
        description="Submit enterprise training requirements, track shortlisted delivery readiness, and review official quotations from Admin."
        actions={
          <Button onClick={() => setFormOpen(true)} className="w-full sm:w-auto">
            <Plus className="h-4 w-4 mr-1.5" />
            New Corporate Inquiry
          </Button>
        }
      />

      <Tabs
        items={STATUS_TABS}
        value={statusTab}
        onChange={setStatusTab}
      />

      {requestsQuery.isLoading ? (
        <LoadingSkeleton rows={4} />
      ) : requestsQuery.isError ? (
        <ErrorState
          title="Could not load corporate requests"
          message={getApiErrorMessage(requestsQuery.error)}
          onRetry={() => requestsQuery.refetch()}
        />
      ) : requests.length === 0 ? (
        <EmptyState
          title="No corporate training requests yet"
          description="Submit your organization’s technology stack, learner count, and target schedule to receive curated trainer options and a formal quotation."
          action={
            <Button onClick={() => setFormOpen(true)}>Submit Corporate Inquiry</Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {requests.map((item: CorporateRequestSummaryDto) => {
            const st = CORPORATE_STATUS_LABELS[item.status];
            return (
              <div
                key={item.id}
                className="rounded-card border border-brand-border bg-white p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-brand-primary tracking-wide">
                        {item.referenceCode} • {item.companyName}
                      </p>
                      <h3 className="text-base font-semibold text-brand-text mt-0.5 break-words">
                        {item.technologyScope}
                      </h3>
                    </div>
                    <Badge variant={st.variant}>{st.label}</Badge>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-brand-muted">
                    <div className="flex items-center gap-1.5">
                      <Users className="h-4 w-4 text-brand-primary shrink-0" />
                      <span>{item.participantCount} Learners • {item.deliveryMode}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-brand-primary shrink-0" />
                      <span>
                        {item.preferredStartDate} ({item.preferredStartTime}–{item.preferredEndTime})
                      </span>
                    </div>
                    {item.locationCity && (
                      <div className="flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-brand-primary shrink-0" />
                        <span>{item.locationCity}</span>
                      </div>
                    )}
                    {item.bookingNumber && (
                      <div className="flex items-center gap-1.5 font-medium text-brand-primary">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>Booking {item.bookingNumber}</span>
                      </div>
                    )}
                  </div>

                  {item.latestQuotation && (
                    <div className="rounded-control border border-brand-border bg-brand-light px-3 py-2 flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-brand-text">
                        Latest Quote: {item.latestQuotation.quotationNumber}
                      </span>
                      <span className="font-semibold text-brand-primary">
                        {formatMoney(item.latestQuotation.totalAmount, item.latestQuotation.currency)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-brand-border flex items-center justify-between gap-2">
                  <span className="text-xs text-brand-muted">
                    {item.quotationCount} Quotation{item.quotationCount === 1 ? '' : 's'}
                  </span>
                  <Button variant="outline" size="sm" onClick={() => setSelectedId(item.id)}>
                    <FileText className="h-4 w-4 mr-1.5" />
                    Inspect &amp; Quotations
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* New Corporate Request Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Submit Corporate Training Inquiry"
        subtitle="Provide your team’s upskilling requirements. All trainer shortlisting and quotes are centrally managed by Admin."
        maxWidth="md"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setFormOpen(false)}
              disabled={createMutation.isPending}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmitForm}
              loading={createMutation.isPending}
              className="w-full sm:w-auto"
            >
              Submit Corporate Request
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmitForm} className="space-y-6">
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-brand-primary flex items-center gap-1.5">
              <Building2 className="h-4 w-4" />
              Organization Details
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Company / Organization Name"
                required
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                placeholder="e.g., Acme Engineering Pvt Ltd"
              />
              <Input
                label="Primary Contact Person"
                required
                value={form.contactPersonName}
                onChange={(e) => setForm({ ...form, contactPersonName: e.target.value })}
              />
              <Input
                label="Corporate Email"
                type="email"
                required
                value={form.contactEmail}
                onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
              />
              <Input
                label="Contact Phone"
                required
                value={form.contactPhone}
                onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                placeholder="+91 9876543210"
              />
              <Input
                label="GST / Tax ID (Optional)"
                value={form.gstOrTaxId}
                onChange={(e) => setForm({ ...form, gstOrTaxId: e.target.value })}
              />
              <Input
                label="Billing Address (Optional)"
                value={form.billingAddress}
                onChange={(e) => setForm({ ...form, billingAddress: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-3 border-t border-brand-border pt-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-brand-primary">
              Technology &amp; Training Scope
            </h4>
            <div className="space-y-3">
              <Input
                label="Target Technology Stack / Skills"
                required
                value={form.technologyScope}
                onChange={(e) => setForm({ ...form, technologyScope: e.target.value })}
                placeholder="e.g., Spring Boot Microservices, Kubernetes & CI/CD"
              />
              <Textarea
                label="Training Objectives & Cohort Background"
                rows={3}
                value={form.trainingObjectives}
                onChange={(e) => setForm({ ...form, trainingObjectives: e.target.value })}
                placeholder="Skill level, hands-on lab expectations, capstone goals..."
              />
            </div>
          </div>

          <div className="space-y-3 border-t border-brand-border pt-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-brand-primary">
              Team Size, Mode &amp; Schedule
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Participant Count"
                type="number"
                min={1}
                required
                value={form.participantCount}
                onChange={(e) => setForm({ ...form, participantCount: e.target.value })}
              />
              <Select
                label="Delivery Mode"
                value={form.deliveryMode}
                options={DELIVERY_MODE_OPTIONS}
                onChange={(e) =>
                  setForm({ ...form, deliveryMode: e.target.value as CorporateDeliveryMode })
                }
              />
              <Input
                label="Preferred Start Date"
                type="date"
                min={new Date().toISOString().split('T')[0]}
                required
                value={form.preferredStartDate}
                onChange={(e) => setForm({ ...form, preferredStartDate: e.target.value })}
              />
              <Input
                label="Preferred End Date (Optional)"
                type="date"
                min={new Date().toISOString().split('T')[0]}
                value={form.preferredEndDate}
                onChange={(e) => setForm({ ...form, preferredEndDate: e.target.value })}
              />
              <Input
                label="Daily Start Time"
                type="time"
                required
                value={form.preferredStartTime}
                onChange={(e) => setForm({ ...form, preferredStartTime: e.target.value })}
              />
              <Input
                label="Daily End Time"
                type="time"
                required
                value={form.preferredEndTime}
                onChange={(e) => setForm({ ...form, preferredEndTime: e.target.value })}
              />
              <Input
                label="Duration (Hours)"
                type="number"
                min={1}
                value={form.durationHours}
                onChange={(e) => setForm({ ...form, durationHours: e.target.value })}
              />
              <Input
                label="City / Office Location (On-Site/Hybrid)"
                value={form.locationCity}
                onChange={(e) => setForm({ ...form, locationCity: e.target.value })}
                placeholder="e.g., Hyderabad / Remote"
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* Corporate Request Detail & Quotation Review Drawer */}
      <Drawer
        open={Boolean(selectedId)}
        onClose={() => {
          setSelectedId(null);
          setDecisionRemarks('');
        }}
        title={detail ? `${detail.referenceCode} — ${detail.companyName}` : 'Corporate Request'}
        subtitle={detail ? detail.technologyScope : undefined}
      >
        {detailQuery.isLoading ? (
          <LoadingSkeleton rows={5} />
        ) : detailQuery.isError ? (
          <ErrorState
            title="Unable to load details"
            message={getApiErrorMessage(detailQuery.error)}
            onRetry={() => detailQuery.refetch()}
          />
        ) : detail ? (
          <div className="space-y-6">
            <div className="rounded-control border border-brand-border bg-brand-light p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-brand-text">Current Workflow Stage</span>
                <Badge variant={CORPORATE_STATUS_LABELS[detail.status].variant}>
                  {CORPORATE_STATUS_LABELS[detail.status].label}
                </Badge>
              </div>
              <p className="text-brand-muted">
                {detail.participantCount} Learners • {detail.deliveryMode} • {detail.preferredStartDate}
                {detail.preferredEndDate ? ` to ${detail.preferredEndDate}` : ''} ({detail.preferredStartTime}–{detail.preferredEndTime} {detail.applicantTimezone})
              </p>
              {detail.trainingObjectives && (
                <p className="text-brand-text pt-1">{detail.trainingObjectives}</p>
              )}
              {detail.bookingNumber && detail.selectedTrainerName && (
                <div className="mt-2 rounded-control bg-white border border-brand-border px-3 py-2 text-brand-text">
                  <p className="font-semibold text-brand-primary">
                    Confirmed Booking: {detail.bookingNumber}
                  </p>
                  <p>Assigned Trainer: {detail.selectedTrainerName}</p>
                </div>
              )}
            </div>

            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-brand-text">
                Official Quotations ({detail.quotations.length})
              </h4>

              {detail.quotations.length === 0 ? (
                <p className="text-xs text-brand-muted rounded-control border border-dashed border-brand-border p-4">
                  No quotation has been issued yet. Our Admin team is evaluating trainer availability and will publish an itemized quote shortly.
                </p>
              ) : (
                <div className="space-y-4">
                  {detail.quotations.map((qt: CorporateQuotationDto) => {
                    const qBadge = QUOTATION_STATUS_LABELS[qt.status];
                    const canDecide = qt.status === 'SENT';

                    return (
                      <div
                        key={qt.id}
                        className="rounded-card border border-brand-border bg-white p-4 space-y-4"
                      >
                        <div className="flex items-start justify-between gap-2 flex-wrap">
                          <div>
                            <p className="text-xs font-semibold text-brand-primary">
                              {qt.quotationNumber} • v{qt.version}
                            </p>
                            <h5 className="text-sm font-semibold text-brand-text">{qt.title}</h5>
                            <p className="text-xs text-brand-muted">
                              Valid until {qt.validUntil} • Issued by {qt.createdByName}
                            </p>
                          </div>
                          <Badge variant={qBadge.variant}>{qBadge.label}</Badge>
                        </div>

                        {/* Desktop (>= 640px) itemized breakdown */}
                        <div className="hidden sm:block border border-brand-border rounded-control overflow-hidden">
                          <div className="grid grid-cols-12 bg-brand-light px-3 py-2 text-[11px] font-semibold text-brand-muted uppercase">
                            <div className="col-span-6">Item</div>
                            <div className="col-span-2 text-right">Qty</div>
                            <div className="col-span-2 text-right">Unit</div>
                            <div className="col-span-2 text-right">Total</div>
                          </div>
                          {qt.lineItems.map((line, idx) => (
                            <div
                              key={`${qt.id}-d-${idx}`}
                              className="grid grid-cols-12 px-3 py-2.5 text-xs border-t border-brand-border items-center"
                            >
                              <div className="col-span-6 pr-2">
                                <p className="font-medium text-brand-text">{line.label}</p>
                                {line.description && (
                                  <p className="text-[11px] text-brand-muted">{line.description}</p>
                                )}
                              </div>
                              <div className="col-span-2 text-right text-brand-text">
                                {line.quantity}
                              </div>
                              <div className="col-span-2 text-right text-brand-muted">
                                {line.unitPrice.toLocaleString()}
                              </div>
                              <div className="col-span-2 text-right font-semibold text-brand-text">
                                {line.lineTotal.toLocaleString()}
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Mobile (< 640px) vertical key-value breakdown (zero horizontal scroll) */}
                        <div className="sm:hidden space-y-2.5">
                          {qt.lineItems.map((line, idx) => (
                            <div
                              key={`${qt.id}-m-${idx}`}
                              className="rounded-control border border-brand-border bg-brand-light p-3 space-y-1 text-xs"
                            >
                              <div className="flex justify-between gap-2">
                                <span className="text-brand-muted">Item</span>
                                <span className="font-semibold text-brand-text text-right">{line.label}</span>
                              </div>
                              {line.description && (
                                <p className="text-[11px] text-brand-muted">{line.description}</p>
                              )}
                              <div className="flex justify-between gap-2">
                                <span className="text-brand-muted">Quantity</span>
                                <span className="text-brand-text">{line.quantity}</span>
                              </div>
                              <div className="flex justify-between gap-2">
                                <span className="text-brand-muted">Unit Rate</span>
                                <span className="text-brand-text">
                                  {formatMoney(line.unitPrice, qt.currency)}
                                </span>
                              </div>
                              <div className="flex justify-between gap-2 pt-1 border-t border-brand-border">
                                <span className="font-medium text-brand-text">Line Total</span>
                                <span className="font-semibold text-brand-primary">
                                  {formatMoney(line.lineTotal, qt.currency)}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Cost Totals */}
                        <div className="rounded-control bg-brand-light p-3 space-y-1 text-xs">
                          <div className="flex justify-between">
                            <span className="text-brand-muted">Subtotal</span>
                            <span className="text-brand-text">
                              {formatMoney(qt.subtotalAmount, qt.currency)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-brand-muted">Taxes / GST</span>
                            <span className="text-brand-text">
                              {formatMoney(qt.taxAmount, qt.currency)}
                            </span>
                          </div>
                          <div className="flex justify-between pt-1.5 border-t border-brand-border text-sm font-bold text-brand-primary">
                            <span>Total Proposal Amount</span>
                            <span>{formatMoney(qt.totalAmount, qt.currency)}</span>
                          </div>
                        </div>

                        {qt.termsAndConditions && (
                          <p className="text-[11px] text-brand-muted whitespace-pre-line">
                            <strong>Terms:</strong> {qt.termsAndConditions}
                          </p>
                        )}

                        {qt.decisionRemarks && (
                          <p className="text-xs text-brand-text bg-white border border-brand-border rounded-control p-2.5">
                            <strong>Your Remarks:</strong> {qt.decisionRemarks}
                          </p>
                        )}

                        {canDecide && (
                          <div className="space-y-3 pt-2 border-t border-brand-border">
                            <Textarea
                              label="Approval / Revision Remarks (Optional)"
                              rows={2}
                              value={decisionRemarks}
                              onChange={(e) => setDecisionRemarks(e.target.value)}
                              placeholder="PO reference, billing notes, or reason if declining..."
                            />
                            <div className="flex flex-col sm:flex-row gap-2">
                              <Button
                                className="w-full sm:flex-1"
                                onClick={() =>
                                  setPendingDecision({
                                    quoteId: qt.id,
                                    quotationNumber: qt.quotationNumber,
                                    decision: 'ACCEPT',
                                  })
                                }
                              >
                                <CheckCircle2 className="h-4 w-4 mr-1.5" />
                                Accept Proposal
                              </Button>
                              <Button
                                variant="danger"
                                className="w-full sm:w-auto"
                                onClick={() =>
                                  setPendingDecision({
                                    quoteId: qt.id,
                                    quotationNumber: qt.quotationNumber,
                                    decision: 'DECLINE',
                                  })
                                }
                              >
                                <XCircle className="h-4 w-4 mr-1.5" />
                                Decline
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </Drawer>

      <ConfirmDialog
        open={Boolean(pendingDecision)}
        onClose={() => setPendingDecision(null)}
        onConfirm={() => {
          if (pendingDecision) {
            decideMutation.mutate({
              quoteId: pendingDecision.quoteId,
              decision: pendingDecision.decision,
            });
          }
        }}
        loading={decideMutation.isPending}
        variant={pendingDecision?.decision === 'DECLINE' ? 'danger' : 'primary'}
        title={
          pendingDecision?.decision === 'ACCEPT'
            ? `Accept Quotation ${pendingDecision?.quotationNumber}?`
            : `Decline Quotation ${pendingDecision?.quotationNumber}?`
        }
        message={
          pendingDecision?.decision === 'ACCEPT'
            ? 'Accepting notifies our Admin team to finalize the shortlisted trainer and confirm your official corporate schedule.'
            : 'Declining lets our Admin team prepare a revised corporate quotation or schedule option for your team.'
        }
        confirmLabel={
          pendingDecision?.decision === 'ACCEPT' ? 'Accept Proposal' : 'Decline Quotation'
        }
      />
    </div>
  );
};
