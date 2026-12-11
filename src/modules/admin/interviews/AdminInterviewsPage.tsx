import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Calendar, Eye, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Button,
  DataTable,
  DataTableColumn,
  PageHeader,
  SearchBar,
  StatusBadge,
  Tabs,
} from '../../../shared/components';
import { useDebounce } from '../../../shared/hooks/useDebounce';
import { apiClient, getApiErrorMessage } from '../../../shared/services/apiClient';
import { ApiSuccessResponse, PaginationMeta } from '../../../shared/types/api.types';
import { formatInterviewDateTime } from '../../../shared/utils/formatters';

interface AdminInterviewRow {
  id: string;
  fullName: string;
  email: string;
  primaryExpertise: string | null;
  interviewStatus: string;
  interviewerName: string | null;
  interviewScheduledAt: string | null;
  interviewCompletedAt: string | null;
  interviewResult: string | null;
  interviewNotes: string | null;
}

export const AdminInterviewsPage: React.FC = () => {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [resultFilter, setResultFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 300);
  const navigate = useNavigate();

  const query = useQuery({
    queryKey: ['admin', 'interviews', statusFilter, resultFilter, dateFilter, debouncedSearch, page],
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<AdminInterviewRow[]>>(
        '/admin/interviews',
        {
          params: {
            page,
            limit: 10,
            status: statusFilter === 'ALL' ? undefined : statusFilter,
            result: resultFilter === 'ALL' ? undefined : resultFilter,
            date: dateFilter || undefined,
            search: debouncedSearch || undefined,
          },
        },
      );
      return { items: res.data.data, meta: res.data.meta as PaginationMeta };
    },
  });

  const columns: DataTableColumn<AdminInterviewRow>[] = [
    {
      key: 'trainer',
      header: 'Trainer',
      render: (r) => (
        <div className="min-w-0">
          <p className="font-semibold text-brand-text">{r.fullName}</p>
          <p className="text-xs text-brand-muted break-all">{r.email}</p>
          {r.primaryExpertise && (
            <p className="text-xs text-brand-primary mt-0.5">{r.primaryExpertise}</p>
          )}
        </div>
      ),
    },
    {
      key: 'interviewer',
      header: 'Interviewer',
      render: (r) => (
        <span className="text-sm text-brand-text">
          {r.interviewerName || <span className="text-brand-muted">Not assigned</span>}
        </span>
      ),
    },
    {
      key: 'scheduledAt',
      header: 'Scheduled Date & Time',
      render: (r) => (
        <span className="text-sm text-brand-text">
          {r.interviewScheduledAt ? (
            formatInterviewDateTime(r.interviewScheduledAt)
          ) : (
            <span className="text-brand-muted">—</span>
          )}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Interview Status',
      render: (r) => <StatusBadge status={r.interviewStatus || 'NOT_SCHEDULED'} />,
    },
    {
      key: 'result',
      header: 'Result',
      render: (r) =>
        r.interviewResult ? (
          <StatusBadge status={r.interviewResult} />
        ) : (
          <span className="text-xs text-brand-muted">Pending</span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Trainer Interviews"
        description="View all scheduled and completed trainer interviews. Newest scheduled interviews appear at the top."
        breadcrumbs={[{ label: 'Admin', to: '/admin/dashboard' }, { label: 'Interviews' }]}
      />

      <Tabs
        value={statusFilter}
        onChange={setStatusFilter}
        items={[
          { value: 'ALL', label: 'All Interviews' },
          { value: 'SCHEDULED', label: 'Scheduled' },
          { value: 'COMPLETED', label: 'Completed' },
          { value: 'NOT_SCHEDULED', label: 'Not Scheduled' },
        ]}
      />

      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <div className="flex-1 max-w-md">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search by trainer name, email, or interviewer..."
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex items-center">
            <Calendar className="h-4 w-4 text-brand-muted absolute left-3 pointer-events-none" />
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="rounded-control border border-brand-border bg-white pl-9 pr-3 py-2 text-xs text-brand-text focus:border-brand-primary focus:outline-none"
              aria-label="Filter by interview date"
            />
          </div>
          {dateFilter && (
            <Button
              size="sm"
              variant="outline"
              icon={<X className="h-3.5 w-3.5" />}
              onClick={() => setDateFilter('')}
            >
              Clear
            </Button>
          )}
        </div>

        <select
          value={resultFilter}
          onChange={(e) => setResultFilter(e.target.value)}
          className="rounded-control border border-brand-border bg-white px-3 py-2 text-xs text-brand-text focus:border-brand-primary focus:outline-none"
          aria-label="Filter by interview result"
        >
          <option value="ALL">All Results</option>
          <option value="PASSED">Passed</option>
          <option value="ON_HOLD">On Hold</option>
          <option value="FAILED">Failed</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        rows={query.data?.items ?? []}
        rowKey={(r) => r.id}
        loading={query.isLoading}
        error={query.error ? getApiErrorMessage(query.error) : null}
        onRetry={() => query.refetch()}
        emptyTitle="No interviews found"
        emptyDescription="Interviews matching your selected status, date, or search filter will appear here."
        pagination={
          query.data?.meta
            ? {
                page: query.data.meta.page,
                totalPages: query.data.meta.totalPages,
                totalItems: query.data.meta.total,
                onPageChange: setPage,
              }
            : undefined
        }
        rowActions={(row) => (
          <Button
            size="sm"
            variant="outline"
            icon={<Eye className="h-3.5 w-3.5" />}
            onClick={() => navigate(`/admin/trainers/${row.id}`)}
          >
            Manage
          </Button>
        )}
      />
    </div>
  );
};
