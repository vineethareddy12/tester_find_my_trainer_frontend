import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Calendar,
  CalendarOff,
  ChevronDown,
  ChevronUp,
  Clock,
  Pencil,
  Plus,
  Trash2,
  Video,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Badge,
  Button,
  ConfirmDialog,
  DatePicker,
  EmptyState,
  ErrorState,
  Input,
  LoadingSkeleton,
  Modal,
  PageHeader,
  Select,
  StatusBadge,
  Switch,
  Tabs,
  TimePicker,
} from '../../../shared/components';
import { useToastStore } from '../../../shared/components/ToastNotification';
import {
  apiClient,
  getApiErrorCode,
  getApiErrorDetails,
  getApiErrorMessage,
} from '../../../shared/services/apiClient';
import { ApiSuccessResponse } from '../../../shared/types/api.types';

type DayOfWeek = 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN';

const ORDERED_DAYS: Array<{ code: DayOfWeek; label: string; short: string }> = [
  { code: 'MON', label: 'Monday', short: 'Mon' },
  { code: 'TUE', label: 'Tuesday', short: 'Tue' },
  { code: 'WED', label: 'Wednesday', short: 'Wed' },
  { code: 'THU', label: 'Thursday', short: 'Thu' },
  { code: 'FRI', label: 'Friday', short: 'Fri' },
  { code: 'SAT', label: 'Saturday', short: 'Sat' },
  { code: 'SUN', label: 'Sunday', short: 'Sun' },
];

const TIMEZONE_OPTIONS = [
  { label: 'Asia/Kolkata (IST)', value: 'Asia/Kolkata' },
  { label: 'UTC', value: 'UTC' },
  { label: 'America/New_York (EST/EDT)', value: 'America/New_York' },
  { label: 'America/Los_Angeles (PST/PDT)', value: 'America/Los_Angeles' },
  { label: 'Europe/London (GMT/BST)', value: 'Europe/London' },
  { label: 'Asia/Dubai (GST)', value: 'Asia/Dubai' },
  { label: 'Asia/Singapore (SGT)', value: 'Asia/Singapore' },
];

interface SkillOption {
  id: string;
  skillName: string;
  demoStatus: string | null;
  demoVideoId: string | null;
}

interface OfferingOption {
  id: string;
  trainerSkillId: string;
  trainingMode: 'ONLINE' | 'OFFLINE';
  title: string;
  maxBatchSize: number;
}

interface AvailabilityRuleRow {
  id: string;
  trainerSkillId: string;
  skillName: string;
  categoryName: string;
  trainingOfferingId: string | null;
  offeringTitle: string | null;
  trainingMode: 'ONLINE' | 'OFFLINE';
  daysOfWeek: DayOfWeek[];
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

interface BlockedDateRow {
  id: string;
  startDate: string;
  endDate: string;
  allDay: boolean;
  startTime: string | null;
  endTime: string | null;
  reason: string | null;
}

interface SlotRow {
  id: string;
  skillName: string;
  offeringTitle: string | null;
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

interface ConflictDetails {
  conflictingSkillName?: string;
  conflictingTrainingMode?: string;
  conflictingDays?: string[];
  conflictingStartTime?: string;
  conflictingEndTime?: string;
  conflictingTimeZone?: string;
  sampleConflictDate?: string;
}

function getDefaultDates() {
  const today = new Date();
  const end = new Date(today);
  end.setDate(end.getDate() + 60);
  return {
    start: today.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10),
  };
}

export const TrainerAvailabilityPage: React.FC = () => {
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.showToast);

  const [activeTab, setActiveTab] = useState('weekly');
  const [expandedMobileDays, setExpandedMobileDays] = useState<Record<DayOfWeek, boolean>>({
    MON: true,
    TUE: true,
    WED: true,
    THU: true,
    FRI: true,
    SAT: true,
    SUN: true,
  });

  const skillsQuery = useQuery({
    queryKey: ['trainer', 'skills'],
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<SkillOption[]>>('/trainer/skills');
      return res.data.data;
    },
  });

  const offeringsQuery = useQuery({
    queryKey: ['trainer', 'offerings'],
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<OfferingOption[]>>('/trainer/offerings');
      return res.data.data;
    },
  });

  const rulesQuery = useQuery({
    queryKey: ['trainer', 'availability'],
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<AvailabilityRuleRow[]>>(
        '/trainer/availability',
      );
      return res.data.data;
    },
  });

  const blockedQuery = useQuery({
    queryKey: ['trainer', 'blocked-dates'],
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<BlockedDateRow[]>>(
        '/trainer/blocked-dates',
      );
      return res.data.data;
    },
  });

  const [slotFromDate, setSlotFromDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [slotToDate, setSlotToDate] = useState('');
  const [slotFromTime, setSlotFromTime] = useState('');
  const [slotToTime, setSlotToTime] = useState('');

  const slotsQuery = useQuery({
    queryKey: ['trainer', 'slots', slotFromDate, slotToDate, slotFromTime, slotToTime],
    enabled: activeTab === 'slots',
    refetchInterval: 15000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<SlotRow[]>>('/trainer/slots', {
        params: {
          limit: 100,
          fromDate: slotFromDate || undefined,
          toDate: slotToDate || undefined,
          fromTime: slotFromTime || undefined,
          toTime: slotToTime || undefined,
        },
      });
      return res.data.data;
    },
  });

  // Rule modal state
  const defaults = getDefaultDates();
  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<AvailabilityRuleRow | null>(null);
  const [trainerSkillId, setTrainerSkillId] = useState('');
  const [trainingOfferingId, setTrainingOfferingId] = useState('');
  const [trainingMode, setTrainingMode] = useState<'ONLINE' | 'OFFLINE'>('ONLINE');
  const [scheduleWindows, setScheduleWindows] = useState<
    Array<{ daysOfWeek: DayOfWeek[]; startTime: string; endTime: string }>
  >([{ daysOfWeek: ['MON', 'WED'], startTime: '18:00', endTime: '20:00' }]);
  const [timeZone, setTimeZone] = useState('Asia/Kolkata');
  const [sessionDurationMinutes, setSessionDurationMinutes] = useState('60');
  const [capacity, setCapacity] = useState('1');
  const [effectiveStartDate, setEffectiveStartDate] = useState(defaults.start);
  const [effectiveEndDate, setEffectiveEndDate] = useState(defaults.end);
  const [notes, setNotes] = useState('');
  const [conflictNotice, setConflictNotice] = useState<{
    message: string;
    details?: ConflictDetails;
  } | null>(null);
  const [deleteRuleTarget, setDeleteRuleTarget] = useState<AvailabilityRuleRow | null>(null);

  // Blocked date modal state
  const [blockModalOpen, setBlockModalOpen] = useState(false);
  const [blockStartDate, setBlockStartDate] = useState(defaults.start);
  const [blockEndDate, setBlockEndDate] = useState(defaults.start);
  const [blockAllDay, setBlockAllDay] = useState(true);
  const [blockStartTime, setBlockStartTime] = useState('09:00');
  const [blockEndTime, setBlockEndTime] = useState('13:00');
  const [blockReason, setBlockReason] = useState('');

  const refreshAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['trainer', 'availability'] }),
      queryClient.invalidateQueries({ queryKey: ['trainer', 'blocked-dates'] }),
      queryClient.invalidateQueries({ queryKey: ['trainer', 'slots'] }),
      queryClient.invalidateQueries({ queryKey: ['trainer', 'offerings'] }),
      queryClient.invalidateQueries({ queryKey: ['trainer', 'dashboard'] }),
    ]);
  };

  const demoEligibleSkills = useMemo(
    () => (skillsQuery.data ?? []).filter((s) => Boolean(s.demoVideoId) && s.demoStatus !== 'REJECTED'),
    [skillsQuery.data],
  );

  const skillsMissingDemo = useMemo(
    () => (skillsQuery.data ?? []).filter((s) => !s.demoVideoId || s.demoStatus === 'REJECTED'),
    [skillsQuery.data],
  );

  const compatibleOfferings = useMemo(
    () =>
      (offeringsQuery.data ?? []).filter(
        (o) => o.trainerSkillId === trainerSkillId && o.trainingMode === trainingMode,
      ),
    [offeringsQuery.data, trainerSkillId, trainingMode],
  );

  const rulesByDay = useMemo(() => {
    const map: Record<DayOfWeek, AvailabilityRuleRow[]> = {
      MON: [],
      TUE: [],
      WED: [],
      THU: [],
      FRI: [],
      SAT: [],
      SUN: [],
    };
    for (const rule of rulesQuery.data ?? []) {
      for (const day of rule.daysOfWeek) {
        map[day].push(rule);
      }
    }
    return map;
  }, [rulesQuery.data]);

  const saveRuleMutation = useMutation({
    mutationFn: async () => {
      setConflictNotice(null);
      if (editingRule) {
        const primaryWindow = scheduleWindows[0];
        const res = await apiClient.patch(`/trainer/availability/${editingRule.id}`, {
          trainingOfferingId: trainingOfferingId || null,
          trainingMode,
          daysOfWeek: primaryWindow.daysOfWeek,
          startTime: primaryWindow.startTime,
          endTime: primaryWindow.endTime,
          timeZone,
          sessionDurationMinutes: Number(sessionDurationMinutes),
          capacity: Number(capacity),
          effectiveStartDate,
          effectiveEndDate,
          notes: notes || null,
        });
        return res.data;
      }
      const res = await apiClient.post('/trainer/availability/batch', {
        trainerSkillId,
        trainingOfferingId: trainingOfferingId || null,
        trainingMode,
        timeZone,
        sessionDurationMinutes: Number(sessionDurationMinutes),
        capacity: Number(capacity),
        effectiveStartDate,
        effectiveEndDate,
        notes: notes || null,
        schedules: scheduleWindows,
      });
      return res.data;
    },
    onSuccess: async () => {
      showToast(
        editingRule
          ? 'Availability updated'
          : `${scheduleWindows.length} schedule window${scheduleWindows.length > 1 ? 's' : ''} saved & slots generated`,
        'success',
      );
      setRuleModalOpen(false);
      setConflictNotice(null);
      await refreshAll();
    },
    onError: (err) => {
      const code = getApiErrorCode(err);
      const message = getApiErrorMessage(err);
      if (code === 'CONFLICT') {
        setConflictNotice({
          message,
          details: getApiErrorDetails<ConflictDetails>(err),
        });
      }
      showToast(message, 'error');
    },
  });

  const toggleRuleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      apiClient.patch(`/trainer/availability/${id}`, { isActive }),
    onSuccess: async (_res, vars) => {
      showToast(vars.isActive ? 'Schedule rule activated' : 'Schedule rule paused', 'success');
      await refreshAll();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const deleteRuleMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/trainer/availability/${id}`),
    onSuccess: async () => {
      showToast('Availability rule deleted', 'success');
      setDeleteRuleTarget(null);
      await refreshAll();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const addBlockedMutation = useMutation({
    mutationFn: () =>
      apiClient.post('/trainer/blocked-dates', {
        startDate: blockStartDate,
        endDate: blockEndDate,
        allDay: blockAllDay,
        startTime: blockAllDay ? null : blockStartTime,
        endTime: blockAllDay ? null : blockEndTime,
        reason: blockReason || null,
      }),
    onSuccess: async () => {
      showToast('Holiday / blocked date saved — slots synchronized', 'success');
      setBlockModalOpen(false);
      setBlockReason('');
      await refreshAll();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const deleteBlockedMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/trainer/blocked-dates/${id}`),
    onSuccess: async () => {
      showToast('Blocked date removed', 'success');
      await refreshAll();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const openCreateModal = () => {
    const d = getDefaultDates();
    setEditingRule(null);
    setConflictNotice(null);
    setTrainerSkillId(demoEligibleSkills[0]?.id || '');
    setTrainingOfferingId('');
    setTrainingMode('ONLINE');
    setScheduleWindows([{ daysOfWeek: ['MON', 'WED'], startTime: '09:00', endTime: '10:00' }]);
    setTimeZone('Asia/Kolkata');
    setSessionDurationMinutes('60');
    setCapacity('1');
    setEffectiveStartDate(d.start);
    setEffectiveEndDate(d.end);
    setNotes('');
    setRuleModalOpen(true);
  };

  const openEditModal = (rule: AvailabilityRuleRow) => {
    setEditingRule(rule);
    setConflictNotice(null);
    setTrainerSkillId(rule.trainerSkillId);
    setTrainingOfferingId(rule.trainingOfferingId || '');
    setTrainingMode(rule.trainingMode);
    setScheduleWindows([
      { daysOfWeek: rule.daysOfWeek, startTime: rule.startTime, endTime: rule.endTime },
    ]);
    setTimeZone(rule.timeZone);
    setSessionDurationMinutes(String(rule.sessionDurationMinutes));
    setCapacity(String(rule.capacity));
    setEffectiveStartDate(rule.effectiveStartDate);
    setEffectiveEndDate(rule.effectiveEndDate);
    setNotes(rule.notes || '');
    setRuleModalOpen(true);
  };

  const toggleDayInWindow = (windowIdx: number, day: DayOfWeek) => {
    setScheduleWindows((prev) =>
      prev.map((w, idx) =>
        idx === windowIdx
          ? {
              ...w,
              daysOfWeek: w.daysOfWeek.includes(day)
                ? w.daysOfWeek.filter((d) => d !== day)
                : [...w.daysOfWeek, day],
            }
          : w,
      ),
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Availability & Weekly Schedule"
        description="Define skill- & mode-scoped recurring availability with timezone labels, blocked holidays, and automatic conflict checks."
        breadcrumbs={[{ label: 'Trainer', to: '/trainer/dashboard' }, { label: 'Availability' }]}
        actions={
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <Button
              variant="outline"
              icon={<CalendarOff className="h-4 w-4" />}
              onClick={() => setBlockModalOpen(true)}
              className="w-full sm:w-auto"
            >
              Block Dates
            </Button>
            <Button
              icon={<Plus className="h-4 w-4" />}
              disabled={demoEligibleSkills.length === 0}
              onClick={openCreateModal}
              className="w-full sm:w-auto"
            >
              Add Schedule Rule
            </Button>
          </div>
        }
      />

      {/* Step-by-Step Trainer Onboarding Flow */}
      <div className="rounded-card border border-brand-border bg-white p-4">
        <p className="text-xs font-semibold text-brand-primary uppercase tracking-wide mb-2">
          Trainer Setup Sequence
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 text-xs">
          <Link to="/trainer/profile" className="rounded-control border border-brand-border bg-brand-light/40 px-3 py-2 hover:border-brand-primary">
            <strong>1. Profile &amp; Docs</strong>
            <span className="block text-[11px] text-brand-muted">Bio, experience, resume</span>
          </Link>
          <Link to="/trainer/skills" className="rounded-control border border-brand-border bg-brand-light/40 px-3 py-2 hover:border-brand-primary">
            <strong>2. Add Skills</strong>
            <span className="block text-[11px] text-brand-muted">Technologies you teach</span>
          </Link>
          <Link to="/trainer/demos" className="rounded-control border border-brand-border bg-brand-light/40 px-3 py-2 hover:border-brand-primary">
            <strong>3. Demo Videos</strong>
            <span className="block text-[11px] text-brand-muted">Required per skill first</span>
          </Link>
          <Link to="/trainer/offerings" className="rounded-control border border-brand-border bg-brand-light/40 px-3 py-2 hover:border-brand-primary">
            <strong>4. Modes &amp; Offerings</strong>
            <span className="block text-[11px] text-brand-muted">Course price &amp; batch size</span>
          </Link>
          <div className="rounded-control border-2 border-brand-primary bg-brand-soft px-3 py-2">
            <strong className="text-brand-primary">5. Availability Slots</strong>
            <span className="block text-[11px] text-brand-text">Weekly days &amp; times</span>
          </div>
        </div>
      </div>

      {!skillsQuery.isLoading && skillsMissingDemo.length > 0 && (
        <div className="rounded-card border border-[#FDE68A] bg-[#FEF3C7]/60 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-[#92400E]">
            <Video className="h-4 w-4 shrink-0 mt-0.5 text-[#B45309]" />
            <div>
              <p className="font-semibold">Demo video required before scheduling slots</p>
              <p>
                {demoEligibleSkills.length === 0
                  ? 'Upload at least one skill demo video before creating availability slots.'
                  : `Upload a demo video to unlock scheduling for: ${skillsMissingDemo.map((s) => s.skillName).join(', ')}.`}
              </p>
            </div>
          </div>
          <Link to="/trainer/demos" className="shrink-0">
            <Button size="sm" variant="outline" className="w-full sm:w-auto">
              Go to Demo Videos
            </Button>
          </Link>
        </div>
      )}

      <Tabs
        value={activeTab}
        onChange={setActiveTab}
        items={[
          { label: 'Weekly Schedule', value: 'weekly' },
          { label: 'Rules List', value: 'list', count: rulesQuery.data?.length ?? 0 },
          { label: 'Upcoming Slots', value: 'slots' },
          { label: 'Blocked Dates', value: 'blocked', count: blockedQuery.data?.length ?? 0 },
        ]}
      />

      {rulesQuery.isLoading ? (
        <LoadingSkeleton rows={5} />
      ) : rulesQuery.error ? (
        <ErrorState message={getApiErrorMessage(rulesQuery.error)} onRetry={() => rulesQuery.refetch()} />
      ) : (
        <>
          {activeTab === 'weekly' && (
            <>
              {(rulesQuery.data?.length ?? 0) === 0 ? (
                <EmptyState
                  icon={<Calendar className="h-6 w-6" />}
                  title="No availability schedules yet"
                  description={
                    demoEligibleSkills.length === 0
                      ? 'Upload a skill demo video under Demo Videos first, then create recurring availability schedules here.'
                      : 'Add recurring weekly availability rules tied to a specific skill and training mode.'
                  }
                  action={
                    demoEligibleSkills.length > 0 ? (
                      <Button icon={<Plus className="h-4 w-4" />} onClick={openCreateModal}>
                        Add Availability Rule
                      </Button>
                    ) : (
                      <Link to="/trainer/demos">
                        <Button icon={<Video className="h-4 w-4" />}>Upload Demo First</Button>
                      </Link>
                    )
                  }
                />
              ) : (
                <>
                  {/* Desktop 7-Day Grid (>= 1024px) */}
                  <div className="hidden lg:grid lg:grid-cols-7 gap-3">
                    {ORDERED_DAYS.map((day) => {
                      const items = rulesByDay[day.code];
                      return (
                        <div
                          key={day.code}
                          className="rounded-card border border-brand-border bg-white flex flex-col min-w-0"
                        >
                          <div className="border-b border-brand-border bg-brand-light px-3 py-2.5 flex items-center justify-between">
                            <span className="text-xs font-semibold text-brand-primary uppercase tracking-wide">
                              {day.short}
                            </span>
                            <span className="text-xs text-brand-muted tabular-nums">
                              {items.length}
                            </span>
                          </div>
                          <div className="p-2.5 space-y-2.5 flex-1">
                            {items.length === 0 ? (
                              <p className="text-xs text-brand-muted/70 text-center py-4">No slots</p>
                            ) : (
                              items.map((rule) => (
                                <div
                                  key={`${day.code}-${rule.id}`}
                                  className={`rounded-control border p-2.5 space-y-1.5 text-xs ${
                                    rule.isActive
                                      ? 'border-brand-border bg-brand-light/40'
                                      : 'border-[#E5E7EB] bg-[#F3F4F6]/60 opacity-75'
                                  }`}
                                >
                                  <div className="flex items-start justify-between gap-1">
                                    <span className="font-semibold text-brand-text break-words">
                                      {rule.skillName}
                                    </span>
                                    <Badge variant={rule.trainingMode === 'ONLINE' ? 'brand' : 'info'}>
                                      {rule.trainingMode}
                                    </Badge>
                                  </div>
                                  <p className="font-medium text-brand-primary tabular-nums">
                                    {rule.startTime} – {rule.endTime}
                                  </p>
                                  <p className="text-[11px] text-brand-muted break-words">
                                    {rule.timeZone} ({rule.timeZoneShort})
                                  </p>
                                  <p className="text-[11px] text-brand-muted tabular-nums">
                                    {rule.sessionDurationMinutes}m · Cap {rule.capacity}
                                  </p>
                                  <div className="flex items-center justify-end gap-1 pt-1">
                                    <button
                                      type="button"
                                      aria-label={`Edit ${rule.skillName} schedule`}
                                      onClick={() => openEditModal(rule)}
                                      className="p-1.5 rounded text-brand-primary hover:bg-brand-soft"
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      aria-label={`Delete ${rule.skillName} schedule`}
                                      onClick={() => setDeleteRuleTarget(rule)}
                                      className="p-1.5 rounded text-[#B91C1C] hover:bg-[#FEE2E2]"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Mobile & Tablet (< 1024px) Vertical Day-by-Day Stack / Accordion */}
                  <div className="lg:hidden space-y-3">
                    {ORDERED_DAYS.map((day) => {
                      const items = rulesByDay[day.code];
                      const isExpanded = expandedMobileDays[day.code];
                      return (
                        <div
                          key={day.code}
                          className="rounded-card border border-brand-border bg-white overflow-hidden"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedMobileDays((prev) => ({
                                ...prev,
                                [day.code]: !prev[day.code],
                              }))
                            }
                            className="w-full min-h-[48px] px-4 py-3 bg-brand-light flex items-center justify-between text-left"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-sm text-brand-primary">
                                {day.label}
                              </span>
                              <Badge variant={items.length > 0 ? 'brand' : 'neutral'}>
                                {items.length} {items.length === 1 ? 'rule' : 'rules'}
                              </Badge>
                            </div>
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4 text-brand-muted" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-brand-muted" />
                            )}
                          </button>

                          {isExpanded && (
                            <div className="p-3 space-y-2.5 border-t border-brand-border">
                              {items.length === 0 ? (
                                <p className="text-xs text-brand-muted py-1">
                                  No sessions scheduled on {day.label}.
                                </p>
                              ) : (
                                items.map((rule) => (
                                  <div
                                    key={`mob-${day.code}-${rule.id}`}
                                    className="rounded-control border border-brand-border bg-white p-3 space-y-2"
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <span className="font-semibold text-sm text-brand-text">
                                        {rule.skillName}
                                      </span>
                                      <div className="flex items-center gap-1.5">
                                        <Badge>{rule.trainingMode}</Badge>
                                        <StatusBadge status={rule.isActive ? 'ACTIVE' : 'INACTIVE'} />
                                      </div>
                                    </div>
                                    <p className="text-xs font-medium text-brand-primary tabular-nums">
                                      {rule.startTime} – {rule.endTime} · {rule.timeZone} ({rule.timeZoneShort})
                                    </p>
                                    <p className="text-xs text-brand-muted tabular-nums">
                                      {rule.sessionDurationMinutes} min sessions · Capacity {rule.capacity}
                                    </p>
                                    <div className="flex items-center gap-2 pt-1">
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => openEditModal(rule)}
                                        className="flex-1"
                                      >
                                        Edit
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => setDeleteRuleTarget(rule)}
                                      >
                                        Delete
                                      </Button>
                                    </div>
                                  </div>
                                ))
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </>
          )}

          {activeTab === 'list' && (
            <div className="space-y-3">
              {(rulesQuery.data?.length ?? 0) === 0 ? (
                <EmptyState
                  icon={<Clock className="h-6 w-6" />}
                  title="No availability rules configured"
                  description="Create your first skill & mode schedule rule."
                  action={
                    <Button icon={<Plus className="h-4 w-4" />} onClick={openCreateModal}>
                      Add Schedule Rule
                    </Button>
                  }
                />
              ) : (
                (rulesQuery.data ?? []).map((rule) => (
                  <div
                    key={rule.id}
                    className="rounded-card border border-brand-border bg-white p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-brand-text">{rule.skillName}</h3>
                        <Badge>{rule.trainingMode}</Badge>
                        <StatusBadge status={rule.isActive ? 'ACTIVE' : 'INACTIVE'} />
                      </div>
                      {rule.offeringTitle && (
                        <p className="text-xs text-brand-primary font-medium">
                          Offering: {rule.offeringTitle}
                        </p>
                      )}
                      <p className="text-xs text-brand-text tabular-nums">
                        <strong>{rule.daysOfWeek.join(', ')}</strong> · {rule.startTime} – {rule.endTime}{' '}
                        <span className="text-brand-primary font-medium">
                          ({rule.timeZone} / {rule.timeZoneShort})
                        </span>
                      </p>
                      <p className="text-xs text-brand-muted tabular-nums">
                        {rule.sessionDurationMinutes} mins/slot · Capacity: {rule.capacity} · Effective:{' '}
                        {rule.effectiveStartDate} to {rule.effectiveEndDate} · {rule.upcomingSlotsCount}{' '}
                        slots materialized
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          toggleRuleMutation.mutate({ id: rule.id, isActive: !rule.isActive })
                        }
                      >
                        {rule.isActive ? 'Pause' : 'Activate'}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        icon={<Pencil className="h-3.5 w-3.5" />}
                        onClick={() => openEditModal(rule)}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={<Trash2 className="h-3.5 w-3.5 text-[#B91C1C]" />}
                        onClick={() => setDeleteRuleTarget(rule)}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'slots' && (
            <div className="rounded-card border border-brand-border bg-white p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-brand-text">
                    Concrete Bookable Slots (Blocked Dates Excluded)
                  </h2>
                  <p className="text-xs text-brand-muted">
                    Generated automatically from active schedule rules minus your blocked dates/holidays.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 w-full sm:w-auto">
                  <DatePicker
                    label="From Date"
                    value={slotFromDate}
                    onChange={(e) => setSlotFromDate(e.target.value)}
                  />
                  <DatePicker
                    label="To Date"
                    value={slotToDate}
                    onChange={(e) => setSlotToDate(e.target.value)}
                  />
                  <TimePicker
                    label="From Time"
                    value={slotFromTime}
                    onChange={(e) => setSlotFromTime(e.target.value)}
                  />
                  <TimePicker
                    label="To Time"
                    value={slotToTime}
                    onChange={(e) => setSlotToTime(e.target.value)}
                  />
                </div>
              </div>
              {slotsQuery.isLoading ? (
                <LoadingSkeleton rows={4} />
              ) : (slotsQuery.data?.length ?? 0) === 0 ? (
                <EmptyState
                  icon={<Calendar className="h-6 w-6" />}
                  title="No upcoming slots available"
                  description="Ensure you have at least one active availability rule covering upcoming dates."
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {(slotsQuery.data ?? []).map((slot) => (
                    <div
                      key={slot.id}
                      className="rounded-control border border-brand-border bg-brand-light/30 p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-brand-text truncate">
                          {slot.skillName}
                        </span>
                        <StatusBadge status={slot.status} />
                      </div>
                      <p className="text-xs font-medium text-brand-primary tabular-nums">
                        {slot.slotDate} · {slot.startTime} – {slot.endTime} ({slot.timeZoneShort})
                      </p>
                      <p className="text-xs text-brand-muted tabular-nums">
                        {slot.trainingMode} · Remaining Seats: {slot.remainingSeats} / {slot.totalCapacity}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'blocked' && (
            <div className="rounded-card border border-brand-border bg-white p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-brand-text">
                    Blocked Dates &amp; Holidays
                  </h2>
                  <p className="text-xs text-brand-muted">
                    Blocked dates automatically exclude generated slots so you never get booked while away.
                  </p>
                </div>
                <Button
                  size="sm"
                  icon={<Plus className="h-4 w-4" />}
                  onClick={() => setBlockModalOpen(true)}
                >
                  Add Holiday / Block
                </Button>
              </div>

              {(blockedQuery.data?.length ?? 0) === 0 ? (
                <EmptyState
                  icon={<CalendarOff className="h-6 w-6" />}
                  title="No blocked dates"
                  description="Mark personal holidays, travel days, or partial unavailability windows."
                />
              ) : (
                <div className="space-y-2.5">
                  {(blockedQuery.data ?? []).map((b) => (
                    <div
                      key={b.id}
                      className="rounded-control border border-brand-border bg-brand-light/40 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <p className="text-sm font-semibold text-brand-text tabular-nums">
                          {b.startDate === b.endDate
                            ? b.startDate
                            : `${b.startDate} → ${b.endDate}`}
                          {' · '}
                          <span className="text-brand-primary">
                            {b.allDay ? 'All Day' : `${b.startTime} – ${b.endTime}`}
                          </span>
                        </p>
                        {b.reason && (
                          <p className="text-xs text-brand-muted break-words">{b.reason}</p>
                        )}
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={<Trash2 className="h-3.5 w-3.5 text-[#B91C1C]" />}
                        onClick={() => deleteBlockedMutation.mutate(b.id)}
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Add / Edit Schedule Rule Modal */}
      <Modal
        open={ruleModalOpen}
        onClose={() => setRuleModalOpen(false)}
        title={editingRule ? 'Edit Availability Schedule' : 'Add Skill & Mode Availability'}
        subtitle="Non-overlapping weekly schedules generate concrete bookable slots with timezone clarity."
        footer={
          <>
            <Button variant="outline" onClick={() => setRuleModalOpen(false)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button
              loading={saveRuleMutation.isPending}
              disabled={
                !trainerSkillId ||
                scheduleWindows.some((w) => w.daysOfWeek.length === 0)
              }
              onClick={() => saveRuleMutation.mutate()}
              className="w-full sm:w-auto"
            >
              {editingRule ? 'Save Schedule' : 'Save & Generate Slots'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {conflictNotice && (
            <div className="rounded-control border border-[#FECACA] bg-[#FEE2E2] p-3.5 space-y-1 text-xs text-[#B91C1C]">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>Schedule Conflict Detected</span>
              </div>
              <p>{conflictNotice.message}</p>
              {conflictNotice.details?.conflictingSkillName && (
                <p className="text-[11px]">
                  Overlaps with <strong>{conflictNotice.details.conflictingSkillName}</strong> (
                  {conflictNotice.details.conflictingTrainingMode},{' '}
                  {conflictNotice.details.conflictingDays?.join(', ')}{' '}
                  {conflictNotice.details.conflictingStartTime}–
                  {conflictNotice.details.conflictingEndTime}{' '}
                  {conflictNotice.details.conflictingTimeZone}). Adjust days or time range so your sessions do not overlap.
                </p>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {!editingRule ? (
              <Select
                label="Skill (Demo Required)"
                required
                placeholder={
                  demoEligibleSkills.length === 0
                    ? 'Upload a demo video first'
                    : undefined
                }
                options={demoEligibleSkills.map((s) => ({
                  label: `${s.skillName} (${s.demoStatus})`,
                  value: s.id,
                }))}
                value={trainerSkillId}
                onChange={(e) => {
                  setTrainerSkillId(e.target.value);
                  setTrainingOfferingId('');
                }}
              />
            ) : (
              <Input label="Skill" value={editingRule.skillName} disabled />
            )}

            <Select
              label="Training Mode"
              required
              options={[
                { label: 'Online', value: 'ONLINE' },
                { label: 'Offline / Classroom', value: 'OFFLINE' },
              ]}
              value={trainingMode}
              onChange={(e) => {
                setTrainingMode(e.target.value as 'ONLINE' | 'OFFLINE');
                setTrainingOfferingId('');
              }}
            />
          </div>

          <Select
            label="Link to Training Offering (Optional)"
            placeholder="All offerings for this skill & mode"
            options={compatibleOfferings.map((o) => ({
              label: `${o.title} (max ${o.maxBatchSize})`,
              value: o.id,
            }))}
            value={trainingOfferingId}
            onChange={(e) => {
              const id = e.target.value;
              setTrainingOfferingId(id);
              const found = compatibleOfferings.find((o) => o.id === id);
              if (found) setCapacity(String(found.maxBatchSize));
            }}
          />

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="block text-[13px] font-medium text-brand-text">
                Days &amp; Time Windows <span className="text-[#B91C1C]">*</span>
              </span>
              {!editingRule && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  icon={<Plus className="h-3.5 w-3.5" />}
                  onClick={() =>
                    setScheduleWindows((prev) => [
                      ...prev,
                      { daysOfWeek: ['TUE', 'THU'], startTime: '18:00', endTime: '20:00' },
                    ])
                  }
                >
                  Add Another Day / Time Window
                </Button>
              )}
            </div>

            {scheduleWindows.map((win, idx) => (
              <div
                key={`win-${idx}`}
                className="rounded-control border border-brand-border bg-brand-light/40 p-3.5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-brand-primary">
                    Time Window #{idx + 1}
                  </span>
                  {!editingRule && scheduleWindows.length > 1 && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      icon={<Trash2 className="h-3.5 w-3.5 text-[#B91C1C]" />}
                      onClick={() =>
                        setScheduleWindows((prev) => prev.filter((_, i) => i !== idx))
                      }
                    >
                      Remove
                    </Button>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {ORDERED_DAYS.map((day) => {
                    const selected = win.daysOfWeek.includes(day.code);
                    return (
                      <button
                        key={`${idx}-${day.code}`}
                        type="button"
                        onClick={() => toggleDayInWindow(idx, day.code)}
                        className={`min-h-[44px] min-w-[48px] px-3 rounded-control border text-xs font-semibold transition-colors ${
                          selected
                            ? 'bg-brand-primary text-white border-brand-primary'
                            : 'bg-white text-brand-text border-brand-border hover:bg-brand-soft'
                        }`}
                      >
                        {day.short}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <TimePicker
                    label="Start Time"
                    required
                    value={win.startTime}
                    onChange={(e) =>
                      setScheduleWindows((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, startTime: e.target.value } : item,
                        ),
                      )
                    }
                  />
                  <TimePicker
                    label="End Time"
                    required
                    value={win.endTime}
                    onChange={(e) =>
                      setScheduleWindows((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, endTime: e.target.value } : item,
                        ),
                      )
                    }
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Time Zone"
              required
              options={TIMEZONE_OPTIONS}
              value={timeZone}
              onChange={(e) => setTimeZone(e.target.value)}
            />
            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Session Duration"
                required
                options={[
                  { label: '30 mins', value: '30' },
                  { label: '45 mins', value: '45' },
                  { label: '60 mins', value: '60' },
                  { label: '90 mins', value: '90' },
                  { label: '120 mins', value: '120' },
                ]}
                value={sessionDurationMinutes}
                onChange={(e) => setSessionDurationMinutes(e.target.value)}
              />
              <Input
                label="Capacity"
                type="number"
                required
                min={1}
                max={500}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <DatePicker
              label="Effective From"
              required
              value={effectiveStartDate}
              onChange={(e) => setEffectiveStartDate(e.target.value)}
            />
            <DatePicker
              label="Effective Until"
              required
              value={effectiveEndDate}
              onChange={(e) => setEffectiveEndDate(e.target.value)}
            />
          </div>

          <Input
            label="Schedule Notes (Optional)"
            placeholder="e.g., Lab exercises included in evening slots"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
      </Modal>

      {/* Block Dates Modal */}
      <Modal
        open={blockModalOpen}
        onClose={() => setBlockModalOpen(false)}
        title="Block Holiday or Unavailable Dates"
        subtitle="Unbooked slots falling on blocked days will be excluded immediately."
        footer={
          <>
            <Button variant="outline" onClick={() => setBlockModalOpen(false)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button
              loading={addBlockedMutation.isPending}
              onClick={() => addBlockedMutation.mutate()}
              className="w-full sm:w-auto"
            >
              Save Block
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <DatePicker
              label="Start Date"
              required
              value={blockStartDate}
              onChange={(e) => setBlockStartDate(e.target.value)}
            />
            <DatePicker
              label="End Date"
              required
              value={blockEndDate}
              onChange={(e) => setBlockEndDate(e.target.value)}
            />
          </div>
          <Switch
            label="All Day Unavailable"
            checked={blockAllDay}
            onChange={setBlockAllDay}
          />
          {!blockAllDay && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <TimePicker
                label="From Time"
                required
                value={blockStartTime}
                onChange={(e) => setBlockStartTime(e.target.value)}
              />
              <TimePicker
                label="To Time"
                required
                value={blockEndTime}
                onChange={(e) => setBlockEndTime(e.target.value)}
              />
            </div>
          )}
          <Input
            label="Reason (Optional)"
            placeholder="e.g., Public holiday or conference travel"
            value={blockReason}
            onChange={(e) => setBlockReason(e.target.value)}
          />
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteRuleTarget)}
        onClose={() => setDeleteRuleTarget(null)}
        onConfirm={() => {
          if (deleteRuleTarget) deleteRuleMutation.mutate(deleteRuleTarget.id);
        }}
        title="Delete Availability Rule"
        message={`Delete schedule rule for ${deleteRuleTarget?.skillName} (${deleteRuleTarget?.daysOfWeek.join(', ')})? Unbooked generated slots will be removed.`}
        confirmLabel="Delete Rule"
        variant="danger"
        loading={deleteRuleMutation.isPending}
      />
    </div>
  );
};
