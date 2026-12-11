import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Eye, Layers, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Badge,
  Button,
  DataTable,
  DataTableColumn,
  Drawer,
  ErrorState,
  Input,
  LoadingSkeleton,
  Modal,
  MultiSelect,
  PageHeader,
  SearchBar,
  Select,
  StatusBadge,
  Switch,
  Tabs,
  Textarea,
} from '../../../shared/components';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { useDebounce } from '../../../shared/hooks/useDebounce';
import { apiClient, getApiErrorMessage } from '../../../shared/services/apiClient';
import { ApiSuccessResponse, PaginationMeta } from '../../../shared/types/api.types';

interface AdminOfferingRow {
  id: string;
  trainerProfileId: string;
  trainerName: string;
  trainerEmail: string;
  trainerAccountStatus: string;
  skillName: string;
  categoryName: string;
  trainingMode: 'ONLINE' | 'OFFLINE';
  trainingType: 'ONE_TO_ONE' | 'SMALL_BATCH' | 'GROUP' | 'CORPORATE';
  title: string;
  description: string | null;
  courseDurationValue: number;
  courseDurationUnit: string;
  totalSessions: number;
  price: number;
  adminDisplayPrice: number | null;
  currency: string;
  minBatchSize: number;
  maxBatchSize: number;
  isActive: boolean;
  complianceNotes: string | null;
  availabilityRulesCount: number;
  openBatchesCount: number;
}

interface BatchPresetEntry {
  label?: string;
  min: number;
  max: number;
  editable: boolean;
}

interface TrainingConfigPayload {
  supportedModes: string[];
  defaultPlatforms: string[];
  defaultTimeZone: string;
  supportedCurrencies: string[];
  minOfferingPrice: number;
  batchPresets: Record<string, BatchPresetEntry>;
  pricingNote: string;
}

function toPresetKey(label: string): string {
  return label
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function formatPresetTitle(key: string, preset?: BatchPresetEntry): string {
  if (preset?.label && preset.label.trim()) return preset.label.trim();
  return key.replace(/_/g, ' ');
}

interface CategorySummary {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  skillsCount: number;
  totalOfferings: number;
  activeOfferings: number;
  onlineOfferings: number;
  offlineOfferings: number;
}

export const AdminTrainingPage: React.FC = () => {
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.showToast);
  const [searchParams, setSearchParams] = useSearchParams();

  const VALID_TABS = new Set(['offerings', 'categories', 'modes', 'capacities', 'pricing']);
  const tabParam = searchParams.get('tab');
  const activeTab = tabParam && VALID_TABS.has(tabParam) ? tabParam : 'offerings';

  const [search, setSearch] = useState(() => searchParams.get('search') || '');
  const [modeFilter, setModeFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 300);

  useEffect(() => {
    const q = searchParams.get('search');
    if (q !== null) {
      setSearch(q);
      setPage(1);
    }
  }, [searchParams]);

  const resetOfferingsFilters = () => {
    setSearch('');
    setModeFilter('');
    setTypeFilter('');
    setStatusFilter('');
    setPage(1);
  };

  const [inspectRow, setInspectRow] = useState<AdminOfferingRow | null>(null);
  const [adminDisplayPriceInput, setAdminDisplayPriceInput] = useState('');
  const [complianceModal, setComplianceModal] = useState<{
    row: AdminOfferingRow;
    nextActive: boolean;
  } | null>(null);
  const [complianceNotes, setComplianceNotes] = useState('');

  const _offeringsQuery = useQuery({
    queryKey: ['admin', 'offerings', page, debouncedSearch, modeFilter, typeFilter, statusFilter],
    enabled: activeTab === 'offerings',
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<AdminOfferingRow[]>>('/admin/offerings', {
        params: {
          page,
          limit: 10,
          search: debouncedSearch || undefined,
          trainingMode: modeFilter || undefined,
          trainingType: typeFilter || undefined,
          isActive: statusFilter || undefined,
        },
      });
      return { items: res.data.data, meta: res.data.meta as PaginationMeta };
    },
  });

  const configQuery = useQuery({
    queryKey: ['admin', 'training-config'],
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<
        ApiSuccessResponse<{
          config: TrainingConfigPayload;
          categoriesSummary: CategorySummary[];
        }>
      >('/admin/training-config');
      return res.data.data;
    },
  });

  const [configDraft, setConfigDraft] = useState<TrainingConfigPayload | null>(null);
  const [isConfigDirty, setIsConfigDirty] = useState(false);
  const [newModeInput, setNewModeInput] = useState('');
  const [newPlatformInput, setNewPlatformInput] = useState('');
  const [newCurrencyInput, setNewCurrencyInput] = useState('');
  const [newPresetName, setNewPresetName] = useState('');
  const [newPresetMin, setNewPresetMin] = useState('1');
  const [newPresetMax, setNewPresetMax] = useState('10');
  const [newPresetEditable, setNewPresetEditable] = useState(true);

  useEffect(() => {
    if (configQuery.data?.config && !isConfigDirty) {
      setConfigDraft(configQuery.data.config);
    }
  }, [configQuery.data, isConfigDirty]);

  const updateConfigDraft = (
    updater: (prev: TrainingConfigPayload) => TrainingConfigPayload,
  ) => {
    setIsConfigDirty(true);
    setConfigDraft((prev) => (prev ? updater(prev) : prev));
  };

  const complianceMutation = useMutation({
    mutationFn: ({ id, isActive, notes }: { id: string; isActive: boolean; notes?: string | null }) =>
      apiClient.patch(`/admin/offerings/${id}/compliance`, {
        isActive,
        complianceNotes: notes || null,
      }),
    onSuccess: async () => {
      showToast('Offering compliance status updated', 'success');
      setComplianceModal(null);
      setComplianceNotes('');
      setInspectRow(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'offerings'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] }),
      ]);
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const displayPricingMutation = useMutation({
    mutationFn: ({ id, adminDisplayPrice }: { id: string; adminDisplayPrice: number | null }) =>
      apiClient.patch<ApiSuccessResponse<AdminOfferingRow>>(`/admin/offerings/${id}/pricing`, {
        adminDisplayPrice,
      }),
    onSuccess: async (res) => {
      showToast('Applicant display price updated', 'success');
      setInspectRow(res.data.data);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'offerings'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] }),
      ]);
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const saveConfigMutation = useMutation({
    mutationFn: (payload: TrainingConfigPayload) =>
      apiClient.put<
        ApiSuccessResponse<{ config: TrainingConfigPayload; categoriesSummary: CategorySummary[] }>
      >('/admin/training-config', payload),
    onSuccess: async (res) => {
      if (res.data?.data?.config) {
        setConfigDraft(res.data.data.config);
      }
      setIsConfigDirty(false);
      showToast('Platform training configuration updated', 'success');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'training-config'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'settings'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] }),
      ]);
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const handleAddCustomMode = () => {
    const cleaned = newModeInput.trim().toUpperCase().replace(/\s+/g, '_');
    if (!cleaned || !configDraft) return;
    if (configDraft.supportedModes.some((m) => m.toUpperCase() === cleaned)) {
      showToast(`${cleaned} is already added`, 'warning');
      return;
    }
    updateConfigDraft((prev) => ({
      ...prev,
      supportedModes: [...prev.supportedModes, cleaned],
    }));
    setNewModeInput('');
  };

  const handleAddCustomPlatform = () => {
    const cleaned = newPlatformInput.trim();
    if (!cleaned || !configDraft) return;
    if (configDraft.defaultPlatforms.some((p) => p.toLowerCase() === cleaned.toLowerCase())) {
      showToast(`${cleaned} is already added`, 'warning');
      return;
    }
    updateConfigDraft((prev) => ({
      ...prev,
      defaultPlatforms: [...prev.defaultPlatforms, cleaned],
    }));
    setNewPlatformInput('');
  };

  const handleAddCustomCurrency = () => {
    const cleaned = newCurrencyInput.trim().toUpperCase();
    if (cleaned.length < 2 || !configDraft) {
      showToast('Enter a valid 3-letter currency code (e.g., INR, USD, AED)', 'warning');
      return;
    }
    if (configDraft.supportedCurrencies.some((c) => c.toUpperCase() === cleaned)) {
      showToast(`${cleaned} is already added`, 'warning');
      return;
    }
    updateConfigDraft((prev) => ({
      ...prev,
      supportedCurrencies: [...prev.supportedCurrencies, cleaned],
    }));
    setNewCurrencyInput('');
  };

  const handleAddBatchPreset = () => {
    if (!configDraft) return;
    const label = newPresetName.trim();
    const key = toPresetKey(label);
    if (!label || !key) {
      showToast('Please enter a format name (e.g., Bootcamp, Small Batch, 1-on-1)', 'warning');
      return;
    }
    if (configDraft.batchPresets[key]) {
      showToast(`Format "${label}" already exists`, 'warning');
      return;
    }
    const min = Math.max(1, Number(newPresetMin) || 1);
    const max = Math.max(min, Number(newPresetMax) || min);
    updateConfigDraft((prev) => ({
      ...prev,
      batchPresets: {
        ...prev.batchPresets,
        [key]: { label, min, max, editable: newPresetEditable },
      },
    }));
    setNewPresetName('');
    setNewPresetMin('1');
    setNewPresetMax('10');
    setNewPresetEditable(true);
  };

  const _offeringColumns: DataTableColumn<AdminOfferingRow>[] = [
    ...([] as DataTableColumn<AdminOfferingRow>[]),
    {
      key: 'title',
      header: 'Offering & Skill',
      render: (r) => (
        <div className="min-w-0">
          <p className="font-semibold text-brand-text">{r.title}</p>
          <p className="text-xs text-brand-primary">
            {r.skillName} · {r.categoryName}
          </p>
        </div>
      ),
    },
    {
      key: 'trainer',
      header: 'Trainer',
      render: (r) => (
        <div className="min-w-0">
          <p className="font-medium text-brand-text">{r.trainerName}</p>
          <p className="text-xs text-brand-muted break-all">{r.trainerEmail}</p>
        </div>
      ),
    },
    {
      key: 'format',
      header: 'Mode & Format',
      render: (r) => (
        <div className="flex flex-wrap gap-1.5">
          <Badge>{r.trainingMode}</Badge>
          <Badge variant="info">{r.trainingType.replace(/_/g, ' ')}</Badge>
        </div>
      ),
    },
    {
      key: 'capacity',
      header: 'Capacity & Pricing',
      render: (r) => (
        <div className="text-xs tabular-nums space-y-0.5">
          <p className="text-brand-muted">
            Trainer Quoted:{' '}
            <strong className="text-brand-text">
              {r.currency} {r.price.toLocaleString()}
            </strong>
          </p>
          <p className="text-brand-primary font-semibold">
            Applicant Price:{' '}
            {r.adminDisplayPrice !== null
              ? `${r.currency} ${r.adminDisplayPrice.toLocaleString()}`
              : 'Quote on Booking'}
          </p>
          <p className="text-brand-muted">
            {r.minBatchSize === r.maxBatchSize
              ? `${r.maxBatchSize} seat`
              : `${r.minBatchSize}–${r.maxBatchSize} seats`}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusBadge status={r.isActive ? 'ACTIVE' : 'INACTIVE'} />,
    },
  ];

  const categoryColumns: DataTableColumn<CategorySummary>[] = [
    {
      key: 'name',
      header: 'Category',
      render: (c) => <span className="font-semibold text-brand-text">{c.name}</span>,
    },
    {
      key: 'skills',
      header: 'Skills',
      render: (c) => <span className="tabular-nums">{c.skillsCount}</span>,
    },
    {
      key: 'offerings',
      header: 'Active / Total Offerings',
      render: (c) => (
        <span className="tabular-nums font-medium text-brand-primary">
          {c.activeOfferings} / {c.totalOfferings}
        </span>
      ),
    },
    {
      key: 'modes',
      header: 'Online / Offline Split',
      render: (c) => (
        <span className="text-xs text-brand-muted tabular-nums">
          {c.onlineOfferings} Online · {c.offlineOfferings} Offline
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (c) => <StatusBadge status={c.isActive ? 'ACTIVE' : 'INACTIVE'} />,
    },
  ];

  const readyTrainersQuery = useQuery({
    queryKey: ['admin', 'ready-trainers-100', debouncedSearch],
    enabled: activeTab === 'offerings',
    queryFn: async () => {
      const res = await apiClient.get<
        ApiSuccessResponse<
          Array<{
            id: string;
            fullName: string;
            email: string;
            primaryExpertise: string | null;
            profileCompletionPct: number;
            isPublished: boolean;
            accountStatus: string;
          }>
        >
      >('/admin/trainers', {
        params: {
          accountStatus: 'APPROVED',
          search: debouncedSearch || undefined,
          limit: 100,
        },
      });
      const all = Array.isArray(res.data.data) ? res.data.data : [];
      return all.filter((t) => t.profileCompletionPct === 100);
    },
  });

  void _offeringsQuery;
  void _offeringColumns;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Training Management & Platform Configuration"
        description="Govern trainer offerings across the catalog and configure platform modes, capacity rules, and pricing guidelines."
        breadcrumbs={[{ label: 'Admin', to: '/admin/dashboard' }, { label: 'Training Management' }]}
      />

      <Tabs
        value={activeTab}
        onChange={(next) => {
          setPage(1);
          setSearchParams(next === 'offerings' ? {} : { tab: next });
        }}
        items={[
          { label: 'Active Offerings & Catalog', value: 'offerings', count: readyTrainersQuery.data?.length },
          { label: 'Course Categories', value: 'categories' },
          { label: 'Training Modes', value: 'modes' },
          { label: 'Formats & Batch Sizes', value: 'capacities' },
          { label: 'Pricing Configuration', value: 'pricing' },
        ]}
      />

      {activeTab === 'offerings' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <SearchBar
              value={search}
              onChange={(val) => {
                setSearch(val);
                setPage(1);
              }}
              placeholder="Search title, skill, trainer..."
            />
            <Select
              aria-label="Filter mode"
              options={[
                { label: 'All Modes', value: '' },
                { label: 'Online', value: 'ONLINE' },
                { label: 'Offline', value: 'OFFLINE' },
              ]}
              value={modeFilter}
              onChange={(e) => {
                setModeFilter(e.target.value);
                setPage(1);
              }}
            />
            <Select
              aria-label="Filter format"
              options={[
                { label: 'All Formats', value: '' },
                { label: 'One-to-One', value: 'ONE_TO_ONE' },
                { label: 'Small Batch', value: 'SMALL_BATCH' },
                { label: 'Group', value: 'GROUP' },
                { label: 'Corporate', value: 'CORPORATE' },
              ]}
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
            />
            <Select
              aria-label="Filter status"
              options={[
                { label: 'All Statuses', value: '' },
                { label: 'Active Only', value: 'true' },
                { label: 'Inactive Only', value: 'false' },
              ]}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            />
            <Button
              variant="outline"
              icon={<RotateCcw className="h-4 w-4" />}
              disabled={!search && !modeFilter && !typeFilter && !statusFilter}
              onClick={resetOfferingsFilters}
              fullWidth
            >
              Reset Filters
            </Button>
          </div>

          <DataTable
            columns={[
              {
                key: 'trainer',
                header: 'Trainer',
                render: (r) => (
                  <div>
                    <p className="font-semibold text-brand-text">{r.fullName}</p>
                    <p className="text-xs text-brand-muted">{r.email}</p>
                  </div>
                ),
              },
              {
                key: 'expertise',
                header: 'Primary Expertise',
                render: (r) => (
                  <span className="text-sm text-brand-text">
                    {r.primaryExpertise || '—'}
                  </span>
                ),
              },
              {
                key: 'completion',
                header: 'Profile',
                render: (r) => (
                  <Badge variant="success">{r.profileCompletionPct}%</Badge>
                ),
              },
              {
                key: 'published',
                header: 'Public Status',
                render: (r) => (
                  <StatusBadge status={r.isPublished ? 'PUBLISHED' : 'UNPUBLISHED'} />
                ),
              },
            ]}
            rows={readyTrainersQuery.data ?? []}
            rowKey={(r) => r.id}
            loading={readyTrainersQuery.isLoading}
            error={readyTrainersQuery.error ? getApiErrorMessage(readyTrainersQuery.error) : null}
            onRetry={() => readyTrainersQuery.refetch()}
            emptyTitle="No active offerings found"
            emptyDescription="Published trainer offerings and catalog items will appear here."
            rowActions={(row) => (
              <Link to={`/admin/trainers/${row.id}`}>
                <Button size="sm" variant="outline" icon={<Eye className="h-3.5 w-3.5" />}>
                  View Profile
                </Button>
              </Link>
            )}
          />
        </div>
      )}

      {activeTab === 'categories' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-card border border-brand-border bg-white p-4">
            <div className="flex items-center gap-2.5">
              <Layers className="h-5 w-5 text-brand-primary" />
              <div>
                <h2 className="text-sm font-semibold text-brand-text">
                  Course Categories &amp; Offering Adoption
                </h2>
                <p className="text-xs text-brand-muted">
                  Categories and underlying skills are maintained centrally in Skills &amp; Categories.
                </p>
              </div>
            </div>
            <Link to="/admin/skills">
              <Button size="sm" variant="outline">
                Manage Skills &amp; Categories
              </Button>
            </Link>
          </div>

          <DataTable
            columns={categoryColumns}
            rows={configQuery.data?.categoriesSummary ?? []}
            rowKey={(c) => c.id}
            loading={configQuery.isLoading}
            error={configQuery.error ? getApiErrorMessage(configQuery.error) : null}
            onRetry={() => configQuery.refetch()}
            emptyTitle="No categories configured"
            emptyDescription="Create categories in Skills & Categories."
          />
        </div>
      )}

      {(activeTab === 'modes' || activeTab === 'capacities' || activeTab === 'pricing') && (
        <>
          {configQuery.isLoading || !configDraft ? (
            <LoadingSkeleton rows={4} />
          ) : configQuery.error ? (
            <ErrorState
              message={getApiErrorMessage(configQuery.error)}
              onRetry={() => configQuery.refetch()}
            />
          ) : (
            <div className="rounded-card border border-brand-border bg-white p-5 space-y-5">
              {activeTab === 'modes' && (
                <div className="space-y-5">
                  <div>
                    <div className="flex items-center gap-2 text-brand-primary font-semibold text-base">
                      <BookOpen className="h-4 w-4" />
                      <span>Platform Training Modes Configuration</span>
                    </div>
                    <p className="text-xs text-brand-muted mt-1">
                      Manually add, assign, or remove delivery modes and online meeting tools for
                      your marketplace. Nothing is pre-seeded unless you add and save it here.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
                    <div className="rounded-control border border-brand-border bg-brand-light/25 p-4 space-y-3 flex flex-col justify-between">
                      <div className="space-y-2">
                        <label className="block text-sm font-medium text-brand-text">
                          Assigned Delivery Modes
                        </label>
                        <div className="flex flex-wrap gap-2 min-h-[38px] rounded-control border border-brand-border bg-white px-3 py-2">
                          {configDraft.supportedModes.length === 0 ? (
                            <span className="text-xs text-brand-muted">
                              No delivery modes assigned yet.
                            </span>
                          ) : (
                            configDraft.supportedModes.map((mode) => (
                              <span
                                key={mode}
                                className="inline-flex items-center gap-1.5 rounded-full bg-brand-light px-2.5 py-1 text-xs font-medium text-brand-primary border border-brand-border"
                              >
                                {mode.replace(/_/g, ' ')}
                                <button
                                  type="button"
                                  aria-label={`Remove ${mode}`}
                                  onClick={() =>
                                    updateConfigDraft((prev) => ({
                                      ...prev,
                                      supportedModes: prev.supportedModes.filter((m) => m !== mode),
                                    }))
                                  }
                                  className="hover:text-brand-text leading-none"
                                >
                                  ×
                                </button>
                              </span>
                            ))
                          )}
                        </div>
                        <p className="text-xs text-brand-muted">
                          {configDraft.supportedModes.length} delivery mode(s) enabled
                        </p>
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <Input
                          placeholder="Add mode (e.g., Online, Offline, Hybrid)"
                          value={newModeInput}
                          onChange={(e) => setNewModeInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddCustomMode();
                            }
                          }}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          icon={<Plus className="h-4 w-4" />}
                          onClick={handleAddCustomMode}
                          className="shrink-0"
                        >
                          Add Mode
                        </Button>
                      </div>
                    </div>

                    <div className="rounded-control border border-brand-border bg-brand-light/25 p-4 space-y-3">
                      <Select
                        label="Default Platform Time Zone"
                        options={[
                          { label: 'Asia/Kolkata (IST)', value: 'Asia/Kolkata' },
                          { label: 'UTC', value: 'UTC' },
                          { label: 'America/New_York (EST)', value: 'America/New_York' },
                          { label: 'Europe/London (GMT/BST)', value: 'Europe/London' },
                          { label: 'Asia/Singapore (SGT)', value: 'Asia/Singapore' },
                          { label: 'Asia/Dubai (GST)', value: 'Asia/Dubai' },
                        ]}
                        value={configDraft.defaultTimeZone}
                        onChange={(e) =>
                          updateConfigDraft((prev) => ({
                            ...prev,
                            defaultTimeZone: e.target.value,
                          }))
                        }
                      />
                      <p className="text-xs text-brand-muted">
                        Used as the default timezone when trainers set weekly schedules and learners
                        view session times.
                      </p>
                    </div>
                  </div>

                  <div className="rounded-control border border-brand-border bg-brand-light/25 p-4 space-y-3">
                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-brand-text">
                        Assigned Online Meeting Platforms
                      </label>
                      <div className="flex flex-wrap gap-2 min-h-[38px] rounded-control border border-brand-border bg-white px-3 py-2">
                        {configDraft.defaultPlatforms.length === 0 ? (
                          <span className="text-xs text-brand-muted">
                            No meeting platforms assigned yet.
                          </span>
                        ) : (
                          configDraft.defaultPlatforms.map((platform) => (
                            <span
                              key={platform}
                              className="inline-flex items-center gap-1.5 rounded-full bg-brand-light px-2.5 py-1 text-xs font-medium text-brand-primary border border-brand-border"
                            >
                              {platform}
                              <button
                                type="button"
                                aria-label={`Remove ${platform}`}
                                onClick={() =>
                                  updateConfigDraft((prev) => ({
                                    ...prev,
                                    defaultPlatforms: prev.defaultPlatforms.filter((p) => p !== platform),
                                  }))
                                }
                                className="hover:text-brand-text leading-none"
                              >
                                ×
                              </button>
                            </span>
                          ))
                        )}
                      </div>
                      <p className="text-xs text-brand-muted">
                        {configDraft.defaultPlatforms.length} platform(s) assigned
                      </p>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2 max-w-xl">
                      <Input
                        placeholder="Add custom meeting platform (e.g., Zoho Meeting)"
                        value={newPlatformInput}
                        onChange={(e) => setNewPlatformInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCustomPlatform();
                          }
                        }}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        icon={<Plus className="h-4 w-4" />}
                        onClick={handleAddCustomPlatform}
                        className="shrink-0"
                      >
                        Add Platform
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'capacities' && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-base font-semibold text-brand-text">
                      Training Formats &amp; Batch Capacity Policies
                    </h2>
                    <p className="text-xs text-brand-muted mt-0.5">
                      Manually add any training size or format (such as 1-on-1, Small Batch,
                      Weekend Bootcamp, Group, or Corporate Cohort), adjust min/max seats, or remove
                      formats you do not offer.
                    </p>
                  </div>

                  {/* Manual Add Format / Batch Size Card */}
                  <div className="rounded-card border border-dashed border-brand-primary/40 bg-[#FBF6F6] p-4 space-y-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-brand-primary">
                      Add New Training Format / Batch Size
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
                      <div className="lg:col-span-2">
                        <Input
                          label="Format Name"
                          placeholder="e.g., 1-on-1, Small Batch, Bootcamp, Corporate"
                          value={newPresetName}
                          onChange={(e) => setNewPresetName(e.target.value)}
                        />
                      </div>
                      <Input
                        label="Min Seats"
                        type="number"
                        min={1}
                        value={newPresetMin}
                        onChange={(e) => setNewPresetMin(e.target.value)}
                      />
                      <Input
                        label="Max Seats"
                        type="number"
                        min={1}
                        value={newPresetMax}
                        onChange={(e) => setNewPresetMax(e.target.value)}
                      />
                      <Button
                        type="button"
                        icon={<Plus className="h-4 w-4" />}
                        onClick={handleAddBatchPreset}
                        fullWidth
                      >
                        Add Size Format
                      </Button>
                    </div>
                    <Switch
                      label="Allow Trainers to Customize Seat Limits for This Format"
                      checked={newPresetEditable}
                      onChange={setNewPresetEditable}
                    />
                  </div>

                  {Object.keys(configDraft.batchPresets).length === 0 ? (
                    <div className="rounded-control border border-brand-border bg-brand-light/30 p-6 text-center space-y-1">
                      <p className="text-sm font-medium text-brand-text">
                        No training formats or batch sizes configured yet
                      </p>
                      <p className="text-xs text-brand-muted">
                        Use &ldquo;Add New Training Format / Batch Size&rdquo; above to add the
                        exact batch sizes you want trainers to offer, then click Save Platform
                        Configuration.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {Object.entries(configDraft.batchPresets).map(([key, preset]) => (
                        <div
                          key={key}
                          className="rounded-control border border-brand-border bg-brand-light/40 p-4 space-y-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="min-w-0">
                              <span className="font-semibold text-sm text-brand-primary">
                                {formatPresetTitle(key, preset)}
                              </span>
                              <p className="text-[11px] font-mono text-brand-muted">{key}</p>
                            </div>
                            <div className="flex items-center gap-3">
                              <Switch
                                label="Allow Custom Size"
                                checked={preset.editable}
                                onChange={(val) =>
                                  updateConfigDraft((prev) => ({
                                    ...prev,
                                    batchPresets: {
                                      ...prev.batchPresets,
                                      [key]: { ...prev.batchPresets[key], editable: val },
                                    },
                                  }))
                                }
                              />
                              <button
                                type="button"
                                aria-label={`Remove ${key}`}
                                title="Remove this batch format"
                                onClick={() =>
                                  updateConfigDraft((prev) => {
                                    const nextPresets = { ...prev.batchPresets };
                                    delete nextPresets[key];
                                    return { ...prev, batchPresets: nextPresets };
                                  })
                                }
                                className="p-2 rounded-control text-[#B91C1C] hover:bg-red-50 transition-colors"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                          <Input
                            label="Display Label"
                            value={preset.label ?? formatPresetTitle(key, preset)}
                            onChange={(e) =>
                              updateConfigDraft((prev) => ({
                                ...prev,
                                batchPresets: {
                                  ...prev.batchPresets,
                                  [key]: {
                                    ...prev.batchPresets[key],
                                    label: e.target.value,
                                  },
                                },
                              }))
                            }
                          />
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <Input
                              label="Min Seats"
                              type="number"
                              min={1}
                              value={String(preset.min)}
                              onChange={(e) =>
                                updateConfigDraft((prev) => ({
                                  ...prev,
                                  batchPresets: {
                                    ...prev.batchPresets,
                                    [key]: {
                                      ...prev.batchPresets[key],
                                      min: Math.max(1, Number(e.target.value || 1)),
                                    },
                                  },
                                }))
                              }
                            />
                            <Input
                              label="Max Seats"
                              type="number"
                              min={preset.min}
                              value={String(preset.max)}
                              onChange={(e) =>
                                updateConfigDraft((prev) => ({
                                  ...prev,
                                  batchPresets: {
                                    ...prev.batchPresets,
                                    [key]: {
                                      ...prev.batchPresets[key],
                                      max: Math.max(
                                        prev.batchPresets[key].min,
                                        Number(e.target.value || prev.batchPresets[key].min),
                                      ),
                                    },
                                  },
                                }))
                              }
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'pricing' && (
                <div className="space-y-4">
                  <h2 className="text-base font-semibold text-brand-text">
                    Pricing &amp; Currency Guidelines
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                    <div className="space-y-2.5">
                      <MultiSelect
                        label="Supported Currencies"
                        creatable
                        placeholder="Add currency codes below (e.g., INR, USD)..."
                        options={configDraft.supportedCurrencies.map((c) => ({ label: c, value: c }))}
                        value={configDraft.supportedCurrencies}
                        onChange={(vals) =>
                          updateConfigDraft((prev) => ({
                            ...prev,
                            supportedCurrencies: vals.map((v) => v.trim().toUpperCase()),
                          }))
                        }
                      />
                      <div className="flex gap-2">
                        <Input
                          placeholder="Add currency (e.g., AED)"
                          value={newCurrencyInput}
                          onChange={(e) => setNewCurrencyInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddCustomCurrency();
                            }
                          }}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          icon={<Plus className="h-4 w-4" />}
                          onClick={handleAddCustomCurrency}
                          className="shrink-0"
                        >
                          Add
                        </Button>
                      </div>
                    </div>
                    <Input
                      label="Recommended Minimum Offering Price"
                      type="number"
                      min={0}
                      value={String(configDraft.minOfferingPrice)}
                      onChange={(e) =>
                        updateConfigDraft((prev) => ({
                          ...prev,
                          minOfferingPrice: Number(e.target.value || 0),
                        }))
                      }
                    />
                  </div>
                  <Textarea
                    label="Platform Pricing Guideline Note"
                    value={configDraft.pricingNote}
                    onChange={(e) =>
                      updateConfigDraft((prev) => ({ ...prev, pricingNote: e.target.value }))
                    }
                  />
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-brand-border pt-4">
                <div>
                  {isConfigDirty ? (
                    <Badge variant="warning">
                      Unsaved changes — click Save Platform Configuration to apply
                    </Badge>
                  ) : (
                    <span className="text-xs text-brand-muted">
                      All configuration changes are synced with the platform database.
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 justify-end">
                  {isConfigDirty && configQuery.data?.config && (
                    <Button
                      variant="outline"
                      onClick={() => {
                        setConfigDraft(configQuery.data.config);
                        setIsConfigDirty(false);
                      }}
                    >
                      Discard Changes
                    </Button>
                  )}
                  <Button
                    loading={saveConfigMutation.isPending}
                    onClick={() => configDraft && saveConfigMutation.mutate(configDraft)}
                  >
                    Save Platform Configuration
                  </Button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Inspect Offering Drawer */}
      <Drawer
        open={Boolean(inspectRow)}
        onClose={() => setInspectRow(null)}
        title={inspectRow?.title || 'Offering Details'}
        subtitle={inspectRow ? `${inspectRow.trainerName} · ${inspectRow.skillName}` : undefined}
      >
        {inspectRow && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={inspectRow.isActive ? 'ACTIVE' : 'INACTIVE'} />
              <Badge>{inspectRow.trainingMode}</Badge>
              <Badge variant="info">{inspectRow.trainingType.replace(/_/g, ' ')}</Badge>
            </div>
            <div className="rounded-control border border-brand-border bg-brand-light p-3.5 space-y-1.5 text-xs tabular-nums">
              <p>
                <strong>Trainer Quoted Rate:</strong> {inspectRow.currency}{' '}
                {inspectRow.price.toLocaleString()}
              </p>
              <p>
                <strong>Applicant Display Price:</strong>{' '}
                {inspectRow.adminDisplayPrice !== null
                  ? `${inspectRow.currency} ${inspectRow.adminDisplayPrice.toLocaleString()}`
                  : 'Not set (Admin quotes at booking)'}
              </p>
              <p>
                <strong>Capacity:</strong> {inspectRow.minBatchSize} – {inspectRow.maxBatchSize}{' '}
                seats
              </p>
              <p>
                <strong>Duration:</strong> {inspectRow.courseDurationValue}{' '}
                {inspectRow.courseDurationUnit.toLowerCase()} ({inspectRow.totalSessions} sessions)
              </p>
              <p>
                <strong>Schedules Linked:</strong> {inspectRow.availabilityRulesCount} rules ·{' '}
                {inspectRow.openBatchesCount} batch groups
              </p>
            </div>
            <div className="rounded-control border border-brand-border p-3.5 space-y-2.5 bg-white">
              <p className="text-xs font-semibold text-brand-text">
                Set Official Applicant Display Price ({inspectRow.currency})
              </p>
              <Input
                label="Applicant Price (Leave blank for custom quote)"
                type="number"
                min={0}
                value={adminDisplayPriceInput}
                onChange={(e) => setAdminDisplayPriceInput(e.target.value)}
                placeholder="e.g., 10000"
              />
              <Button
                size="sm"
                fullWidth
                loading={displayPricingMutation.isPending}
                onClick={() =>
                  displayPricingMutation.mutate({
                    id: inspectRow.id,
                    adminDisplayPrice:
                      adminDisplayPriceInput.trim() === ''
                        ? null
                        : Number(adminDisplayPriceInput),
                  })
                }
              >
                Save Applicant Display Price
              </Button>
            </div>
            {inspectRow.description && (
              <div>
                <p className="text-xs font-semibold text-brand-muted uppercase mb-1">Curriculum</p>
                <p className="text-sm text-brand-text whitespace-pre-wrap">{inspectRow.description}</p>
              </div>
            )}
            {inspectRow.complianceNotes && (
              <div className="rounded-control border border-[#FECACA] bg-[#FEE2E2]/60 p-3 text-xs text-[#B91C1C]">
                <strong>Compliance Notes:</strong> {inspectRow.complianceNotes}
              </div>
            )}
          </div>
        )}
      </Drawer>

      {/* Compliance Toggle Modal */}
      <Modal
        open={Boolean(complianceModal)}
        onClose={() => setComplianceModal(null)}
        title={
          complianceModal?.nextActive
            ? 'Activate Training Offering'
            : 'Deactivate Non-Compliant Offering'
        }
        subtitle={complianceModal?.row.title}
        footer={
          <>
            <Button variant="outline" onClick={() => setComplianceModal(null)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button
              variant={complianceModal?.nextActive ? 'primary' : 'danger'}
              loading={complianceMutation.isPending}
              onClick={() =>
                complianceModal &&
                complianceMutation.mutate({
                  id: complianceModal.row.id,
                  isActive: complianceModal.nextActive,
                  notes: complianceNotes,
                })
              }
              className="w-full sm:w-auto"
            >
              {complianceModal?.nextActive ? 'Confirm Activation' : 'Confirm Deactivation'}
            </Button>
          </>
        }
      >
        <Textarea
          label="Compliance Notes (Shown to Trainer)"
          placeholder="Explain policy, pricing, or description changes required..."
          value={complianceNotes}
          onChange={(e) => setComplianceNotes(e.target.value)}
        />
      </Modal>
    </div>
  );
};
