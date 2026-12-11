import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Calendar, Globe, Laptop, MapPin, Pencil, Plus, Trash2, Users, Video } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Input,
  LoadingSkeleton,
  Modal,
  MultiSelect,
  PageHeader,
  Select,
  StatusBadge,
  Switch,
  Textarea,
} from '../../../shared/components';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { apiClient, getApiErrorMessage } from '../../../shared/services/apiClient';
import { ApiSuccessResponse } from '../../../shared/types/api.types';

interface TrainerSkillOption {
  id: string;
  skillName: string;
  categoryName: string;
  demoStatus: string | null;
  demoVideoId: string | null;
}

interface TrainerModeSettings {
  id: string | null;
  trainerProfileId: string;
  onlineEnabled: boolean;
  onlinePlatforms: string[];
  onlineTimingNotes: string | null;
  primaryTimeZone: string;
  offlineEnabled: boolean;
  offlineCity: string | null;
  offlineCities: string[];
  preferredLocations: string[];
  travelAvailable: boolean;
  maxTravelDistanceKm: number | null;
}

interface AvailabilitySummaryRow {
  id: string;
  skillName: string;
  trainingMode: 'ONLINE' | 'OFFLINE';
  daysOfWeek: string[];
  startTime: string;
  endTime: string;
  timeZoneShort: string;
  isActive: boolean;
}

interface TrainingOfferingRow {
  id: string;
  trainerSkillId: string;
  skillName: string;
  categoryName: string;
  trainingMode: 'ONLINE' | 'OFFLINE';
  trainingType: 'ONE_TO_ONE' | 'SMALL_BATCH' | 'GROUP' | 'CORPORATE';
  title: string;
  description: string | null;
  courseDurationValue: number;
  courseDurationUnit: 'HOURS' | 'DAYS' | 'WEEKS';
  totalSessions: number;
  price: number;
  currency: string;
  minBatchSize: number;
  maxBatchSize: number;
  isActive: boolean;
  complianceNotes: string | null;
  availabilityRulesCount: number;
  openBatchesCount: number;
}

const PLATFORM_OPTIONS = [
  { label: 'Zoom', value: 'Zoom' },
  { label: 'Google Meet', value: 'Google Meet' },
  { label: 'MS Teams', value: 'MS Teams' },
  { label: 'Webex', value: 'Webex' },
  { label: 'Custom Link', value: 'Custom Link' },
];

const TIMEZONE_OPTIONS = [
  { label: 'Asia/Kolkata (IST, UTC+05:30)', value: 'Asia/Kolkata' },
  { label: 'UTC (Coordinated Universal Time)', value: 'UTC' },
  { label: 'America/New_York (EST/EDT)', value: 'America/New_York' },
  { label: 'America/Los_Angeles (PST/PDT)', value: 'America/Los_Angeles' },
  { label: 'Europe/London (GMT/BST)', value: 'Europe/London' },
  { label: 'Asia/Dubai (GST, UTC+04:00)', value: 'Asia/Dubai' },
  { label: 'Asia/Singapore (SGT, UTC+08:00)', value: 'Asia/Singapore' },
];

const CITY_OPTIONS = [
  { label: 'Hyderabad', value: 'Hyderabad' },
  { label: 'Bengaluru', value: 'Bengaluru' },
  { label: 'Chennai', value: 'Chennai' },
  { label: 'Pune', value: 'Pune' },
  { label: 'Mumbai', value: 'Mumbai' },
  { label: 'Delhi NCR', value: 'Delhi NCR' },
  { label: 'Kolkata', value: 'Kolkata' },
  { label: 'Ahmedabad', value: 'Ahmedabad' },
  { label: 'Kochi', value: 'Kochi' },
  { label: 'Jaipur', value: 'Jaipur' },
];

const AREA_OPTIONS = [
  { label: 'Hitech City', value: 'Hitech City' },
  { label: 'Madhapur', value: 'Madhapur' },
  { label: 'Gachibowli', value: 'Gachibowli' },
  { label: 'Kondapur', value: 'Kondapur' },
  { label: 'Kukatpally', value: 'Kukatpally' },
  { label: 'LB Nagar', value: 'LB Nagar' },
  { label: 'Ameerpet', value: 'Ameerpet' },
  { label: 'Banjara Hills', value: 'Banjara Hills' },
  { label: 'Jubilee Hills', value: 'Jubilee Hills' },
  { label: 'Secunderabad', value: 'Secunderabad' },
  { label: 'Koramangala', value: 'Koramangala' },
  { label: 'Indiranagar', value: 'Indiranagar' },
  { label: 'Whitefield', value: 'Whitefield' },
  { label: 'Hinjewadi', value: 'Hinjewadi' },
  { label: 'Baner', value: 'Baner' },
  { label: 'Andheri', value: 'Andheri' },
  { label: 'Bandra', value: 'Bandra' },
  { label: 'T. Nagar', value: 'T. Nagar' },
  { label: 'Velachery', value: 'Velachery' },
];

const TRAINING_TYPE_LABELS: Record<TrainingOfferingRow['trainingType'], string> = {
  ONE_TO_ONE: 'One-to-One',
  SMALL_BATCH: 'Small Batch',
  GROUP: 'Group',
  CORPORATE: 'Corporate',
};

const PRESET_CAPACITIES: Record<TrainingOfferingRow['trainingType'], { min: string; max: string }> = {
  ONE_TO_ONE: { min: '1', max: '1' },
  SMALL_BATCH: { min: '2', max: '5' },
  GROUP: { min: '6', max: '20' },
  CORPORATE: { min: '5', max: '30' },
};

export const TrainerOfferingsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.showToast);

  const skillsQuery = useQuery({
    queryKey: ['trainer', 'skills'],
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<TrainerSkillOption[]>>('/trainer/skills');
      return res.data.data;
    },
  });

  const modesQuery = useQuery({
    queryKey: ['trainer', 'modes'],
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<TrainerModeSettings>>('/trainer/modes');
      return res.data.data;
    },
  });

  const offeringsQuery = useQuery({
    queryKey: ['trainer', 'offerings'],
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<TrainingOfferingRow[]>>('/trainer/offerings');
      return res.data.data;
    },
  });

  const availabilityQuery = useQuery({
    queryKey: ['trainer', 'availability'],
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<AvailabilitySummaryRow[]>>(
        '/trainer/availability',
      );
      return res.data.data;
    },
  });

  const platformConfigQuery = useQuery({
    queryKey: ['trainer', 'training-config'],
    refetchInterval: 15000,
    queryFn: async () => {
      const res = await apiClient.get<
        ApiSuccessResponse<{
          supportedModes?: string[];
          defaultPlatforms?: string[];
          defaultTimeZone?: string;
          supportedCurrencies?: string[];
          minOfferingPrice?: number;
          batchPresets?: Record<string, { label?: string; min: number; max: number; editable: boolean }>;
          pricingNote?: string;
        }>
      >('/trainer/training-config');
      const d = res.data?.data;
      return d && !Array.isArray(d) ? d : null;
    },
  });

  const adminPlatformOptions = useMemo(() => {
    const custom = platformConfigQuery.data?.defaultPlatforms ?? [];
    if (custom.length === 0) return PLATFORM_OPTIONS;
    return custom.map((p) => ({ label: p, value: p }));
  }, [platformConfigQuery.data]);

  const adminCurrencyOptions = useMemo(() => {
    const custom = platformConfigQuery.data?.supportedCurrencies ?? [];
    if (custom.length === 0) {
      return [
        { label: 'INR', value: 'INR' },
        { label: 'USD', value: 'USD' },
        { label: 'EUR', value: 'EUR' },
      ];
    }
    return custom.map((c) => ({ label: c, value: c }));
  }, [platformConfigQuery.data]);

  const effectivePresets = useMemo(() => {
    const configured = platformConfigQuery.data?.batchPresets ?? {};
    return {
      ONE_TO_ONE: configured.ONE_TO_ONE ?? { label: 'One-to-One (1 seat)', min: 1, max: 1, editable: false },
      SMALL_BATCH: configured.SMALL_BATCH ?? { label: 'Small Batch (2–5)', min: 2, max: 5, editable: true },
      GROUP: configured.GROUP ?? { label: 'Group Batch', min: 6, max: 20, editable: true },
      CORPORATE: configured.CORPORATE ?? { label: 'Corporate', min: 5, max: 30, editable: true },
    };
  }, [platformConfigQuery.data]);

  const [hasUnsavedModes, setHasUnsavedModes] = useState(false);
  const hasUnsavedModesRef = useRef(false);
  const [modeForm, setModeForm] = useState<{
    onlineEnabled: boolean;
    onlinePlatforms: string[];
    onlineTimingNotes: string;
    primaryTimeZone: string;
    offlineEnabled: boolean;
    offlineCities: string[];
    preferredLocations: string[];
    travelAvailable: boolean;
    maxTravelDistanceKm: string;
  } | null>(null);

  useEffect(() => {
    if (modesQuery.data && !hasUnsavedModesRef.current) {
      const m = modesQuery.data;
      const initialCities =
        m.offlineCities && m.offlineCities.length > 0
          ? m.offlineCities
          : m.offlineCity
            ? [m.offlineCity]
            : [];
      setModeForm({
        onlineEnabled: m.onlineEnabled,
        onlinePlatforms: m.onlinePlatforms,
        onlineTimingNotes: m.onlineTimingNotes || '',
        primaryTimeZone: m.primaryTimeZone || 'Asia/Kolkata',
        offlineEnabled: m.offlineEnabled,
        offlineCities: initialCities,
        preferredLocations: m.preferredLocations ?? [],
        travelAvailable: m.travelAvailable,
        maxTravelDistanceKm: m.maxTravelDistanceKm !== null ? String(m.maxTravelDistanceKm) : '15',
      });
    }
  }, [modesQuery.data]);

  const [filterMode, setFilterMode] = useState<'ALL' | 'ONLINE' | 'OFFLINE'>('ALL');
  const [filterType, setFilterType] = useState<'ALL' | TrainingOfferingRow['trainingType']>('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TrainingOfferingRow | null>(null);
  const [trainerSkillId, setTrainerSkillId] = useState('');
  const [trainingMode, setTrainingMode] = useState<'ONLINE' | 'OFFLINE'>('ONLINE');
  const [trainingType, setTrainingType] = useState<TrainingOfferingRow['trainingType']>('ONE_TO_ONE');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [durationValue, setDurationValue] = useState('4');
  const [durationUnit, setDurationUnit] = useState<'HOURS' | 'DAYS' | 'WEEKS'>('WEEKS');
  const [totalSessions, setTotalSessions] = useState('12');
  const [price, setPrice] = useState('8000');
  const [currency, setCurrency] = useState('INR');
  const [minBatchSize, setMinBatchSize] = useState('1');
  const [maxBatchSize, setMaxBatchSize] = useState('1');
  const [deleteTarget, setDeleteTarget] = useState<TrainingOfferingRow | null>(null);

  const refreshAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['trainer', 'modes'] }),
      queryClient.invalidateQueries({ queryKey: ['trainer', 'offerings'] }),
      queryClient.invalidateQueries({ queryKey: ['trainer', 'availability'] }),
      queryClient.invalidateQueries({ queryKey: ['trainer', 'dashboard'] }),
    ]);
  };

  const updateModeField = (
    updater: (prev: NonNullable<typeof modeForm>) => NonNullable<typeof modeForm>,
  ) => {
    hasUnsavedModesRef.current = true;
    setHasUnsavedModes(true);
    setModeForm((prev) => (prev ? updater(prev) : prev));
  };

  const saveModesMutation = useMutation({
    mutationFn: () => {
      if (!modeForm) return Promise.reject(new Error('Mode settings not loaded'));
      return apiClient.put('/trainer/modes', {
        onlineEnabled: modeForm.onlineEnabled,
        onlinePlatforms: modeForm.onlinePlatforms,
        onlineTimingNotes: modeForm.onlineTimingNotes || null,
        primaryTimeZone: modeForm.primaryTimeZone,
        offlineEnabled: modeForm.offlineEnabled,
        offlineCity: modeForm.offlineCities[0] || null,
        offlineCities: modeForm.offlineCities,
        preferredLocations: modeForm.preferredLocations,
        travelAvailable: modeForm.travelAvailable,
        maxTravelDistanceKm: modeForm.travelAvailable
          ? Number(modeForm.maxTravelDistanceKm || 0)
          : null,
      });
    },
    onSuccess: async () => {
      hasUnsavedModesRef.current = false;
      setHasUnsavedModes(false);
      showToast('Delivery mode settings saved', 'success');
      await refreshAll();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const saveOfferingMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        trainerSkillId,
        trainingMode,
        trainingType,
        title,
        description: description || null,
        courseDurationValue: Number(durationValue),
        courseDurationUnit: durationUnit,
        totalSessions: Number(totalSessions),
        price: Number(price),
        currency,
        minBatchSize: Number(minBatchSize),
        maxBatchSize: Number(maxBatchSize),
      };
      if (editing) {
        const { trainerSkillId: _unused, ...updateBody } = payload;
        const res = await apiClient.patch(`/trainer/offerings/${editing.id}`, updateBody);
        return res.data;
      }
      const res = await apiClient.post('/trainer/offerings', payload);
      return res.data;
    },
    onSuccess: async () => {
      showToast(editing ? 'Training offering updated' : 'Training offering created', 'success');
      setModalOpen(false);
      await refreshAll();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const toggleOfferingMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      apiClient.patch(`/trainer/offerings/${id}/toggle`, { isActive }),
    onSuccess: async (_res, vars) => {
      showToast(vars.isActive ? 'Offering activated' : 'Offering paused', 'success');
      await refreshAll();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const deleteOfferingMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/trainer/offerings/${id}`),
    onSuccess: async () => {
      showToast('Training offering deleted', 'success');
      setDeleteTarget(null);
      await refreshAll();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const demoEligibleSkills = useMemo(
    () => (skillsQuery.data ?? []).filter((s) => Boolean(s.demoVideoId) && s.demoStatus !== 'REJECTED'),
    [skillsQuery.data],
  );

  const skillsMissingDemo = useMemo(
    () => (skillsQuery.data ?? []).filter((s) => !s.demoVideoId || s.demoStatus === 'REJECTED'),
    [skillsQuery.data],
  );

  const filteredOfferings = useMemo(() => {
    return (offeringsQuery.data ?? []).filter((o) => {
      if (filterMode !== 'ALL' && o.trainingMode !== filterMode) return false;
      if (filterType !== 'ALL' && o.trainingType !== filterType) return false;
      return true;
    });
  }, [offeringsQuery.data, filterMode, filterType]);

  const openCreateModal = () => {
    setEditing(null);
    setTrainerSkillId(demoEligibleSkills[0]?.id || '');
    setTrainingMode(modeForm?.onlineEnabled ? 'ONLINE' : 'OFFLINE');
    setTrainingType('ONE_TO_ONE');
    setTitle('');
    setDescription('');
    setDurationValue('4');
    setDurationUnit('WEEKS');
    setTotalSessions('12');
    setPrice('8000');
    setCurrency('INR');
    setMinBatchSize('1');
    setMaxBatchSize('1');
    setModalOpen(true);
  };

  const openEditModal = (row: TrainingOfferingRow) => {
    setEditing(row);
    setTrainerSkillId(row.trainerSkillId);
    setTrainingMode(row.trainingMode);
    setTrainingType(row.trainingType);
    setTitle(row.title);
    setDescription(row.description || '');
    setDurationValue(String(row.courseDurationValue));
    setDurationUnit(row.courseDurationUnit);
    setTotalSessions(String(row.totalSessions));
    setPrice(String(row.price));
    setCurrency(row.currency);
    setMinBatchSize(String(row.minBatchSize));
    setMaxBatchSize(String(row.maxBatchSize));
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Training Offerings & Delivery Modes"
        description="Configure your Online/Offline teaching modes and publish skill-linked courses with transparent batch capacities and pricing."
        breadcrumbs={[{ label: 'Trainer', to: '/trainer/dashboard' }, { label: 'Offerings' }]}
        actions={
          <Button
            icon={<Plus className="h-4 w-4" />}
            disabled={demoEligibleSkills.length === 0}
            onClick={openCreateModal}
          >
            Add Offering
          </Button>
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
          <div className="rounded-control border-2 border-brand-primary bg-brand-soft px-3 py-2">
            <strong className="text-brand-primary">4. Modes &amp; Offerings</strong>
            <span className="block text-[11px] text-brand-text">Course price &amp; batch size</span>
          </div>
          <Link to="/trainer/availability" className="rounded-control border border-brand-border bg-brand-light/40 px-3 py-2 hover:border-brand-primary">
            <strong>5. Availability Slots</strong>
            <span className="block text-[11px] text-brand-muted">Weekly days &amp; times</span>
          </Link>
        </div>
      </div>

      {/* Mode Settings Card */}
      {modesQuery.isLoading || !modeForm ? (
        <LoadingSkeleton rows={3} />
      ) : modesQuery.error ? (
        <ErrorState message={getApiErrorMessage(modesQuery.error)} onRetry={() => modesQuery.refetch()} />
      ) : (
        <div className="rounded-card border border-brand-border bg-white p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-brand-border pb-3">
            <div>
              <h2 className="text-base font-semibold text-brand-text">Delivery Mode Configuration</h2>
              <p className="text-xs text-brand-muted">
                Enable Online, Offline, or Both modes with platforms, cities, areas, and travel radius.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {hasUnsavedModes && (
                <Badge variant="warning">Unsaved changes</Badge>
              )}
              <Button
                size="sm"
                loading={saveModesMutation.isPending}
                onClick={() => saveModesMutation.mutate()}
              >
                Save Mode Settings
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Online Mode Column */}
            <div className="rounded-card border border-brand-border bg-brand-light/40 p-4 space-y-3">
              <div className="flex items-center gap-2 text-brand-primary font-semibold text-sm">
                <Laptop className="h-4 w-4" />
                <span>Online Training</span>
              </div>
              <Switch
                label="Accept Online Sessions"
                description="Live virtual 1-on-1, batch, or corporate classes"
                checked={modeForm.onlineEnabled}
                onChange={(val) => updateModeField((prev) => ({ ...prev, onlineEnabled: val }))}
              />
              {modeForm.onlineEnabled && (
                <div className="space-y-3 pt-1">
                  <MultiSelect
                    label="Supported Meeting Platforms"
                    creatable
                    options={adminPlatformOptions}
                    value={modeForm.onlinePlatforms}
                    onChange={(vals) => updateModeField((prev) => ({ ...prev, onlinePlatforms: vals }))}
                    placeholder="Select or type Zoom, Meet, Teams..."
                  />
                  <Select
                    label="Primary Time Zone"
                    options={TIMEZONE_OPTIONS}
                    value={modeForm.primaryTimeZone}
                    onChange={(e) =>
                      updateModeField((prev) => ({ ...prev, primaryTimeZone: e.target.value }))
                    }
                  />
                  <Input
                    label="General Timing Preferences (Summary Note)"
                    placeholder="e.g., Weekdays evening & Weekend mornings"
                    helperText="Exact bookable day & time windows are scheduled per-skill on the Availability page."
                    value={modeForm.onlineTimingNotes}
                    onChange={(e) =>
                      updateModeField((prev) => ({ ...prev, onlineTimingNotes: e.target.value }))
                    }
                  />
                  <div className="rounded-control border border-brand-border bg-white p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-brand-text flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-brand-primary" />
                        Live Online Weekly Slots
                      </span>
                      <Link
                        to="/trainer/availability"
                        className="text-xs font-semibold text-brand-primary hover:underline inline-flex items-center gap-1"
                      >
                        Add / Edit Times <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                    {(availabilityQuery.data ?? []).filter(
                      (r) => r.isActive && r.trainingMode === 'ONLINE',
                    ).length === 0 ? (
                      <p className="text-xs text-brand-muted">
                        No online schedule rules yet — add multi-day &amp; multi-time slots in Availability.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {(availabilityQuery.data ?? [])
                          .filter((r) => r.isActive && r.trainingMode === 'ONLINE')
                          .map((r) => (
                            <Badge key={r.id}>
                              {r.skillName}: {r.daysOfWeek.join(',')} {r.startTime}–{r.endTime} ({r.timeZoneShort})
                            </Badge>
                          ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Offline Mode Column */}
            <div className="rounded-card border border-brand-border bg-brand-light/40 p-4 space-y-3">
              <div className="flex items-center gap-2 text-brand-primary font-semibold text-sm">
                <MapPin className="h-4 w-4" />
                <span>Offline / Classroom Training</span>
              </div>
              <Switch
                label="Accept In-Person / Classroom Sessions"
                description="Teach at client venues, institutes, or local training centers"
                checked={modeForm.offlineEnabled}
                onChange={(val) => updateModeField((prev) => ({ ...prev, offlineEnabled: val }))}
              />
              {modeForm.offlineEnabled && (
                <div className="space-y-3 pt-1">
                  <MultiSelect
                    label="Teaching Cities (Multi-select or type & press Enter)"
                    creatable
                    options={CITY_OPTIONS}
                    value={modeForm.offlineCities}
                    onChange={(vals) => updateModeField((prev) => ({ ...prev, offlineCities: vals }))}
                    placeholder="Select Hyderabad, Bengaluru, or type a city..."
                    helperText={
                      modeForm.offlineCities.length > 0
                        ? `Selected (${modeForm.offlineCities.length}): ${modeForm.offlineCities.join(', ')}`
                        : 'Select one or more cities where you deliver classroom sessions.'
                    }
                  />
                  <MultiSelect
                    label="Preferred Teaching Areas / Localities (Multi-select or type & press Enter)"
                    creatable
                    options={AREA_OPTIONS}
                    value={modeForm.preferredLocations}
                    onChange={(vals) =>
                      updateModeField((prev) => ({ ...prev, preferredLocations: vals }))
                    }
                    placeholder="Select or type Hitech City, Madhapur, LB Nagar..."
                    helperText={
                      modeForm.preferredLocations.length > 0
                        ? `Selected (${modeForm.preferredLocations.length}): ${modeForm.preferredLocations.join(', ')}`
                        : 'Add neighborhoods or hubs so local applicants can filter you accurately.'
                    }
                  />
                  <Switch
                    label="Willing to Travel Within City"
                    checked={modeForm.travelAvailable}
                    onChange={(val) => updateModeField((prev) => ({ ...prev, travelAvailable: val }))}
                  />
                  {modeForm.travelAvailable && (
                    <Input
                      label="Max Travel Distance (km)"
                      type="number"
                      min={0}
                      max={500}
                      value={modeForm.maxTravelDistanceKm}
                      onChange={(e) =>
                        updateModeField((prev) => ({
                          ...prev,
                          maxTravelDistanceKm: e.target.value,
                        }))
                      }
                    />
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Offerings Filter & List */}
      <div className="rounded-card border border-brand-border bg-white p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-brand-text">Published &amp; Draft Course Offerings</h2>
            <p className="text-xs text-brand-muted">
              Link each offering to one of your skills with mode, training format, capacities, and pricing.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full sm:w-auto">
            <Select
              aria-label="Filter by mode"
              options={[
                { label: 'All Modes', value: 'ALL' },
                { label: 'Online', value: 'ONLINE' },
                { label: 'Offline', value: 'OFFLINE' },
              ]}
              value={filterMode}
              onChange={(e) => setFilterMode(e.target.value as 'ALL' | 'ONLINE' | 'OFFLINE')}
            />
            <Select
              aria-label="Filter by training type"
              options={[
                { label: 'All Types', value: 'ALL' },
                { label: 'One-to-One', value: 'ONE_TO_ONE' },
                { label: 'Small Batch', value: 'SMALL_BATCH' },
                { label: 'Group', value: 'GROUP' },
                { label: 'Corporate', value: 'CORPORATE' },
              ]}
              value={filterType}
              onChange={(e) =>
                setFilterType(e.target.value as 'ALL' | TrainingOfferingRow['trainingType'])
              }
            />
          </div>
        </div>

        {!skillsQuery.isLoading && skillsMissingDemo.length > 0 && (
          <div className="rounded-control border border-[#FDE68A] bg-[#FEF3C7]/60 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-start gap-2 text-xs text-[#92400E]">
              <Video className="h-4 w-4 shrink-0 mt-0.5 text-[#B45309]" />
              <div>
                <p className="font-semibold">Demo video required before creating course offerings</p>
                <p>
                  {demoEligibleSkills.length === 0
                    ? 'Upload a skill demo video under Demo Videos first, then create an offering for that skill.'
                    : `Upload a demo video first to create offerings for: ${skillsMissingDemo.map((s) => s.skillName).join(', ')}.`}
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

        {offeringsQuery.isLoading ? (
          <LoadingSkeleton rows={4} />
        ) : offeringsQuery.error ? (
          <ErrorState
            message={getApiErrorMessage(offeringsQuery.error)}
            onRetry={() => offeringsQuery.refetch()}
          />
        ) : filteredOfferings.length === 0 ? (
          <EmptyState
            icon={<Globe className="h-6 w-6" />}
            title="No training offerings yet"
            description={
              demoEligibleSkills.length === 0
                ? 'Upload a demo video for one of your skills first, then create your course offering with fee and batch capacity.'
                : 'Create your first course offering (1-on-1, Small Batch, Group, or Corporate) with custom seat capacity and pricing.'
            }
            action={
              demoEligibleSkills.length > 0 ? (
                <Button icon={<Plus className="h-4 w-4" />} onClick={openCreateModal}>
                  Create First Offering
                </Button>
              ) : (
                <Link to="/trainer/demos">
                  <Button icon={<Video className="h-4 w-4" />}>Upload Demo Video First</Button>
                </Link>
              )
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredOfferings.map((off) => (
              <div
                key={off.id}
                className="rounded-card border border-brand-border bg-white p-4 flex flex-col justify-between gap-4 hover:border-brand-primary/40 transition-colors"
              >
                <div className="space-y-2.5 min-w-0">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-brand-primary">{off.skillName}</p>
                      <h3 className="text-base font-semibold text-brand-text break-words">{off.title}</h3>
                    </div>
                    <StatusBadge status={off.isActive ? 'ACTIVE' : 'INACTIVE'} />
                  </div>

                  {off.description && (
                    <p className="text-xs text-brand-muted line-clamp-2 break-words">{off.description}</p>
                  )}

                  {off.complianceNotes && (
                    <div className="rounded-control border border-[#FECACA] bg-[#FEE2E2]/50 px-2.5 py-1.5 text-xs text-[#B91C1C]">
                      Admin Note: {off.complianceNotes}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Badge>{off.trainingMode}</Badge>
                    <Badge variant="info">{TRAINING_TYPE_LABELS[off.trainingType]}</Badge>
                    <span className="inline-flex items-center gap-1 rounded-md bg-brand-primary px-2.5 py-0.5 text-xs font-semibold text-white tabular-nums">
                      {off.currency} {off.price.toLocaleString()}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md border border-brand-primary/20 bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand-primary tabular-nums">
                      <Users className="h-3 w-3" />
                      {off.minBatchSize === off.maxBatchSize
                        ? `${off.maxBatchSize} seat`
                        : `${off.minBatchSize}–${off.maxBatchSize} seats`}
                    </span>
                  </div>

                  <p className="text-xs text-brand-muted tabular-nums">
                    Duration: {off.courseDurationValue} {off.courseDurationUnit.toLowerCase()} ·{' '}
                    {off.totalSessions} session{off.totalSessions > 1 ? 's' : ''} ·{' '}
                    {off.availabilityRulesCount} schedule rule{off.availabilityRulesCount === 1 ? '' : 's'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-brand-border pt-3">
                  <Button
                    size="sm"
                    variant="ghost"
                    loading={toggleOfferingMutation.isPending}
                    onClick={() =>
                      toggleOfferingMutation.mutate({ id: off.id, isActive: !off.isActive })
                    }
                  >
                    {off.isActive ? 'Pause Offering' : 'Activate'}
                  </Button>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      icon={<Pencil className="h-3.5 w-3.5" />}
                      onClick={() => openEditModal(off)}
                    >
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Trash2 className="h-3.5 w-3.5 text-[#B91C1C]" />}
                      onClick={() => setDeleteTarget(off)}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add/Edit Offering Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Training Offering' : 'Create Training Offering'}
        subtitle="Define training mode, format, custom batch capacities, sessions, and course fee."
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button
              loading={saveOfferingMutation.isPending}
              disabled={!trainerSkillId || title.trim().length < 3}
              onClick={() => saveOfferingMutation.mutate()}
              className="w-full sm:w-auto"
            >
              {editing ? 'Save Changes' : 'Create Offering'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {!editing && (
            <Select
              label="Linked Trainer Skill (Demo Uploaded)"
              required
              placeholder={
                demoEligibleSkills.length === 0 ? 'Upload a demo video first' : undefined
              }
              options={demoEligibleSkills.map((s) => ({
                label: `${s.skillName} (${s.categoryName} · Demo: ${s.demoStatus})`,
                value: s.id,
              }))}
              value={trainerSkillId}
              onChange={(e) => setTrainerSkillId(e.target.value)}
            />
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Training Mode"
              required
              options={
                (platformConfigQuery.data?.supportedModes ?? []).some((m) => m === 'OFFLINE') ||
                (platformConfigQuery.data?.supportedModes ?? []).length === 0
                  ? [
                      ...((platformConfigQuery.data?.supportedModes ?? []).length === 0 ||
                      (platformConfigQuery.data?.supportedModes ?? []).includes('ONLINE')
                        ? [{ label: 'Online', value: 'ONLINE' }]
                        : []),
                      ...((platformConfigQuery.data?.supportedModes ?? []).length === 0 ||
                      (platformConfigQuery.data?.supportedModes ?? []).includes('OFFLINE')
                        ? [{ label: 'Offline / Classroom', value: 'OFFLINE' }]
                        : []),
                    ]
                  : [{ label: 'Online', value: 'ONLINE' }]
              }
              value={trainingMode}
              onChange={(e) => setTrainingMode(e.target.value as 'ONLINE' | 'OFFLINE')}
            />
            <Select
              label="Training Format"
              required
              options={[
                { label: effectivePresets.ONE_TO_ONE.label || 'One-to-One', value: 'ONE_TO_ONE' },
                { label: effectivePresets.SMALL_BATCH.label || 'Small Batch', value: 'SMALL_BATCH' },
                { label: effectivePresets.GROUP.label || 'Group Batch', value: 'GROUP' },
                { label: effectivePresets.CORPORATE.label || 'Corporate', value: 'CORPORATE' },
              ]}
              value={trainingType}
              onChange={(e) => {
                const nextType = e.target.value as TrainingOfferingRow['trainingType'];
                setTrainingType(nextType);
                const preset = effectivePresets[nextType] ?? PRESET_CAPACITIES[nextType];
                setMinBatchSize(String(preset.min));
                setMaxBatchSize(String(preset.max));
              }}
            />
          </div>

          <Input
            label="Course / Offering Title"
            required
            placeholder="e.g., Full-Stack Spring Boot Bootcamp"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <Textarea
            label="Curriculum Overview"
            placeholder="Key modules covered, hands-on projects, and prerequisites..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Min Batch Size"
              type="number"
              required
              min={1}
              disabled={!effectivePresets[trainingType]?.editable}
              value={minBatchSize}
              onChange={(e) => setMinBatchSize(e.target.value)}
            />
            <Input
              label="Max Batch Size"
              type="number"
              required
              min={1}
              disabled={!effectivePresets[trainingType]?.editable}
              value={maxBatchSize}
              onChange={(e) => setMaxBatchSize(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Course Duration"
              type="number"
              required
              min={1}
              value={durationValue}
              onChange={(e) => setDurationValue(e.target.value)}
            />
            <Select
              label="Duration Unit"
              required
              options={[
                { label: 'Weeks', value: 'WEEKS' },
                { label: 'Days', value: 'DAYS' },
                { label: 'Hours', value: 'HOURS' },
              ]}
              value={durationUnit}
              onChange={(e) => setDurationUnit(e.target.value as 'HOURS' | 'DAYS' | 'WEEKS')}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Total Sessions"
              type="number"
              required
              min={1}
              value={totalSessions}
              onChange={(e) => setTotalSessions(e.target.value)}
            />
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-1">
                <Select
                  label="Currency"
                  options={adminCurrencyOptions}
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                />
              </div>
              <div className="col-span-2">
                <Input
                  label="Expected Payout / Ref Rate"
                  helperText={
                    platformConfigQuery.data?.pricingNote ||
                    'Admin decides final session fee for learners.'
                  }
                  type="number"
                  required
                  min={0}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteOfferingMutation.mutate(deleteTarget.id);
        }}
        title="Delete Training Offering"
        message={`Delete "${deleteTarget?.title}"? Linked availability rules will keep their skill assignment.`}
        confirmLabel="Delete"
        variant="danger"
        loading={deleteOfferingMutation.isPending}
      />
    </div>
  );
};
