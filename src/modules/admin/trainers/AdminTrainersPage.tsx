import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, Plus } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Button,
  DataTable,
  DataTableColumn,
  Input,
  Modal,
  PageHeader,
  SearchBar,
  StatusBadge,
  Tabs,
  Textarea,
} from '../../../shared/components';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { useAuthStore } from '../../../shared/stores/authStore';
import { useDebounce } from '../../../shared/hooks/useDebounce';
import { apiClient, getApiErrorMessage } from '../../../shared/services/apiClient';
import { ApiSuccessResponse, PaginationMeta } from '../../../shared/types/api.types';

interface AdminTrainerRow {
  id: string;
  fullName: string;
  email: string;
  primaryExpertise: string | null;
  city: string | null;
  accountStatus: string;
  profileApprovalStatus: string;
  isPublished: boolean;
  profileCompletionPct: number;
  skillsCount: number;
  approvedDemosCount: number;
  pendingDemosCount: number;
  onboardingProgress?: {
    completedStepsCount: number;
    totalStepsCount: number;
    nextPendingStep: string;
  };
}

export const AdminTrainersPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState(() => searchParams.get('search') || '');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 300);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const canAddTrainer = useAuthStore((state) => state.user?.permissions.includes('admin.trainers.approve'));
  const [addOpen, setAddOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [headline, setHeadline] = useState('');
  const [primaryExpertise, setPrimaryExpertise] = useState('');
  const [experienceYears, setExperienceYears] = useState('');
  const [city, setCity] = useState('');
  const [expectedFee, setExpectedFee] = useState('');
  const [bio, setBio] = useState('');

  const createTrainerMutation = useMutation({
    mutationFn: () =>
      apiClient.post('/admin/trainers', {
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        headline: headline.trim() || undefined,
        primaryExpertise: primaryExpertise.trim() || undefined,
        totalExperienceYears: experienceYears.trim() ? Number(experienceYears) : undefined,
        city: city.trim() || undefined,
        expectedFee: expectedFee ? Number(expectedFee) : undefined,
        bio: bio.trim() || undefined,
      }),
    onSuccess: (response) => {
      useToastStore.getState().showToast('Draft saved. Send an invite when ready.', 'success');
      setAddOpen(false);
      setFullName('');
      setEmail('');
      setPhone('');
      setHeadline('');
      setPrimaryExpertise('');
      setCity('');
      setExpectedFee('');
      setExperienceYears('');
      setBio('');
      queryClient.invalidateQueries({ queryKey: ['admin', 'trainers'] });
      navigate(`/admin/trainers/${response.data.data.id}`);
    },
    onError: (err) => useToastStore.getState().showToast(getApiErrorMessage(err), 'error'),
  });

  useEffect(() => {
    const q = searchParams.get('search');
    if (q !== null) {
      setSearch(q);
      setPage(1);
    }
  }, [searchParams]);

  const query = useQuery({
    queryKey: ['admin', 'trainers', statusFilter, page, debouncedSearch],
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<AdminTrainerRow[]>>('/admin/trainers', {
        params: {
          page,
          limit: 10,
          search: debouncedSearch || undefined,
          accountStatus: statusFilter === 'ALL' ? undefined : statusFilter,
        },
      });
      return { items: res.data.data, meta: res.data.meta as PaginationMeta };
    },
  });

  const columns: DataTableColumn<AdminTrainerRow>[] = [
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
      key: 'accountStatus',
      header: 'Account',
      render: (r) => <StatusBadge status={r.accountStatus} />,
    },
    {
      key: 'profile',
      header: 'Onboarding Progress',
      render: (r) => (
        <div className="space-y-1.5 min-w-[170px]">
          <div className="flex items-center justify-between gap-2">
            <StatusBadge status={r.profileApprovalStatus} />
            <span className="text-xs font-semibold text-brand-primary tabular-nums">
              {r.profileCompletionPct}%
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-brand-border overflow-hidden">
            <div
              className="h-full bg-brand-primary rounded-full"
              style={{ width: `${r.profileCompletionPct}%` }}
            />
          </div>
          <p className="text-[11px] text-brand-muted tabular-nums">
            {r.onboardingProgress
              ? `${r.onboardingProgress.completedStepsCount}/${r.onboardingProgress.totalStepsCount} steps · ${r.onboardingProgress.nextPendingStep}`
              : `${r.skillsCount} skills • ${r.approvedDemosCount} approved demos`}
          </p>
        </div>
      ),
    },
    {
      key: 'published',
      header: 'Public Status',
      render: (r) => (
        <StatusBadge status={r.isPublished ? 'PUBLISHED' : 'UNPUBLISHED'} />
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Trainer Management & Verification"
        description="Review registrations, approve trainer accounts, verify profiles & skill demos, and control public publishing."
        breadcrumbs={[{ label: 'Admin', to: '/admin/dashboard' }, { label: 'Trainer Management' }]}
        actions={canAddTrainer && (
          <Button
            size="sm"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setSearch('');
              setAddOpen(true);
            }}
          >
            Add Trainer
          </Button>
        )}
      />

      <Tabs
        value={statusFilter}
        onChange={(next) => {
          setStatusFilter(next);
          setPage(1);
        }}
        items={[
          { value: 'ALL', label: 'All Trainers' },
          { value: 'PENDING_APPROVAL', label: 'Pending Review' },
          { value: 'MORE_INFO_REQUIRED', label: 'Info Needed' },
          { value: 'APPROVED', label: 'Approved' },
          { value: 'REJECTED', label: 'Rejected' },
          { value: 'SUSPENDED', label: 'Deactivated' },
        ]}
      />

      <div className="max-w-md">
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          placeholder="Search by trainer name, email, city, or expertise..."
        />
      </div>

      <DataTable
        columns={columns}
        rows={query.data?.items ?? []}
        rowKey={(r) => r.id}
        loading={query.isLoading}
        error={query.error ? getApiErrorMessage(query.error) : null}
        onRetry={() => query.refetch()}
        emptyTitle="No trainers in this queue"
        emptyDescription="Trainers matching your current filter will appear here."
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
            View Profile
          </Button>
        )}
      />

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Trainer"
        footer={
          <>
            <Button variant="outline" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button
              loading={createTrainerMutation.isPending}
              disabled={!fullName.trim() || !email.trim()}
              onClick={() => createTrainerMutation.mutate()}
            >
              Save Unpublished Draft
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Full Name *"
              autoComplete="off"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Trainer full name"
            />
            <Input
              label="Email Address *"
              type="email"
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="trainer@example.com"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Phone Number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
            />
            <Input
              label="City / Location"
              autoComplete="off"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. Bengaluru"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Headline"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="e.g. Senior Java & Cloud Trainer"
            />
            <Input
              label="Primary Expertise"
              value={primaryExpertise}
              onChange={(e) => setPrimaryExpertise(e.target.value)}
              placeholder="e.g. Java, Spring Boot, AWS"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Experience (Years)"
              type="number"
              min={0}
              value={experienceYears}
              onChange={(e) => setExperienceYears(e.target.value)}
            />
            <Input
              label="Expected Fee (INR)"
              type="number"
              min={0}
              value={expectedFee}
              onChange={(e) => setExpectedFee(e.target.value)}
              placeholder="e.g. 5000"
            />
          </div>
          <Textarea
            label="Professional Bio"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Brief background and teaching experience..."
          />
          <p className="text-xs text-brand-muted">This profile stays private. Saving does not send an invite or approve the trainer.</p>
        </div>
      </Modal>
    </div>
  );
};
