import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Eye, MapPin, ShieldAlert, ShieldCheck, UserCheck } from 'lucide-react';
import {
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  DataTableColumn,
  Drawer,
  PageHeader,
  SearchBar,
  StatusBadge,
  Tabs,
} from '../../../shared/components';
import { useDebounce } from '../../../shared/hooks/useDebounce';
import { getApiErrorMessage } from '../../../shared/services/apiClient';
import { applicantApi, ApplicantProfileDto, ApplicantType, UserStatus } from '../../applicant/services/applicantApi';

export const AdminApplicantsPage: React.FC = () => {
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<'ALL' | ApplicantType>('ALL');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState<'' | UserStatus>('');
  const [page, setPage] = useState(1);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [statusTarget, setStatusTarget] = useState<{
    id: string;
    fullName: string;
    nextStatus: 'ACTIVE' | 'SUSPENDED';
  } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-applicants', { tab, search: debouncedSearch, status: statusFilter, page }],
    queryFn: () =>
      applicantApi.adminListApplicants({
        page,
        limit: 10,
        search: debouncedSearch || undefined,
        applicantType: tab === 'ALL' ? undefined : tab,
        status: statusFilter || undefined,
      }),
  });

  const { data: detail, isLoading: loadingDetail } = useQuery({
    queryKey: ['admin-applicant-detail', selectedId],
    queryFn: () => applicantApi.adminGetApplicantDetail(selectedId!),
    enabled: Boolean(selectedId),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'ACTIVE' | 'SUSPENDED' }) =>
      applicantApi.adminUpdateApplicantStatus(id, { status }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['admin-applicants'] });
      queryClient.setQueryData(['admin-applicant-detail', updated.id], updated);
      setStatusTarget(null);
      setActionError(null);
    },
    onError: (err) => {
      setActionError(getApiErrorMessage(err, 'Failed to update applicant status'));
    },
  });

  const columns: DataTableColumn<ApplicantProfileDto>[] = [
    {
      key: 'applicant',
      header: 'Applicant',
      render: (row) => (
        <div className="min-w-0">
          <p className="text-sm font-semibold text-brand-text truncate">{row.fullName}</p>
          <p className="text-xs text-brand-muted truncate">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (row) => (
        <Badge variant={row.applicantType === 'CORPORATE' ? 'brand' : 'neutral'}>
          {row.applicantType === 'CORPORATE' ? 'Corporate' : 'Individual'}
        </Badge>
      ),
    },
    {
      key: 'org',
      header: 'Organization / City',
      hideOnMobile: true,
      render: (row) => (
        <div className="text-xs text-brand-muted space-y-0.5">
          <p className="text-brand-text font-medium">{row.organizationName || 'Individual'}</p>
          <p>{row.city || '—'}</p>
        </div>
      ),
    },
    {
      key: 'completion',
      header: 'Profile',
      hideOnMobile: true,
      render: (row) => <span className="text-xs font-medium tabular-nums">{row.profileCompletionPct}%</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Applicant Management"
        description="Inspect registered individual & corporate applicants, monitor profile completeness, and govern account access."
        breadcrumbs={[{ label: 'Admin', to: '/admin/dashboard' }, { label: 'Applicants' }]}
      />

      <Tabs
        value={tab}
        onChange={(v) => {
          setTab(v as 'ALL' | ApplicantType);
          setPage(1);
        }}
        items={[
          { value: 'ALL', label: 'All Applicants', count: data?.meta.total },
          { value: 'INDIVIDUAL', label: 'Individual' },
          { value: 'CORPORATE', label: 'Corporate' },
        ]}
      />

      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex-1 max-w-md">
          <SearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search by name, email, organization, or city..."
          />
        </div>
        <select
          aria-label="Filter by account status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as '' | UserStatus);
            setPage(1);
          }}
          className="h-11 px-3 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="SUSPENDED">Suspended</option>
          <option value="PENDING_VERIFICATION">Pending Email Verification</option>
        </select>
      </div>

      {actionError && (
        <div className="rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
          {actionError}
        </div>
      )}

      <DataTable
        columns={columns}
        rows={data?.items ?? []}
        rowKey={(row) => row.id}
        loading={isLoading}
        error={isError ? getApiErrorMessage(error) : null}
        onRetry={() => refetch()}
        emptyTitle="No applicants match your filters"
        emptyDescription="Registered students and corporate learners appear here."
        pagination={
          data
            ? {
                page: data.meta.page,
                totalPages: data.meta.totalPages,
                totalItems: data.meta.total,
                onPageChange: setPage,
              }
            : undefined
        }
        rowActions={(row) => (
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setSelectedId(row.id)}
              icon={<Eye className="h-3.5 w-3.5" />}
            >
              Details
            </Button>
            {row.status === 'ACTIVE' ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setStatusTarget({ id: row.id, fullName: row.fullName, nextStatus: 'SUSPENDED' })
                }
                icon={<ShieldAlert className="h-3.5 w-3.5" />}
              >
                Suspend
              </Button>
            ) : row.status === 'SUSPENDED' ? (
              <Button
                size="sm"
                onClick={() =>
                  setStatusTarget({ id: row.id, fullName: row.fullName, nextStatus: 'ACTIVE' })
                }
                icon={<ShieldCheck className="h-3.5 w-3.5" />}
              >
                Activate
              </Button>
            ) : null}
          </div>
        )}
      />

      {/* Detail Drawer */}
      <Drawer
        open={Boolean(selectedId)}
        onClose={() => setSelectedId(null)}
        title={detail?.fullName ?? 'Applicant Details'}
        subtitle={detail?.email}
      >
        {loadingDetail || !detail ? (
          <p className="text-sm text-brand-muted">Loading applicant profile...</p>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={detail.status} />
              <Badge variant="brand">{detail.applicantType}</Badge>
              <Badge variant="neutral">{detail.profileCompletionPct}% complete</Badge>
            </div>

            <div className="rounded-[8px] border border-brand-border bg-brand-light/30 p-4 space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-brand-primary" />
                <span>{detail.organizationName || 'No organization specified'}</span>
              </div>
              <div className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-brand-primary" />
                <span>{detail.educationOrRole || 'No role / education listed'}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-brand-primary" />
                <span>
                  {[detail.city, detail.state, detail.country].filter(Boolean).join(', ') || 'Location not set'}
                </span>
              </div>
            </div>

            {detail.learningGoals && (
              <div className="space-y-1">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-brand-muted">
                  Learning Goals
                </h4>
                <p className="text-sm text-brand-text whitespace-pre-line">{detail.learningGoals}</p>
              </div>
            )}

            <div className="rounded-[8px] border border-brand-border p-4 space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-brand-muted">
                Booking Requests Summary
              </h4>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded bg-brand-light p-2">
                  <p className="text-base font-bold text-brand-text tabular-nums">{detail.bookingSummary.totalRequests}</p>
                  <p className="text-[11px] text-brand-muted">Total</p>
                </div>
                <div className="rounded bg-brand-light p-2">
                  <p className="text-base font-bold text-brand-text tabular-nums">{detail.bookingSummary.pendingRequests}</p>
                  <p className="text-[11px] text-brand-muted">Pending</p>
                </div>
                <div className="rounded bg-brand-light p-2">
                  <p className="text-base font-bold text-brand-text tabular-nums">{detail.bookingSummary.confirmedBookings}</p>
                  <p className="text-[11px] text-brand-muted">Confirmed</p>
                </div>
              </div>
              <p className="text-xs text-brand-muted">{detail.bookingSummary.note}</p>
            </div>
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        onConfirm={() =>
          statusTarget &&
          statusMutation.mutate({ id: statusTarget.id, status: statusTarget.nextStatus })
        }
        loading={statusMutation.isPending}
        variant={statusTarget?.nextStatus === 'SUSPENDED' ? 'danger' : 'primary'}
        title={
          statusTarget?.nextStatus === 'SUSPENDED' ? 'Suspend Applicant Account' : 'Activate Applicant Account'
        }
        message={
          statusTarget?.nextStatus === 'SUSPENDED'
            ? `Suspend ${statusTarget.fullName}'s access? They will not be able to sign in or submit bookings until reactivated.`
            : `Restore active access for ${statusTarget?.fullName}?`
        }
        confirmLabel={statusTarget?.nextStatus === 'SUSPENDED' ? 'Suspend Account' : 'Activate Account'}
      />
    </div>
  );
};
