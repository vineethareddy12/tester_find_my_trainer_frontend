import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  CalendarCheck2,
  Clock,
  Eye,
  Info,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import {
  Badge,
  Button,
  DataTable,
  DataTableColumn,
  DatePicker,
  Drawer,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  PageHeader,
  SearchBar,
  Select,
  StatusBadge,
  Tabs,
  TimePicker,
} from '../../../shared/components';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { useDebounce } from '../../../shared/hooks/useDebounce';
import { apiClient, getApiErrorMessage } from '../../../shared/services/apiClient';
import { ApiSuccessResponse, PaginationMeta } from '../../../shared/types/api.types';

interface TrainerFilterOption {
  id: string;
  fullName: string;
}

interface SkillFilterOption {
  id: string;
  name: string;
}

interface OfferingSnapshot {
  id: string;
  title: string;
  trainingType: string;
  price: number;
  currency: string;
  minBatchSize: number;
  maxBatchSize: number;
  courseDurationValue: number;
  courseDurationUnit: string;
  totalSessions: number;
  isActive: boolean;
}

interface AdminRuleRow {
  id: string;
  trainerProfileId: string;
  trainerName: string;
  trainerEmail: string;
  skillName: string;
  categoryName: string;
  offeringTitle: string | null;
  offering: OfferingSnapshot | null;
  trainingMode: 'ONLINE' | 'OFFLINE';
  daysOfWeek: string[];
  startTime: string;
  endTime: string;
  timeZone: string;
  timeZoneShort: string;
  sessionDurationMinutes: number;
  capacity: number;
  effectiveStartDate: string;
  effectiveEndDate: string;
  isActive: boolean;
  notes: string | null;
  upcomingSlotsCount: number;
}

interface AdminSlotRow {
  id: string;
  trainerName: string;
  trainerEmail: string;
  skillName: string;
  offeringTitle: string | null;
  offering: OfferingSnapshot | null;
  trainingMode: 'ONLINE' | 'OFFLINE';
  slotDate: string;
  startTime: string;
  endTime: string;
  timeZone: string;
  timeZoneShort: string;
  totalCapacity: number;
  bookedSeats: number;
  remainingSeats: number;
  status: string;
}

interface AdminConflictRow {
  trainerProfileId: string;
  trainerName: string;
  trainerEmail: string;
  ruleA: AdminRuleRow;
  ruleB: AdminRuleRow;
  sampleConflictDate: string;
}

interface AdminBlockedRow {
  id: string;
  trainerName: string;
  trainerEmail: string;
  startDate: string;
  endDate: string;
  allDay: boolean;
  startTime: string | null;
  endTime: string | null;
  reason: string | null;
}

const TAB_GUIDE: Record<string, string> = {
  calendars:
    'Recurring weekly teaching schedules created by trainers, showing each skill, mode, linked course offering, time window, and total generated slots.',
  slots:
    'Concrete date-by-date bookable sessions generated from Trainer Calendars (excluding holidays), with live seat availability (Remaining / Total) and offering fee.',
  conflicts:
    'Automated schedule overlap check across all active trainer rules (comparing UTC-normalized times across skills and modes).',
  blocked:
    'Personal holidays or partial unavailable hours registered by trainers — bookable slots on these dates are hidden automatically.',
};

export const AdminAvailabilityPage: React.FC = () => {
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.showToast);
  const [searchParams, setSearchParams] = useSearchParams();

  const [activeTab, setActiveTab] = useState('calendars');
  const [search, setSearch] = useState(() => searchParams.get('search') || '');
  const debouncedSearch = useDebounce(search, 300);
  const [trainerFilter, setTrainerFilter] = useState('');
  const [skillFilter, setSkillFilter] = useState('');
  const [modeFilter, setModeFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [fromTime, setFromTime] = useState('');
  const [toTime, setToTime] = useState('');
  const [page, setPage] = useState(1);

  const [inspectRule, setInspectRule] = useState<AdminRuleRow | null>(null);
  const [inspectSlot, setInspectSlot] = useState<AdminSlotRow | null>(null);

  useEffect(() => {
    const q = searchParams.get('search');
    if (q !== null) {
      setSearch(q);
      setPage(1);
    }
  }, [searchParams]);

  const invalidDateRange = Boolean(fromDate && toDate && fromDate > toDate);
  const invalidTimeRange = Boolean(fromTime && toTime && fromTime >= toTime);
  const hasAnyFilter = Boolean(
    search || trainerFilter || skillFilter || modeFilter || fromDate || toDate || fromTime || toTime,
  );

  const resetFilters = () => {
    setSearch('');
    setTrainerFilter('');
    setSkillFilter('');
    setModeFilter('');
    setFromDate('');
    setToDate('');
    setFromTime('');
    setToTime('');
    setPage(1);
    if (searchParams.has('search')) {
      searchParams.delete('search');
      setSearchParams(searchParams, { replace: true });
    }
  };

  const trainersListQuery = useQuery({
    queryKey: ['admin', 'trainers', 'filter-options'],
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<TrainerFilterOption[]>>('/admin/trainers', {
        params: { page: 1, limit: 100 },
      });
      return res.data.data;
    },
  });

  const skillsListQuery = useQuery({
    queryKey: ['admin', 'skills', 'filter-options'],
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<SkillFilterOption[]>>('/admin/skills');
      return res.data.data;
    },
  });

  const rulesQuery = useQuery({
    queryKey: [
      'admin',
      'availability',
      'rules',
      page,
      debouncedSearch,
      trainerFilter,
      skillFilter,
      modeFilter,
      fromDate,
      toDate,
      fromTime,
      toTime,
    ],
    enabled: activeTab === 'calendars',
    refetchInterval: 15000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<AdminRuleRow[]>>('/admin/availability', {
        params: {
          page,
          limit: 15,
          search: debouncedSearch || undefined,
          trainerProfileId: trainerFilter || undefined,
          skillId: skillFilter || undefined,
          trainingMode: modeFilter || undefined,
          fromDate: fromDate || undefined,
          toDate: toDate || undefined,
          fromTime: fromTime || undefined,
          toTime: toTime || undefined,
        },
      });
      return { items: res.data.data, meta: res.data.meta as PaginationMeta };
    },
  });

  const slotsQuery = useQuery({
    queryKey: [
      'admin',
      'availability',
      'slots',
      page,
      debouncedSearch,
      trainerFilter,
      skillFilter,
      modeFilter,
      fromDate,
      toDate,
      fromTime,
      toTime,
    ],
    enabled: activeTab === 'slots',
    refetchInterval: 15000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<AdminSlotRow[]>>(
        '/admin/availability/slots',
        {
          params: {
            page,
            limit: 20,
            search: debouncedSearch || undefined,
            trainerProfileId: trainerFilter || undefined,
            skillId: skillFilter || undefined,
            trainingMode: modeFilter || undefined,
            fromDate: fromDate || undefined,
            toDate: toDate || undefined,
            fromTime: fromTime || undefined,
            toTime: toTime || undefined,
          },
        },
      );
      return { items: res.data.data, meta: res.data.meta as PaginationMeta };
    },
  });

  const conflictsQuery = useQuery({
    queryKey: [
      'admin',
      'availability',
      'conflicts',
      debouncedSearch,
      trainerFilter,
      skillFilter,
      modeFilter,
      fromDate,
      toDate,
      fromTime,
      toTime,
    ],
    refetchInterval: 15000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<AdminConflictRow[]>>(
        '/admin/availability/conflicts',
        {
          params: {
            search: debouncedSearch || undefined,
            trainerProfileId: trainerFilter || undefined,
            skillId: skillFilter || undefined,
            trainingMode: modeFilter || undefined,
            fromDate: fromDate || undefined,
            toDate: toDate || undefined,
            fromTime: fromTime || undefined,
            toTime: toTime || undefined,
          },
        },
      );
      return res.data.data;
    },
  });

  const blockedQuery = useQuery({
    queryKey: [
      'admin',
      'availability',
      'blocked-dates',
      debouncedSearch,
      trainerFilter,
      fromDate,
      toDate,
    ],
    enabled: activeTab === 'blocked',
    refetchInterval: 15000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<AdminBlockedRow[]>>(
        '/admin/availability/blocked-dates',
        {
          params: {
            search: debouncedSearch || undefined,
            trainerProfileId: trainerFilter || undefined,
            fromDate: fromDate || undefined,
            toDate: toDate || undefined,
          },
        },
      );
      return res.data.data;
    },
  });

  const toggleRuleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      apiClient.patch(`/admin/availability/rules/${id}/status`, { isActive }),
    onSuccess: async (_res, vars) => {
      showToast(vars.isActive ? 'Schedule rule activated' : 'Schedule rule deactivated', 'success');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'availability'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] }),
      ]);
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const renderOfferingCell = (
    skillName: string,
    mode: 'ONLINE' | 'OFFLINE',
    offering: OfferingSnapshot | null,
    offeringTitle: string | null,
  ) => (
    <div className="space-y-1 min-w-0">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="font-semibold text-brand-primary">{skillName}</span>
        <Badge>{mode}</Badge>
      </div>
      {offering ? (
        <div className="rounded-md border border-brand-border bg-brand-light/50 px-2 py-1 text-[11px] space-y-0.5">
          <p className="font-semibold text-brand-text truncate">{offering.title}</p>
          <p className="text-brand-primary tabular-nums">
            {offering.trainingType.replace(/_/g, ' ')} · {offering.currency}{' '}
            {offering.price.toLocaleString()} ·{' '}
            {offering.minBatchSize === offering.maxBatchSize
              ? `${offering.maxBatchSize} seat`
              : `${offering.minBatchSize}–${offering.maxBatchSize} seats`}
          </p>
        </div>
      ) : offeringTitle ? (
        <p className="text-[11px] text-brand-text font-medium truncate">{offeringTitle}</p>
      ) : (
        <p className="text-[11px] text-brand-muted">Applies to all offerings for this skill &amp; mode</p>
      )}
    </div>
  );

  const ruleColumns: DataTableColumn<AdminRuleRow>[] = [
    {
      key: 'trainer',
      header: 'Trainer',
      render: (r) => (
        <div className="min-w-0">
          <p className="font-semibold text-brand-text">{r.trainerName}</p>
          <p className="text-xs text-brand-muted break-all">{r.trainerEmail}</p>
        </div>
      ),
    },
    {
      key: 'skill',
      header: 'Skill, Mode & Linked Offering',
      render: (r) => renderOfferingCell(r.skillName, r.trainingMode, r.offering, r.offeringTitle),
    },
    {
      key: 'window',
      header: 'Recurring Days & Time',
      render: (r) => (
        <div className="text-xs tabular-nums space-y-0.5">
          <p className="font-semibold text-brand-text">{r.daysOfWeek.join(', ')}</p>
          <p className="text-brand-primary">
            {r.startTime} – {r.endTime} ({r.timeZone} / {r.timeZoneShort})
          </p>
          <p className="text-brand-muted">
            Valid: {r.effectiveStartDate} → {r.effectiveEndDate}
          </p>
        </div>
      ),
    },
    {
      key: 'slots',
      header: 'Slots & Seats',
      render: (r) => (
        <div className="text-xs tabular-nums text-brand-text">
          <p className="font-semibold">{r.upcomingSlotsCount} generated slots</p>
          <p className="text-brand-muted">
            {r.sessionDurationMinutes} min · Max {r.capacity} {r.capacity === 1 ? 'seat' : 'seats'}/slot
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

  const slotColumns: DataTableColumn<AdminSlotRow>[] = [
    {
      key: 'trainer',
      header: 'Trainer',
      render: (s) => (
        <div className="min-w-0">
          <p className="font-semibold text-brand-text">{s.trainerName}</p>
          <p className="text-xs text-brand-muted break-all">{s.trainerEmail}</p>
        </div>
      ),
    },
    {
      key: 'offering',
      header: 'Skill, Mode & Offering',
      render: (s) => renderOfferingCell(s.skillName, s.trainingMode, s.offering, s.offeringTitle),
    },
    {
      key: 'date',
      header: 'Bookable Date & Time',
      render: (s) => (
        <div className="text-xs tabular-nums space-y-0.5">
          <p className="font-semibold text-brand-text">{s.slotDate}</p>
          <p className="text-brand-primary">
            {s.startTime} – {s.endTime} ({s.timeZone} / {s.timeZoneShort})
          </p>
        </div>
      ),
    },
    {
      key: 'seats',
      header: 'Seats Available',
      render: (s) => (
        <span className="text-xs font-semibold tabular-nums text-brand-primary">
          {s.remainingSeats} / {s.totalCapacity} open
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (s) => <StatusBadge status={s.status} />,
    },
  ];

  const blockedColumns: DataTableColumn<AdminBlockedRow>[] = [
    {
      key: 'trainer',
      header: 'Trainer',
      render: (b) => (
        <div className="min-w-0">
          <p className="font-semibold text-brand-text">{b.trainerName}</p>
          <p className="text-xs text-brand-muted break-all">{b.trainerEmail}</p>
        </div>
      ),
    },
    {
      key: 'dates',
      header: 'Unavailable Dates & Hours',
      render: (b) => (
        <span className="text-xs font-semibold tabular-nums text-brand-primary">
          {b.startDate === b.endDate ? b.startDate : `${b.startDate} → ${b.endDate}`} (
          {b.allDay ? 'All Day' : `${b.startTime} – ${b.endTime}`})
        </span>
      ),
    },
    {
      key: 'reason',
      header: 'Reason',
      render: (b) => <span className="text-xs text-brand-muted">{b.reason || '—'}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Availability & Schedule Oversight"
        description="Inspect trainer weekly calendars, linked course offerings, generated bookable slots, schedule conflicts, and holidays."
        breadcrumbs={[{ label: 'Admin', to: '/admin/dashboard' }, { label: 'Availability Management' }]}
      />

      {/* Responsive Filter Bar */}
      <div className="rounded-card border border-brand-border bg-white p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="lg:col-span-2">
            <label className="block text-[13px] font-medium text-brand-text mb-1.5">
              Search Name, Email, Skill or Offering
            </label>
            <SearchBar
              value={search}
              onChange={(val) => {
                setSearch(val);
                setPage(1);
              }}
              placeholder="Search trainer name, skill, or course title..."
            />
          </div>
          <Select
            label="Trainer"
            options={[
              { label: 'All Trainers', value: '' },
              ...(trainersListQuery.data ?? []).map((t) => ({
                label: t.fullName,
                value: t.id,
              })),
            ]}
            value={trainerFilter}
            onChange={(e) => {
              setTrainerFilter(e.target.value);
              setPage(1);
            }}
          />
          <Select
            label="Skill"
            options={[
              { label: 'All Skills', value: '' },
              ...(skillsListQuery.data ?? []).map((s) => ({
                label: s.name,
                value: s.id,
              })),
            ]}
            value={skillFilter}
            onChange={(e) => {
              setSkillFilter(e.target.value);
              setPage(1);
            }}
          />
          <Select
            label="Mode"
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
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <DatePicker
            label="From Date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
          />
          <DatePicker
            label="To Date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
          />
          <TimePicker
            label="From Time"
            value={fromTime}
            onChange={(e) => {
              setFromTime(e.target.value);
              setPage(1);
            }}
          />
          <TimePicker
            label="To Time"
            value={toTime}
            onChange={(e) => {
              setToTime(e.target.value);
              setPage(1);
            }}
          />
          <Button
            variant="outline"
            icon={<RotateCcw className="h-4 w-4" />}
            disabled={!hasAnyFilter}
            onClick={resetFilters}
            fullWidth
          >
            Reset All Filters
          </Button>
        </div>

        {(invalidDateRange || invalidTimeRange) && (
          <div className="rounded-control border border-[#FDE68A] bg-[#FEF3C7]/60 px-3 py-2 text-xs text-[#92400E] flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#B45309]" />
            <span>
              {invalidDateRange
                ? 'From Date is after To Date — click × on a date or Reset All Filters to view schedules.'
                : 'From Time must be earlier than To Time to match a valid window.'}
            </span>
          </div>
        )}
      </div>

      <Tabs
        value={activeTab}
        onChange={(next) => {
          setActiveTab(next);
          setPage(1);
        }}
        items={[
          { label: 'Trainer Calendars', value: 'calendars' },
          { label: 'Available Slots', value: 'slots' },
          {
            label: 'Schedule Conflicts',
            value: 'conflicts',
            count: conflictsQuery.data?.length ?? 0,
          },
          { label: 'Blocked Dates', value: 'blocked' },
        ]}
      />

      {/* Contextual Clarity Guide */}
      <div className="rounded-control border border-brand-border bg-brand-light/70 px-4 py-2.5 flex items-start gap-2.5 text-xs text-brand-text">
        <Info className="h-4 w-4 shrink-0 text-brand-primary mt-0.5" />
        <p>{TAB_GUIDE[activeTab]}</p>
      </div>

      {activeTab === 'calendars' && (
        <DataTable
          columns={ruleColumns}
          rows={rulesQuery.data?.items ?? []}
          rowKey={(r) => r.id}
          loading={rulesQuery.isLoading}
          error={rulesQuery.error ? getApiErrorMessage(rulesQuery.error) : null}
          onRetry={() => rulesQuery.refetch()}
          emptyTitle="No trainer schedules match your filters"
          emptyDescription="Try clearing filters or wait for trainers to add recurring schedules."
          pagination={
            rulesQuery.data?.meta
              ? {
                  page: rulesQuery.data.meta.page,
                  totalPages: rulesQuery.data.meta.totalPages,
                  totalItems: rulesQuery.data.meta.total,
                  onPageChange: setPage,
                }
              : undefined
          }
          rowActions={(row) => (
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                size="sm"
                variant="outline"
                icon={<Eye className="h-3.5 w-3.5" />}
                onClick={() => setInspectRule(row)}
              >
                Details
              </Button>
              <Button
                size="sm"
                variant={row.isActive ? 'ghost' : 'outline'}
                icon={
                  row.isActive ? (
                    <ShieldAlert className="h-3.5 w-3.5 text-[#B91C1C]" />
                  ) : (
                    <ShieldCheck className="h-3.5 w-3.5" />
                  )
                }
                onClick={() => toggleRuleMutation.mutate({ id: row.id, isActive: !row.isActive })}
              >
                {row.isActive ? 'Deactivate' : 'Activate'}
              </Button>
            </div>
          )}
        />
      )}

      {activeTab === 'slots' && (
        <DataTable
          columns={slotColumns}
          rows={slotsQuery.data?.items ?? []}
          rowKey={(s) => s.id}
          loading={slotsQuery.isLoading}
          error={slotsQuery.error ? getApiErrorMessage(slotsQuery.error) : null}
          onRetry={() => slotsQuery.refetch()}
          emptyTitle="No bookable slots match current filters"
          emptyDescription="Adjust trainer, skill, mode, date, or time filters."
          pagination={
            slotsQuery.data?.meta
              ? {
                  page: slotsQuery.data.meta.page,
                  totalPages: slotsQuery.data.meta.totalPages,
                  totalItems: slotsQuery.data.meta.total,
                  onPageChange: setPage,
                }
              : undefined
          }
          rowActions={(slot) => (
            <Button
              size="sm"
              variant="outline"
              icon={<Eye className="h-3.5 w-3.5" />}
              onClick={() => setInspectSlot(slot)}
            >
              Details
            </Button>
          )}
        />
      )}

      {activeTab === 'conflicts' && (
        <>
          {conflictsQuery.isLoading ? (
            <LoadingSkeleton rows={3} />
          ) : conflictsQuery.error ? (
            <ErrorState
              message={getApiErrorMessage(conflictsQuery.error)}
              onRetry={() => conflictsQuery.refetch()}
            />
          ) : (conflictsQuery.data?.length ?? 0) === 0 ? (
            <EmptyState
              icon={<CalendarCheck2 className="h-6 w-6" />}
              title="Zero schedule conflicts detected"
              description="All active trainer availability rules pass timezone-normalized overlap verification."
            />
          ) : (
            <div className="space-y-3">
              {(conflictsQuery.data ?? []).map((c) => (
                <div
                  key={`${c.ruleA.id}-${c.ruleB.id}`}
                  className="rounded-card border border-[#FECACA] bg-[#FEE2E2]/40 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[#B91C1C] font-semibold text-sm">
                      <AlertTriangle className="h-4 w-4" />
                      <span>
                        {c.trainerName} — Overlap detected around {c.sampleConflictDate}
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    {[c.ruleA, c.ruleB].map((rule) => (
                      <div
                        key={rule.id}
                        className="rounded-control border border-brand-border bg-white p-3 flex flex-col justify-between gap-2"
                      >
                        <div className="space-y-1">
                          <p className="font-semibold text-brand-text">
                            {rule.skillName} ({rule.trainingMode})
                            {rule.offering ? ` · ${rule.offering.title}` : ''}
                          </p>
                          <p className="text-brand-primary tabular-nums">
                            {rule.daysOfWeek.join(', ')} · {rule.startTime}–{rule.endTime} (
                            {rule.timeZone})
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() =>
                            toggleRuleMutation.mutate({ id: rule.id, isActive: false })
                          }
                        >
                          Deactivate Rule
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {activeTab === 'blocked' && (
        <DataTable
          columns={blockedColumns}
          rows={blockedQuery.data ?? []}
          rowKey={(b) => b.id}
          loading={blockedQuery.isLoading}
          error={blockedQuery.error ? getApiErrorMessage(blockedQuery.error) : null}
          onRetry={() => blockedQuery.refetch()}
          emptyTitle="No blocked holiday dates"
          emptyDescription="Blocked dates registered by trainers will appear here."
        />
      )}

      {/* Rule Details & Offering Drawer */}
      <Drawer
        open={Boolean(inspectRule)}
        onClose={() => setInspectRule(null)}
        title="Schedule Rule & Offering Picture"
        subtitle={inspectRule ? `${inspectRule.trainerName} · ${inspectRule.skillName}` : undefined}
      >
        {inspectRule && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={inspectRule.isActive ? 'ACTIVE' : 'INACTIVE'} />
              <Badge>{inspectRule.trainingMode}</Badge>
              <Badge variant="info">{inspectRule.upcomingSlotsCount} bookable slots</Badge>
            </div>

            <div className="rounded-control border border-brand-border bg-brand-light/60 p-4 space-y-2 text-xs">
              <p className="font-semibold text-brand-primary flex items-center gap-1.5 uppercase tracking-wide">
                <Calendar className="h-3.5 w-3.5" /> Recurring Schedule Window
              </p>
              <p>
                <strong>Days:</strong> {inspectRule.daysOfWeek.join(', ')}
              </p>
              <p className="tabular-nums">
                <strong>Time:</strong> {inspectRule.startTime} – {inspectRule.endTime} (
                {inspectRule.timeZone} / {inspectRule.timeZoneShort})
              </p>
              <p className="tabular-nums">
                <strong>Session Length:</strong> {inspectRule.sessionDurationMinutes} mins ·{' '}
                <strong>Max Capacity:</strong> {inspectRule.capacity} seats/slot
              </p>
              <p className="tabular-nums">
                <strong>Effective Dates:</strong> {inspectRule.effectiveStartDate} to{' '}
                {inspectRule.effectiveEndDate}
              </p>
              {inspectRule.notes && (
                <p>
                  <strong>Trainer Notes:</strong> {inspectRule.notes}
                </p>
              )}
            </div>

            <div className="rounded-control border border-brand-border bg-white p-4 space-y-2 text-xs">
              <p className="font-semibold text-brand-primary flex items-center gap-1.5 uppercase tracking-wide">
                <BookOpen className="h-3.5 w-3.5" /> Linked Training Offering
              </p>
              {inspectRule.offering ? (
                <div className="space-y-1.5 tabular-nums">
                  <p className="text-sm font-semibold text-brand-text">{inspectRule.offering.title}</p>
                  <p>
                    <strong>Format:</strong> {inspectRule.offering.trainingType.replace(/_/g, ' ')}
                  </p>
                  <p>
                    <strong>Fee:</strong> {inspectRule.offering.currency}{' '}
                    {inspectRule.offering.price.toLocaleString()}
                  </p>
                  <p>
                    <strong>Batch Size:</strong> {inspectRule.offering.minBatchSize} –{' '}
                    {inspectRule.offering.maxBatchSize} learners
                  </p>
                  <p>
                    <strong>Duration:</strong> {inspectRule.offering.courseDurationValue}{' '}
                    {inspectRule.offering.courseDurationUnit.toLowerCase()} (
                    {inspectRule.offering.totalSessions} total sessions)
                  </p>
                </div>
              ) : (
                <p className="text-brand-muted">
                  This schedule applies broadly to any active <strong>{inspectRule.skillName}</strong>{' '}
                  ({inspectRule.trainingMode}) offering by {inspectRule.trainerName}.
                </p>
              )}
            </div>
          </div>
        )}
      </Drawer>

      {/* Concrete Slot Details Drawer */}
      <Drawer
        open={Boolean(inspectSlot)}
        onClose={() => setInspectSlot(null)}
        title="Bookable Slot Details"
        subtitle={inspectSlot ? `${inspectSlot.trainerName} · ${inspectSlot.slotDate}` : undefined}
      >
        {inspectSlot && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={inspectSlot.status} />
              <Badge>{inspectSlot.trainingMode}</Badge>
            </div>
            <div className="rounded-control border border-brand-border bg-brand-light/60 p-4 space-y-1.5 text-xs tabular-nums">
              <p className="font-semibold text-brand-primary flex items-center gap-1.5 uppercase">
                <Clock className="h-3.5 w-3.5" /> Concrete Session Slot
              </p>
              <p>
                <strong>Date:</strong> {inspectSlot.slotDate}
              </p>
              <p>
                <strong>Time:</strong> {inspectSlot.startTime} – {inspectSlot.endTime} (
                {inspectSlot.timeZone} / {inspectSlot.timeZoneShort})
              </p>
              <p>
                <strong>Seats:</strong> {inspectSlot.remainingSeats} open of {inspectSlot.totalCapacity}{' '}
                ({inspectSlot.bookedSeats} booked)
              </p>
            </div>
            {inspectSlot.offering && (
              <div className="rounded-control border border-brand-border bg-white p-4 space-y-1.5 text-xs tabular-nums">
                <p className="font-semibold text-brand-primary uppercase">Linked Offering</p>
                <p className="text-sm font-semibold text-brand-text">{inspectSlot.offering.title}</p>
                <p>
                  {inspectSlot.offering.trainingType.replace(/_/g, ' ')} ·{' '}
                  {inspectSlot.offering.currency} {inspectSlot.offering.price.toLocaleString()} ·{' '}
                  {inspectSlot.offering.courseDurationValue}{' '}
                  {inspectSlot.offering.courseDurationUnit.toLowerCase()} (
                  {inspectSlot.offering.totalSessions} sessions)
                </p>
              </div>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
};
