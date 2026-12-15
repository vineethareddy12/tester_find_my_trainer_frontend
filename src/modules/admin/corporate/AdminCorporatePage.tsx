import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  CalendarCheck,
  CheckCircle2,
  FileSpreadsheet,
  Plus,
  Send,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  Badge,
  Button,
  DataTable,
  DataTableColumn,
  Drawer,
  ErrorState,
  Input,
  LoadingSkeleton,
  PageHeader,
  SearchBar,
  Select,
  Tabs,
  Textarea,
} from '../../../shared/components';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { useDebounce } from '../../../shared/hooks/useDebounce';
import { apiClient, getApiErrorMessage } from '../../../shared/services/apiClient';
import { ApiSuccessResponse } from '../../../shared/types/api.types';
import {
  CORPORATE_STATUS_LABELS,
  CorporateClientDto,
  CorporateRequestSummaryDto,
  QUOTATION_STATUS_LABELS,
  SHORTLIST_STATUS_LABELS,
  corporateApi,
} from '../../corporate/services/corporateApi';

type AdminCorpTab = 'REQUESTS' | 'SHORTLISTING' | 'QUOTATIONS' | 'BOOKINGS' | 'ORGANIZATIONS';

interface ApprovedTrainerOption {
  id: string;
  fullName: string;
  email: string;
  city: string | null;
  skillsCount: number;
}

interface QuotationDraftLine {
  label: string;
  description: string;
  quantity: string;
  unitPrice: string;
}

const ADMIN_CORP_TABS: Array<{ value: AdminCorpTab; label: string }> = [
  { value: 'REQUESTS', label: 'Training Requests' },
  { value: 'SHORTLISTING', label: 'Trainer Shortlisting' },
  { value: 'QUOTATIONS', label: 'Quotations' },
  { value: 'BOOKINGS', label: 'Corporate Bookings' },
  { value: 'ORGANIZATIONS', label: 'Corporate Organizations' },
];

const getDefaultValidUntil = () => {
  const dt = new Date();
  dt.setDate(dt.getDate() + 14);
  return dt.toISOString().slice(0, 10);
};

export const AdminCorporatePage: React.FC = () => {
  const showToast = useToastStore((s) => s.showToast);
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<AdminCorpTab>('REQUESTS');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search.trim(), 250);
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);

  // Shortlisting state inside drawer
  const [selectedTrainerIds, setSelectedTrainerIds] = useState<string[]>([]);
  const [shortlistNotes, setShortlistNotes] = useState('');

  // Quotation builder state inside drawer
  const [quoteTitle, setQuoteTitle] = useState('');
  const [quoteTax, setQuoteTax] = useState('0');
  const [quoteCurrency, setQuoteCurrency] = useState('INR');
  const [quoteValidUntil, setQuoteValidUntil] = useState(getDefaultValidUntil);
  const [quoteTerms, setQuoteTerms] = useState(
    '50% advance upon quotation acceptance, 50% upon program completion. GST/Taxes as applicable.',
  );
  const [lineItems, setLineItems] = useState<QuotationDraftLine[]>([
    { label: 'Instructor-Led Corporate Training', description: '', quantity: '1', unitPrice: '150000' },
  ]);

  // Finalization state inside drawer
  const [finalizeTrainerId, setFinalizeTrainerId] = useState('');
  const [finalizeStartDate, setFinalizeStartDate] = useState('');
  const [finalizeStartTime, setFinalizeStartTime] = useState('');
  const [finalizeEndTime, setFinalizeEndTime] = useState('');
  const [finalizeVenue, setFinalizeVenue] = useState('');
  const [finalizeTrainerPayout, setFinalizeTrainerPayout] = useState('');
  const [finalizeAdminNotes, setFinalizeAdminNotes] = useState('');

  const requestsQuery = useQuery({
    queryKey: ['admin', 'corporate', 'requests', debouncedSearch],
    enabled: activeTab !== 'ORGANIZATIONS',
    queryFn: () =>
      corporateApi.adminListRequests({
        page: 1,
        limit: 100,
        search: debouncedSearch || undefined,
      }),
  });

  const orgsQuery = useQuery({
    queryKey: ['admin', 'corporate', 'organizations', debouncedSearch],
    enabled: activeTab === 'ORGANIZATIONS',
    queryFn: () =>
      corporateApi.adminListOrganizations({
        page: 1,
        limit: 100,
        search: debouncedSearch || undefined,
      }),
  });

  const trainersQuery = useQuery({
    queryKey: ['admin', 'corporate', 'approved-trainers'],
    enabled: Boolean(selectedRequestId),
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<ApprovedTrainerOption[]>>('/admin/trainers', {
        params: { page: 1, limit: 100, accountStatus: 'APPROVED', profileApprovalStatus: 'APPROVED' },
      });
      return res.data.data;
    },
  });

  const detailQuery = useQuery({
    queryKey: ['admin', 'corporate', 'request', selectedRequestId],
    enabled: Boolean(selectedRequestId),
    queryFn: () => corporateApi.adminGetRequestDetail(selectedRequestId!),
  });

  const detail = detailQuery.data;

  const openGovernanceDrawer = (req: CorporateRequestSummaryDto) => {
    setSelectedRequestId(req.id);
    setSelectedTrainerIds([]);
    setShortlistNotes('');
    setQuoteTitle(`${req.companyName} — ${req.technologyScope} Cohort`);
    setQuoteTax('0');
    setQuoteCurrency('INR');
    setQuoteValidUntil(getDefaultValidUntil());
    setLineItems([
      {
        label: `Corporate Bootcamp: ${req.technologyScope}`,
        description: `${req.participantCount} Learners • ${req.deliveryMode}`,
        quantity: '1',
        unitPrice: '150000',
      },
    ]);
    setFinalizeTrainerId('');
    setFinalizeStartDate(req.preferredStartDate);
    setFinalizeStartTime(req.preferredStartTime);
    setFinalizeEndTime(req.preferredEndTime);
    setFinalizeVenue('');
    setFinalizeTrainerPayout('');
    setFinalizeAdminNotes('');
  };

  const shortlistMutation = useMutation({
    mutationFn: () => {
      if (!selectedRequestId) throw new Error('No request selected');
      return corporateApi.adminShortlistTrainers(selectedRequestId, {
        trainerProfileIds: selectedTrainerIds,
        inquiryNotes: shortlistNotes.trim() || undefined,
      });
    },
    onSuccess: () => {
      showToast('Verified trainers shortlisted and notified', 'success');
      setSelectedTrainerIds([]);
      setShortlistNotes('');
      queryClient.invalidateQueries({ queryKey: ['admin', 'corporate'] });
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const quoteMutation = useMutation({
    mutationFn: () => {
      if (!selectedRequestId) throw new Error('No request selected');
      return corporateApi.adminSendQuotation(selectedRequestId, {
        title: quoteTitle.trim(),
        lineItems: lineItems.map((l) => ({
          label: l.label.trim(),
          description: l.description.trim() || undefined,
          quantity: Math.max(1, Number(l.quantity) || 1),
          unitPrice: Math.max(0, Number(l.unitPrice) || 0),
        })),
        taxAmount: Math.max(0, Number(quoteTax) || 0),
        currency: quoteCurrency.trim().toUpperCase() || 'INR',
        validUntil: quoteValidUntil,
        termsAndConditions: quoteTerms.trim() || undefined,
      });
    },
    onSuccess: (qt) => {
      showToast(`Quotation ${qt.quotationNumber} sent to corporate client`, 'success');
      queryClient.invalidateQueries({ queryKey: ['admin', 'corporate'] });
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const finalizeMutation = useMutation({
    mutationFn: () => {
      if (!selectedRequestId || !finalizeTrainerId) {
        throw new Error('Select a shortlisted trainer to finalize');
      }
      return corporateApi.adminFinalizeBooking(selectedRequestId, {
        trainerProfileId: finalizeTrainerId,
        confirmedStartDate: finalizeStartDate || undefined,
        confirmedStartTime: finalizeStartTime || undefined,
        confirmedEndTime: finalizeEndTime || undefined,
        meetingLinkOrVenue: finalizeVenue.trim() || undefined,
        trainerPayoutFee: finalizeTrainerPayout.trim() ? Number(finalizeTrainerPayout) : undefined,
        trainerPayoutCurrency: quoteCurrency.trim().toUpperCase() || 'INR',
        adminNotes: finalizeAdminNotes.trim() || undefined,
      });
    },
    onSuccess: (updated) => {
      showToast(
        `Corporate booking ${updated.bookingNumber} confirmed for ${updated.selectedTrainerName}`,
        'success',
      );
      queryClient.invalidateQueries({ queryKey: ['admin', 'corporate'] });
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const allRequests = requestsQuery.data?.items ?? [];
  const filteredRequests = useMemo(() => {
    switch (activeTab) {
      case 'SHORTLISTING':
        return allRequests.filter((r) => r.status === 'SUBMITTED' || r.status === 'SHORTLISTING');
      case 'QUOTATIONS':
        return allRequests.filter(
          (r) => r.quotationCount > 0 || r.status === 'QUOTED' || r.status === 'PROPOSAL_DECLINED',
        );
      case 'BOOKINGS':
        return allRequests.filter(
          (r) => r.status === 'PROPOSAL_ACCEPTED' || r.status === 'BOOKING_CONFIRMED',
        );
      default:
        return allRequests;
    }
  }, [activeTab, allRequests]);

  const quoteSubtotal = useMemo(
    () =>
      lineItems.reduce(
        (sum, l) => sum + Math.max(0, Number(l.quantity) || 0) * Math.max(0, Number(l.unitPrice) || 0),
        0,
      ),
    [lineItems],
  );
  const quoteTotal = quoteSubtotal + Math.max(0, Number(quoteTax) || 0);

  const toggleTrainerChoice = (id: string) => {
    setSelectedTrainerIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const requestColumns: DataTableColumn<CorporateRequestSummaryDto>[] = [
    {
      key: 'ref',
      header: 'Reference & Client',
      render: (r) => (
        <div>
          <p className="text-xs font-semibold text-brand-primary">{r.referenceCode}</p>
          <p className="text-sm font-medium text-brand-text">{r.companyName}</p>
          <p className="text-xs text-brand-muted">{r.contactPersonName}</p>
        </div>
      ),
    },
    {
      key: 'scope',
      header: 'Scope & Schedule',
      render: (r) => (
        <div>
          <p className="text-sm font-medium text-brand-text">{r.technologyScope}</p>
          <p className="text-xs text-brand-muted">
            {r.participantCount} learners • {r.deliveryMode} • {r.preferredStartDate}
          </p>
        </div>
      ),
    },
    {
      key: 'quote',
      header: 'Quotation & Trainer',
      hideOnMobile: true,
      render: (r) => (
        <div className="text-xs space-y-0.5">
          {r.latestQuotation ? (
            <p className="font-semibold text-brand-text">
              {r.latestQuotation.quotationNumber}: {r.latestQuotation.currency}{' '}
              {r.latestQuotation.totalAmount.toLocaleString()}
            </p>
          ) : (
            <p className="text-brand-muted">No quote sent</p>
          )}
          <p className="text-brand-muted">
            {r.selectedTrainerName
              ? `Finalized: ${r.selectedTrainerName}`
              : `${r.shortlistCount} trainer(s) shortlisted`}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => {
        const st = CORPORATE_STATUS_LABELS[r.status];
        return <Badge variant={st.variant}>{st.label}</Badge>;
      },
    },
  ];

  const orgColumns: DataTableColumn<CorporateClientDto>[] = [
    {
      key: 'company',
      header: 'Organization',
      render: (o) => (
        <div>
          <p className="text-sm font-semibold text-brand-text">{o.companyName}</p>
          {o.gstOrTaxId && <p className="text-xs text-brand-muted">Tax/GST: {o.gstOrTaxId}</p>}
        </div>
      ),
    },
    {
      key: 'contact',
      header: 'Primary Contact',
      render: (o) => (
        <div className="text-xs">
          <p className="font-medium text-brand-text">{o.contactPersonName}</p>
          <p className="text-brand-muted">{o.contactEmail}</p>
          <p className="text-brand-muted">{o.contactPhone}</p>
        </div>
      ),
    },
    {
      key: 'requests',
      header: 'Inquiries',
      render: (o) => (
        <Badge variant="brand">{o.requestCount ?? 0} Request(s)</Badge>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Corporate Training & Quotations"
        description="Manage corporate organizations, shortlist verified trainers, issue official itemized quotations, and finalize enterprise cohort bookings."
      />

      <Tabs
        items={ADMIN_CORP_TABS}
        value={activeTab}
        onChange={(k) => setActiveTab(k as AdminCorpTab)}
      />

      <SearchBar
        value={search}
        onChange={setSearch}
        placeholder={
          activeTab === 'ORGANIZATIONS'
            ? 'Search company name, contact person, or email...'
            : 'Search reference code, company name, or tech scope...'
        }
      />

      {activeTab === 'ORGANIZATIONS' ? (
        <DataTable
          columns={orgColumns}
          rows={orgsQuery.data?.items ?? []}
          rowKey={(o) => o.id}
          loading={orgsQuery.isLoading}
          error={orgsQuery.isError ? getApiErrorMessage(orgsQuery.error) : null}
          onRetry={() => orgsQuery.refetch()}
          emptyTitle="No corporate organizations yet"
          emptyDescription="Organizations appear automatically once an applicant submits their first corporate inquiry."
        />
      ) : (
        <DataTable
          columns={requestColumns}
          rows={filteredRequests}
          rowKey={(r) => r.id}
          loading={requestsQuery.isLoading}
          error={requestsQuery.isError ? getApiErrorMessage(requestsQuery.error) : null}
          onRetry={() => requestsQuery.refetch()}
          emptyTitle="No matching corporate requests"
          emptyDescription="Corporate inquiries appear here as enterprise clients submit requirements."
          rowActions={(row) => (
            <Button size="sm" variant="outline" onClick={() => openGovernanceDrawer(row)}>
              Manage Workflow
            </Button>
          )}
        />
      )}

      {/* Admin Corporate Governance Drawer */}
      <Drawer
        open={Boolean(selectedRequestId)}
        onClose={() => setSelectedRequestId(null)}
        title={detail ? `${detail.referenceCode} — ${detail.companyName}` : 'Corporate Governance'}
        subtitle={detail ? `${detail.technologyScope} • ${detail.participantCount} Learners` : undefined}
      >
        {detailQuery.isLoading ? (
          <LoadingSkeleton rows={6} />
        ) : detailQuery.isError ? (
          <ErrorState
            title="Could not load corporate request"
            message={getApiErrorMessage(detailQuery.error)}
            onRetry={() => detailQuery.refetch()}
          />
        ) : detail ? (
          <div className="space-y-6">
            {/* Client & Requirement Summary */}
            <div className="rounded-control border border-brand-border bg-brand-light p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-brand-text flex items-center gap-1.5">
                  <Building2 className="h-4 w-4 text-brand-primary" />
                  Client Overview
                </span>
                <Badge variant={CORPORATE_STATUS_LABELS[detail.status].variant}>
                  {CORPORATE_STATUS_LABELS[detail.status].label}
                </Badge>
              </div>
              <p className="text-brand-text">
                <strong>Contact:</strong> {detail.corporateClient.contactPersonName} •{' '}
                {detail.corporateClient.contactEmail} • {detail.corporateClient.contactPhone}
              </p>
              <p className="text-brand-muted">
                <strong>Schedule:</strong> {detail.preferredStartDate}
                {detail.preferredEndDate ? ` to ${detail.preferredEndDate}` : ''} •{' '}
                {detail.preferredStartTime}–{detail.preferredEndTime} ({detail.applicantTimezone})
              </p>
              {detail.trainingObjectives && (
                <p className="text-brand-text">
                  <strong>Objectives:</strong> {detail.trainingObjectives}
                </p>
              )}
              {detail.bookingNumber && (
                <div className="mt-2 rounded-control border border-brand-border bg-white p-2.5 text-brand-primary font-semibold flex items-center gap-2">
                  <CalendarCheck className="h-4 w-4 shrink-0" />
                  <span>
                    Confirmed Booking {detail.bookingNumber} • Trainer: {detail.selectedTrainerName}
                  </span>
                </div>
              )}
            </div>

            {/* Section 1: Shortlist Verified Trainers */}
            <div className="rounded-card border border-brand-border bg-white p-4 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-semibold text-brand-text flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-brand-primary" />
                  1. Shortlisted Verified Trainers ({detail.shortlists.length})
                </h4>
              </div>

              {detail.shortlists.length > 0 && (
                <div className="space-y-2">
                  {detail.shortlists.map((s) => {
                    const st = SHORTLIST_STATUS_LABELS[s.status];
                    return (
                      <div
                        key={s.id}
                        className="rounded-control border border-brand-border bg-brand-light p-3 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-brand-text">{s.trainerName}</span>
                          <Badge variant={st.variant}>{st.label}</Badge>
                        </div>
                        {s.trainerProposedFee !== null && (
                          <p className="font-medium text-brand-primary">
                            Trainer Proposed Fee: {s.currency} {s.trainerProposedFee.toLocaleString()}
                          </p>
                        )}
                        {s.trainerResponseNote && (
                          <p className="text-brand-muted">Note: {s.trainerResponseNote}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {detail.status !== 'BOOKING_CONFIRMED' && detail.status !== 'CANCELLED' && (
                <div className="space-y-3 pt-2 border-t border-brand-border">
                  <p className="text-xs font-medium text-brand-text">
                    Select Verified Trainers to Forward Corporate Inquiry:
                  </p>
                  <div className="max-h-40 overflow-y-auto border border-brand-border rounded-control divide-y divide-brand-border">
                    {(trainersQuery.data ?? []).map((t) => {
                      const checked = selectedTrainerIds.includes(t.id);
                      return (
                        <label
                          key={t.id}
                          className="flex items-center justify-between gap-2 px-3 py-2 text-xs cursor-pointer hover:bg-brand-light"
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleTrainerChoice(t.id)}
                              className="h-4 w-4 rounded border-brand-border text-brand-primary"
                            />
                            <span className="font-medium text-brand-text truncate">{t.fullName}</span>
                          </span>
                          <span className="text-brand-muted shrink-0">
                            {t.city || 'Remote'} • {t.skillsCount} skills
                          </span>
                        </label>
                      );
                    })}
                    {!trainersQuery.isLoading && (trainersQuery.data ?? []).length === 0 && (
                      <p className="p-3 text-xs text-brand-muted">No approved verified trainers found.</p>
                    )}
                  </div>
                  <Input
                    label="Inquiry Notes for Trainers (Optional)"
                    value={shortlistNotes}
                    onChange={(e) => setShortlistNotes(e.target.value)}
                    placeholder="Cohort expectations, customization needs..."
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full"
                    disabled={selectedTrainerIds.length === 0}
                    loading={shortlistMutation.isPending}
                    onClick={() => shortlistMutation.mutate()}
                  >
                    <Send className="h-4 w-4 mr-1.5" />
                    Forward Corporate Inquiry to Selected ({selectedTrainerIds.length})
                  </Button>
                </div>
              )}
            </div>

            {/* Section 2: Build & Send Quotation */}
            {detail.status !== 'BOOKING_CONFIRMED' && detail.status !== 'CANCELLED' && (
              <div className="rounded-card border border-brand-border bg-white p-4 space-y-4">
                <h4 className="text-sm font-semibold text-brand-text flex items-center gap-1.5">
                  <FileSpreadsheet className="h-4 w-4 text-brand-primary" />
                  2. Build &amp; Send Official Quotation
                </h4>

                <Input
                  label="Quotation Title"
                  value={quoteTitle}
                  onChange={(e) => setQuoteTitle(e.target.value)}
                />

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-brand-text">Itemized Line Items</span>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        setLineItems((prev) => [
                          ...prev,
                          { label: '', description: '', quantity: '1', unitPrice: '0' },
                        ])
                      }
                    >
                      <Plus className="h-3.5 w-3.5 mr-1" />
                      Add Line
                    </Button>
                  </div>

                  {lineItems.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-control border border-brand-border bg-brand-light p-3 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <Input
                            label={`Line #${idx + 1} Label`}
                            value={item.label}
                            onChange={(e) =>
                              setLineItems((prev) =>
                                prev.map((row, i) => (i === idx ? { ...row, label: e.target.value } : row)),
                              )
                            }
                          />
                        </div>
                        {lineItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setLineItems((prev) => prev.filter((_, i) => i !== idx))}
                            className="mt-6 p-1.5 text-brand-muted hover:text-red-600"
                            aria-label="Remove line item"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <Input
                          label="Quantity"
                          type="number"
                          min={1}
                          value={item.quantity}
                          onChange={(e) =>
                            setLineItems((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, quantity: e.target.value } : row,
                              ),
                            )
                          }
                        />
                        <Input
                          label={`Unit Price (${quoteCurrency})`}
                          type="number"
                          min={0}
                          value={item.unitPrice}
                          onChange={(e) =>
                            setLineItems((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, unitPrice: e.target.value } : row,
                              ),
                            )
                          }
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Input
                    label="Taxes / GST"
                    type="number"
                    min={0}
                    value={quoteTax}
                    onChange={(e) => setQuoteTax(e.target.value)}
                  />
                  <Input
                    label="Currency"
                    value={quoteCurrency}
                    onChange={(e) => setQuoteCurrency(e.target.value)}
                  />
                  <Input
                    label="Valid Until"
                    type="date"
                    min={new Date().toISOString().split('T')[0]}
                    value={quoteValidUntil}
                    onChange={(e) => setQuoteValidUntil(e.target.value)}
                  />
                </div>

                <Textarea
                  label="Commercial Terms & Conditions"
                  rows={2}
                  value={quoteTerms}
                  onChange={(e) => setQuoteTerms(e.target.value)}
                />

                <div className="rounded-control bg-brand-light border border-brand-border p-3 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-brand-muted">Subtotal</span>
                    <span className="font-medium text-brand-text">
                      {quoteCurrency} {quoteSubtotal.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between font-bold text-brand-primary text-sm">
                    <span>Quotation Total</span>
                    <span>
                      {quoteCurrency} {quoteTotal.toLocaleString()}
                    </span>
                  </div>
                </div>

                <Button
                  className="w-full"
                  loading={quoteMutation.isPending}
                  onClick={() => quoteMutation.mutate()}
                >
                  <Send className="h-4 w-4 mr-1.5" />
                  Generate &amp; Send Official Quotation
                </Button>
              </div>
            )}

            {/* Existing Quotations History */}
            {detail.quotations.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                  Issued Quotations ({detail.quotations.length})
                </h4>
                {detail.quotations.map((qt) => (
                  <div
                    key={qt.id}
                    className="rounded-control border border-brand-border bg-white p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-brand-primary">
                        {qt.quotationNumber} (v{qt.version})
                      </span>
                      <Badge variant={QUOTATION_STATUS_LABELS[qt.status].variant}>
                        {QUOTATION_STATUS_LABELS[qt.status].label}
                      </Badge>
                    </div>
                    <p className="font-medium text-brand-text">
                      {qt.currency} {qt.totalAmount.toLocaleString()} • Valid until {qt.validUntil}
                    </p>
                    {qt.decisionRemarks && (
                      <p className="text-brand-muted">Client Remarks: {qt.decisionRemarks}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Section 3: Finalize Trainer Allocation & Confirm Booking */}
            {detail.status === 'PROPOSAL_ACCEPTED' && (
              <div className="rounded-card border-2 border-brand-primary bg-white p-4 space-y-4">
                <h4 className="text-sm font-semibold text-brand-primary flex items-center gap-1.5">
                  <UserCheck className="h-4 w-4" />
                  3. Finalize Trainer &amp; Confirm Corporate Booking
                </h4>
                <p className="text-xs text-brand-muted">
                  The client accepted your quotation. Choose one shortlisted trainer below to lock the schedule and issue confirmation.
                </p>

                <Select
                  label="Select Finalized Shortlisted Trainer"
                  value={finalizeTrainerId}
                  onChange={(e) => {
                    const tid = e.target.value;
                    setFinalizeTrainerId(tid);
                    const found = detail.shortlists.find((s) => s.trainerProfileId === tid);
                    if (found?.trainerProposedFee !== null && found?.trainerProposedFee !== undefined) {
                      setFinalizeTrainerPayout(String(found.trainerProposedFee));
                    }
                  }}
                  options={[
                    { value: '', label: 'Select shortlisted trainer...' },
                    ...detail.shortlists.map((s) => ({
                      value: s.trainerProfileId,
                      label: `${s.trainerName} (${SHORTLIST_STATUS_LABELS[s.status].label}${
                        s.trainerProposedFee !== null
                          ? ` • ${s.currency} ${s.trainerProposedFee.toLocaleString()}`
                          : ''
                      })`,
                    })),
                  ]}
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Input
                    label="Confirmed Date"
                    type="date"
                    min={new Date().toISOString().split('T')[0]}
                    value={finalizeStartDate}
                    onChange={(e) => setFinalizeStartDate(e.target.value)}
                  />
                  <Input
                    label="Start Time"
                    type="time"
                    value={finalizeStartTime}
                    onChange={(e) => setFinalizeStartTime(e.target.value)}
                  />
                  <Input
                    label="End Time"
                    type="time"
                    value={finalizeEndTime}
                    onChange={(e) => setFinalizeEndTime(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="Final Trainer Payout Fee"
                    type="number"
                    min={0}
                    value={finalizeTrainerPayout}
                    onChange={(e) => setFinalizeTrainerPayout(e.target.value)}
                  />
                  <Input
                    label="Meeting Link or On-Site Venue"
                    value={finalizeVenue}
                    onChange={(e) => setFinalizeVenue(e.target.value)}
                    placeholder="Zoom/Meet URL or office room..."
                  />
                </div>

                <Textarea
                  label="Internal Admin Governance Note"
                  rows={2}
                  value={finalizeAdminNotes}
                  onChange={(e) => setFinalizeAdminNotes(e.target.value)}
                />

                <Button
                  className="w-full"
                  disabled={!finalizeTrainerId}
                  loading={finalizeMutation.isPending}
                  onClick={() => finalizeMutation.mutate()}
                >
                  <CheckCircle2 className="h-4 w-4 mr-1.5" />
                  Finalize &amp; Confirm Corporate Booking
                </Button>
              </div>
            )}
          </div>
        ) : null}
      </Drawer>
    </div>
  );
};
