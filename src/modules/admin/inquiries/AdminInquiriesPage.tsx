import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../../shared/stores/authStore';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye } from 'lucide-react';
import {
  Badge,
  Button,
  DataTable,
  DataTableColumn,
  PageHeader,
  SearchBar,
  Select,
  StatCard,
  Tabs,
  Textarea,
} from '../../../shared/components';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { useDebounce } from '../../../shared/hooks/useDebounce';
import { apiClient, getApiErrorMessage } from '../../../shared/services/apiClient';
import { ApiSuccessResponse, PaginationMeta } from '../../../shared/types/api.types';
import { formatDateTime } from '../../../shared/utils/formatters';

interface PublicInquiryRow {
  id: string;
  source: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  trainerProfileId: string | null;
  trainerName: string | null;
  skillName: string | null;
  offeringTitle: string | null;
  preferredMode: string | null;
  trainingType?: string | null;
  learnersCount?: number | null;
  preferredDate: string | null;
  adminNotes: string | null;
  status: 'NEW' | 'CONTACTED' | 'CONVERTED' | 'ARCHIVED';
  createdAt: string;
  convertedBooking?: { id: string; bookingNumber: string } | null;
}

const STATUS_VARIANTS: Record<PublicInquiryRow['status'], 'info' | 'warning' | 'success' | 'neutral'> = {
  NEW: 'info',
  CONTACTED: 'warning',
  CONVERTED: 'success',
  ARCHIVED: 'neutral',
};

export const AdminInquiriesPage: React.FC = () => {
  const navigate = useNavigate();
  const canUpdate = useAuthStore(state => Boolean(state.user?.permissions.includes('admin.inquiries.update')));
  const canConvert = useAuthStore(state => Boolean(state.user?.permissions.includes('admin.bookings.assign')));
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.showToast);

  const [sourceTab, setSourceTab] = useState<'ALL' | 'TRAINER_BOOKING' | 'CONTACT_PAGE'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | PublicInquiryRow['status']>('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [page, setPage] = useState(1);

  const [selected, setSelected] = useState<PublicInquiryRow | null>(null);
  const [nextStatus, setNextStatus] = useState<PublicInquiryRow['status']>('CONTACTED');
  const [adminNotes, setAdminNotes] = useState('');
  const [customFields, setCustomFields] = useState<Array<{ name: string; value: string }>>([]);

  const inquiriesQuery = useQuery({
    queryKey: ['admin', 'inquiries', sourceTab, statusFilter, debouncedSearch, page],
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<
        ApiSuccessResponse<{
          items: PublicInquiryRow[];
          summary: { newCount: number; trainerBookingCount: number; contactCount: number };
        }>
      >('/admin/inquiries', {
        params: {
          page,
          limit: 12,
          source: sourceTab,
          status: statusFilter,
          search: debouncedSearch || undefined,
        },
      });
      return {
        items: res.data.data.items,
        summary: res.data.data.summary,
        meta: res.data.meta as PaginationMeta,
      };
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status, notes }: { id: string; status: PublicInquiryRow['status']; notes: string }) =>
      apiClient.patch(`/admin/inquiries/${id}`, {
        status,
        adminNotes: notes.trim() || null,
      }),
    onSuccess: async () => {
      showToast('Inquiry status updated', 'success');
      setSelected(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'inquiries'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] }),
      ]);
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const columns: DataTableColumn<PublicInquiryRow>[] = [
    {
      key: 'visitor',
      header: 'Visitor Contact',
      render: (row) => (
        <div className="min-w-0 space-y-0.5">
          <p className="font-semibold text-brand-text">{row.name}</p>
          <p className="text-xs text-brand-muted break-all">{row.email}</p>
          {row.phone && <p className="text-xs font-medium text-brand-primary">{row.phone}</p>}
        </div>
      ),
    },
    {
      key: 'source',
      header: 'Source',
      render: (row) => (
        <Badge variant={row.source === 'TRAINER_BOOKING' ? 'brand' : 'neutral'}>
          {row.source === 'TRAINER_BOOKING' ? 'Trainer Booking' : 'Contact Form'}
        </Badge>
      ),
    },
    {
      key: 'details',
      header: 'Requested Trainer / Subject',
      render: (row) => (
        <div className="min-w-0 space-y-0.5">
          <p className="text-sm font-medium text-brand-text">
            {row.trainerName || row.subject}
          </p>
          {(row.skillName || row.offeringTitle || row.preferredMode) && (
            <p className="text-xs text-brand-muted">
              {[row.skillName, row.offeringTitle, row.preferredMode].filter(Boolean).join(' · ')}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge variant={STATUS_VARIANTS[row.status]}>{row.status}</Badge>,
    },
    {
      key: 'createdAt',
      header: 'Received',
      render: (row) => <span className="text-xs tabular-nums">{formatDateTime(row.createdAt)}</span>,
    },
  ];

  const summary = inquiriesQuery.data?.summary;

  if (selected) {
    return (
      <div className="space-y-6">
        <PageHeader
          title={`Lead Management — ${selected.name}`}
          description={`${selected.email}${selected.phone ? ` • ${selected.phone}` : ''}`}
          breadcrumbs={[
            { label: 'Admin', to: '/admin/dashboard' },
            { label: 'Public Inquiries', to: '/admin/inquiries' },
            { label: selected.name },
          ]}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => setSelected(null)}>← Back to Public Inquiries</Button>
              {canConvert && selected.status !== 'ARCHIVED' && (
                <Button onClick={() => navigate(selected.convertedBooking
                  ? `/admin/bookings?bookingId=${selected.convertedBooking.id}`
                  : `/admin/bookings?inquiryId=${selected.id}`)}>
                  {selected.convertedBooking ? 'Open Linked Booking' : 'Convert to Booking Draft'}
                </Button>
              )}
            </div>
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Client-Filled Details */}
          <div className="rounded-card border border-brand-border bg-white p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-brand-text">Client Submitted Details</h2>
              <div className="flex items-center gap-2 shrink-0">
                <Badge variant={selected.source === 'TRAINER_BOOKING' ? 'brand' : 'neutral'}>
                  {selected.source === 'TRAINER_BOOKING' ? 'Trainer Booking Lead' : 'Contact Form'}
                </Badge>
                <Badge variant="info">{selected.status}</Badge>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-control border border-brand-border bg-brand-light/40 p-3">
                <p className="text-brand-muted">Full Name</p>
                <p className="font-semibold text-brand-text mt-1">{selected.name}</p>
              </div>
              <div className="rounded-control border border-brand-border bg-brand-light/40 p-3">
                <p className="text-brand-muted">Email</p>
                <p className="font-semibold text-brand-text mt-1 break-all">{selected.email}</p>
              </div>
              <div className="rounded-control border border-brand-border bg-brand-light/40 p-3">
                <p className="text-brand-muted">Phone</p>
                <p className="font-semibold text-brand-text mt-1">{selected.phone || '—'}</p>
              </div>
              <div className="rounded-control border border-brand-border bg-brand-light/40 p-3">
                <p className="text-brand-muted">Received</p>
                <p className="font-semibold text-brand-text mt-1">
                  {new Date(selected.createdAt).toLocaleString()}
                </p>
              </div>
              {selected.trainerName && (
                <div className="rounded-control border border-brand-border bg-brand-light/40 p-3">
                  <p className="text-brand-muted">Requested Trainer</p>
                  <p className="font-semibold text-brand-text mt-1">{selected.trainerName}</p>
                </div>
              )}
              {selected.skillName && (
                <div className="rounded-control border border-brand-border bg-brand-light/40 p-3">
                  <p className="text-brand-muted">Skill / Topic</p>
                  <p className="font-semibold text-brand-text mt-1">{selected.skillName}</p>
                </div>
              )}
              {selected.subject && (
                <div className="rounded-control border border-brand-border bg-brand-light/40 p-3">
                  <p className="text-brand-muted">Subject</p>
                  <p className="font-semibold text-brand-text mt-1">{selected.subject}</p>
                </div>
              )}
              {selected.trainingType === 'CORPORATE' && (
                <div className="rounded-control border border-brand-border bg-brand-light/40 p-3">
                  <p className="text-brand-muted">Team Size</p>
                  <p className="font-semibold text-brand-text mt-1">
                    {selected.learnersCount ? `${selected.learnersCount} learners` : 'Not specified'}
                  </p>
                </div>
              )}
              {selected.preferredMode && (
                <div className="rounded-control border border-brand-border bg-brand-light/40 p-3">
                  <p className="text-brand-muted">Preferred Mode</p>
                  <p className="font-semibold text-brand-text mt-1">{selected.preferredMode}</p>
                </div>
              )}
              {selected.preferredDate && (
                <div className="rounded-control border border-brand-border bg-brand-light/40 p-3">
                  <p className="text-brand-muted">Preferred Start Date</p>
                  <p className="font-semibold text-brand-text mt-1">{selected.preferredDate}</p>
                </div>
              )}
            </div>

            <div className="rounded-control border border-brand-border bg-brand-light/40 p-3 text-xs space-y-1">
              <p className="text-brand-muted font-medium">Message / Requirements</p>
              <p className="text-brand-text whitespace-pre-wrap">{selected.message || '—'}</p>
            </div>
          </div>

          {/* Admin Follow-Up & Custom Fields */}
          {canUpdate && <div className="rounded-card border border-brand-border bg-white p-5 space-y-4">
            <h2 className="text-sm font-semibold text-brand-text">Admin Follow-Up &amp; Lead Notes</h2>

            <Select
              label="Follow-Up Status"
              value={nextStatus}
              onChange={(e) =>
                setNextStatus(e.target.value as 'NEW' | 'CONTACTED' | 'CONVERTED' | 'ARCHIVED')
              }
              options={[
                { label: 'New', value: 'NEW' },
                { label: 'Contacted', value: 'CONTACTED' },
                ...(selected.convertedBooking ? [{ label: 'Converted to Booking', value: 'CONVERTED' }] : []),
                { label: 'Archived', value: 'ARCHIVED' },
              ]}
            />

            <Textarea
              label="Call / Review Description & Follow-Up Notes"
              rows={4}
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="Record what the client said, call outcomes, trainer availability check, or next steps..."
            />

            <div className="space-y-2 pt-2 border-t border-brand-border">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-brand-text">
                  Custom Lead Fields (Name &amp; Value)
                </label>
                <Button
                  size="sm"
                  variant="outline"
                  type="button"
                  onClick={() => setCustomFields((prev) => [...prev, { name: '', value: '' }])}
                >
                  + Add Field
                </Button>
              </div>
              {customFields.map((field, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Field Name (e.g. Budget)"
                    value={field.name}
                    onChange={(e) =>
                      setCustomFields((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item)),
                      )
                    }
                    className="w-1/2 rounded-control border border-brand-border px-2.5 py-1.5 text-xs text-brand-text focus:border-brand-primary focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Value (e.g. 15000 INR)"
                    value={field.value}
                    onChange={(e) =>
                      setCustomFields((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, value: e.target.value } : item)),
                      )
                    }
                    className="w-1/2 rounded-control border border-brand-border px-2.5 py-1.5 text-xs text-brand-text focus:border-brand-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setCustomFields((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-xs text-[#B91C1C] px-1.5 py-1"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setSelected(null)}>
                Cancel
              </Button>
              <Button
                loading={updateMutation.isPending}
                onClick={() => {
                  const validFields = customFields.filter((f) => f.name.trim() && f.value.trim());
                  const fieldsPrefix =
                    validFields.length > 0
                      ? `[Fields: ${validFields.map((f) => `${f.name.trim()}=${f.value.trim()}`).join('; ')}] `
                      : '';
                  updateMutation.mutate({
                    id: selected.id,
                    status: nextStatus,
                    notes: `${fieldsPrefix}${adminNotes.trim()}`.trim(),
                  });
                }}
              >
                Save Follow-Up
              </Button>
            </div>
          </div>}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Public Website Inquiries"
        description="Manage booking inquiries submitted by public website visitors and general contact messages."
        breadcrumbs={[{ label: 'Admin', to: '/admin/dashboard' }, { label: 'Public Inquiries' }]}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="New / Unread"
          value={summary?.newCount ?? 0}
          onClick={() => {
            setStatusFilter('NEW');
            setPage(1);
          }}
        />
        <StatCard
          title="Trainer Booking Leads"
          value={summary?.trainerBookingCount ?? 0}
          onClick={() => {
            setSourceTab('TRAINER_BOOKING');
            setStatusFilter('ALL');
            setPage(1);
          }}
        />
        <StatCard
          title="General Contact Inquiries"
          value={summary?.contactCount ?? 0}
          onClick={() => {
            setSourceTab('CONTACT_PAGE');
            setStatusFilter('ALL');
            setPage(1);
          }}
        />
      </div>

      <Tabs
        value={sourceTab}
        onChange={(next) => {
          setSourceTab(next as typeof sourceTab);
          setPage(1);
        }}
        items={[
          { label: 'All Inquiries', value: 'ALL' },
          { label: 'Trainer Booking Leads', value: 'TRAINER_BOOKING' },
          { label: 'Contact Form', value: 'CONTACT_PAGE' },
        ]}
      />

      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
        <div className="flex-1">
          <SearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search by visitor name, email, phone, trainer, or skill..."
          />
        </div>
        <div className="sm:w-44 shrink-0">
          <Select
            aria-label="Filter inquiry status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as typeof statusFilter);
              setPage(1);
            }}
            options={[
              { label: 'All Statuses', value: 'ALL' },
              { label: 'New', value: 'NEW' },
              { label: 'Contacted', value: 'CONTACTED' },
              { label: 'Converted to Booking', value: 'CONVERTED' },
              { label: 'Archived', value: 'ARCHIVED' },
            ]}
          />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => {
              setDateFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-control border border-brand-border bg-white px-3 text-xs text-brand-text focus:border-brand-primary focus:outline-none"
            aria-label="Filter by received date"
          />
          {dateFilter && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setDateFilter('')}
            >
              Clear
            </Button>
          )}
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={(inquiriesQuery.data?.items ?? []).filter((r) =>
          dateFilter ? r.createdAt.slice(0, 10) === dateFilter : true,
        )}
        rowKey={(r) => r.id}
        loading={inquiriesQuery.isLoading}
        error={inquiriesQuery.error ? getApiErrorMessage(inquiriesQuery.error) : null}
        onRetry={() => inquiriesQuery.refetch()}
        emptyTitle="No public inquiries found"
        emptyDescription="Visitor booking leads and contact submissions will appear here."
        pagination={
          inquiriesQuery.data?.meta
            ? {
                page: inquiriesQuery.data.meta.page,
                totalPages: inquiriesQuery.data.meta.totalPages,
                totalItems: inquiriesQuery.data.meta.total,
                onPageChange: setPage,
              }
            : undefined
        }
        rowActions={(row) => (
          <Button
            size="sm"
            variant="outline"
            icon={<Eye className="h-3.5 w-3.5" />}
            onClick={() => {
              setSelected(row);
              setNextStatus(row.status);
              const raw = row.adminNotes ?? '';
              const match = raw.match(/\[Fields:\s*([^\]]+)\]\s*/);
              if (match) {
                const parsed = match[1]
                  .split(';')
                  .map((pair) => {
                    const [k, ...rest] = pair.split('=');
                    return { name: (k || '').trim(), value: rest.join('=').trim() };
                  })
                  .filter((f) => f.name);
                setCustomFields(parsed);
                setAdminNotes(raw.replace(match[0], '').trim());
              } else {
                setCustomFields([]);
                setAdminNotes(raw);
              }
            }}
          >
            Manage
          </Button>
        )}
      />

    </div>
  );
};
