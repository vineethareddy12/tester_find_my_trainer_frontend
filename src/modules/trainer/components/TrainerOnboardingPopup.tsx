import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, Briefcase, Calendar, CheckCircle2, FileText, Plus, Trash2, Upload, UserCircle } from 'lucide-react';
import {
  Badge,
  Button,
  Checkbox,
  Input,
  Modal,
  Select,
  Textarea,
} from '../../../shared/components';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { apiClient, getApiErrorMessage } from '../../../shared/services/apiClient';
import { managedMedia } from '../../../shared/services/managedMedia';
import { ApiSuccessResponse } from '../../../shared/types/api.types';

import { TrainerOnboardingContactCard, type TrainerContactDetails } from './TrainerOnboardingContactCard';
import { InterviewReadinessChecklist, type InterviewReadiness } from './InterviewReadinessChecklist';

interface TrainerOnboardingPopupProps {
  interviewReadiness?: InterviewReadiness;
  open: boolean;
  onClose: () => void;
  profileCompletionPct: number;
  totalSkills: number;
  initialData?: {
    expectedFee: number | null;
    expectedCurrency: string;
    preferredModes: string[];
    preferredBatches: string[];
    availableFromMonth: string | null;
    availableToMonth: string | null;
  };
}

interface CatalogSkill {
  id: string;
  name: string;
  category?: { name: string };
}

interface TrainerSkillItem {
  id: string;
  skillId: string;
  skillName: string;
  proficiencyLevel: string;
  yearsOfExperience: number;
}

const MODE_OPTIONS = [
  { label: 'Online Live Training', value: 'ONLINE' },
  { label: 'Offline / Classroom Training', value: 'OFFLINE' },
];

const BATCH_OPTIONS = [
  { label: 'One-to-One (1 seat)', value: 'ONE_TO_ONE' },
  { label: 'Small Batch (2–5)', value: 'SMALL_BATCH' },
  { label: 'Group Batch (6–20)', value: 'GROUP' },
  { label: 'Corporate Cohort', value: 'CORPORATE' },
];

function currentMonthIso(): string {
  return new Date().toISOString().slice(0, 7);
}

function nextYearMonthIso(): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  return d.toISOString().slice(0, 7);
}

export const TrainerOnboardingPopup: React.FC<TrainerOnboardingPopupProps> = ({
  open,
  onClose,
  profileCompletionPct,
  totalSkills,
  initialData,
  interviewReadiness,
}) => {
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.showToast);

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [closeWarning, setCloseWarning] = useState(false);

  const handleRequestClose = () => {
    if (step < 4) {
      setCloseWarning(true);
      showToast('Please complete all mandatory onboarding steps first.', 'warning');
      return;
    }
    setCloseWarning(false);
    onClose();
  };

  // Step 1: Mandatory Profile Fields
  const [headline, setHeadline] = useState('');
  const [primaryExpertise, setPrimaryExpertise] = useState('');
  const [experienceYears, setExperienceYears] = useState('');
  const [city, setCity] = useState('');
  const [bio, setBio] = useState('');
  const [resumeFileName, setResumeFileName] = useState<string | null>(null);
  const [uploadingResume, setUploadingResume] = useState(false);

  // Step 2: Mandatory Skills
  const [selectedSkillId, setSelectedSkillId] = useState('');
  const [proficiencyLevel, setProficiencyLevel] = useState('');
  const [skillYears, setSkillYears] = useState('');

  // Step 3: Fee, Modes, Batches & Availability
  const [expectedFee, setExpectedFee] = useState(
    initialData?.expectedFee !== null && initialData?.expectedFee !== undefined
      ? String(initialData.expectedFee)
      : '5000',
  );
  const [expectedCurrency, setExpectedCurrency] = useState(initialData?.expectedCurrency || 'INR');
  const [preferredModes, setPreferredModes] = useState<string[]>(
    initialData?.preferredModes?.length ? initialData.preferredModes : ['ONLINE'],
  );
  const [preferredBatches, setPreferredBatches] = useState<string[]>(
    initialData?.preferredBatches?.length ? initialData.preferredBatches : ['ONE_TO_ONE'],
  );
  const [availableFromMonth, setAvailableFromMonth] = useState(
    initialData?.availableFromMonth || currentMonthIso(),
  );
  const [availableToMonth, setAvailableToMonth] = useState(
    initialData?.availableToMonth || nextYearMonthIso(),
  );

  const profileQuery = useQuery({
    queryKey: ['trainer', 'profile'],
    enabled: open,
    queryFn: async () => {
      const res = await apiClient.get<
        ApiSuccessResponse<TrainerContactDetails & {
          headline?: string | null;
          primaryExpertise?: string | null;
          totalExperienceYears?: number | null;
          experienceProvided?: boolean;
          city?: string | null;
          bio?: string | null;
        }>
      >('/trainer/profile');
      return res.data.data;
    },
  });

  // Contact-only saves refresh the same query without replacing unsaved onboarding inputs.
  const hasSavedProfile = Boolean(profileQuery.data);
  const savedHeadline = profileQuery.data?.headline;
  const savedExpertise = profileQuery.data?.primaryExpertise;
  const savedExperience = profileQuery.data?.totalExperienceYears;
  const hasSavedExperience = profileQuery.data?.experienceProvided;
  const savedCity = profileQuery.data?.city;
  const savedBio = profileQuery.data?.bio;

  useEffect(() => {
    if (!hasSavedProfile) return;
    setHeadline(savedHeadline || '');
    setPrimaryExpertise(savedExpertise || '');
    setExperienceYears(hasSavedExperience ? String(savedExperience ?? 0) : '');
    setCity(savedCity || '');
    setBio(savedBio || '');
  }, [hasSavedProfile, savedHeadline, savedExpertise, savedExperience, hasSavedExperience, savedCity, savedBio]);

  const catalogSkillsQuery = useQuery({
    queryKey: ['public', 'skills', 'catalog'],
    enabled: open && step === 2,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<CatalogSkill[]>>('/skills');
      return res.data.data;
    },
  });

  const mySkillsQuery = useQuery({
    queryKey: ['trainer', 'skills'],
    enabled: open && step === 2,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<TrainerSkillItem[]>>('/trainer/skills');
      return res.data.data;
    },
  });

  const saveProfileMutation = useMutation({
    mutationFn: () =>
      apiClient.patch('/trainer/profile', {
        headline: headline.trim(),
        primaryExpertise: primaryExpertise.trim(),
        totalExperienceYears: Number(experienceYears),
        city: city.trim(),
        bio: bio.trim(),
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['trainer', 'profile'] }),
        queryClient.invalidateQueries({ queryKey: ['trainer', 'dashboard'] }),
      ]);
      setStep(2);
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const addSkillMutation = useMutation({
    mutationFn: () =>
      apiClient.post('/trainer/skills', {
        skillId: selectedSkillId,
        proficiencyLevel,
        yearsExperience: Math.max(0, Number(skillYears) || 0),
      }),
    onSuccess: async () => {
      showToast('Skill added to your profile', 'success');
      setSelectedSkillId('');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['trainer', 'skills'] }),
        queryClient.invalidateQueries({ queryKey: ['trainer', 'dashboard'] }),
      ]);
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const removeSkillMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/trainer/skills/${id}`),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['trainer', 'skills'] }),
        queryClient.invalidateQueries({ queryKey: ['trainer', 'dashboard'] }),
      ]);
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const savePreferencesMutation = useMutation({
    mutationFn: () =>
      apiClient.post('/trainer/onboarding-preferences', {
        expectedFee: Number(expectedFee || 0),
        expectedCurrency,
        preferredModes,
        preferredBatches,
        availableFromMonth,
        availableToMonth,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['trainer', 'dashboard'] });
      setStep(4);
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const handleResumeUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingResume(true);
    try {
      const uploaded = await managedMedia.uploadDocument(file, 'RESUME');
      await apiClient.post('/trainer/profile/documents', { documentType: 'RESUME', uploadId: uploaded.uploadId });
      setResumeFileName(file.name);
      showToast('Resume uploaded successfully', 'success');
      await queryClient.invalidateQueries({ queryKey: ['trainer', 'dashboard'] });
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not upload resume'), 'error');
    } finally {
      setUploadingResume(false);
    }
  };

  const toggleItem = (list: string[], value: string, checked: boolean) =>
    checked ? Array.from(new Set([...list, value])) : list.filter((x) => x !== value);

  const mySkills = mySkillsQuery.data ?? [];
  const effectiveSkillCount = Math.max(totalSkills, mySkills.length);
  const step1Valid =
    experienceYears.trim() !== '' && Number.isFinite(Number(experienceYears)) &&
    Number(experienceYears) >= 0 && Number(experienceYears) <= 60 &&
    headline.trim().length >= 3 &&
    primaryExpertise.trim().length >= 2 &&
    city.trim().length >= 2 &&
    bio.trim().length >= 10;

  const step3Valid =
    Number(expectedFee) >= 0 &&
    preferredModes.length > 0 &&
    preferredBatches.length > 0 &&
    Boolean(availableFromMonth) &&
    Boolean(availableToMonth);

  const stepTitles: Record<1 | 2 | 3 | 4, string> = {
    1: 'Step 1 of 3: Complete Your Trainer Profile',
    2: 'Step 2 of 3: Add Your Teaching Skills',
    3: 'Step 3 of 3: Fee, Modes, Batches & Availability',
    4: 'Onboarding Complete — Pending Admin Review',
  };

  return (
    <Modal
      open={open}
      onClose={handleRequestClose}
      maxWidth="md"
      title={stepTitles[step]}
      subtitle={
        step === 4
          ? 'Your profile, skills, and availability have been submitted.'
          : `Profile Completion: ${profileCompletionPct}% • Complete these mandatory steps for Admin interview review.`
      }
      footer={
        step === 1 ? (
          <div className="flex items-center justify-end w-full gap-2">
            <Button
              loading={saveProfileMutation.isPending}
              disabled={!step1Valid}
              onClick={() => {
                setCloseWarning(false);
                saveProfileMutation.mutate();
              }}
            >
              Save Profile &amp; Next: Skills →
            </Button>
          </div>
        ) : step === 2 ? (
          <div className="flex items-center justify-between w-full gap-2">
            <Button variant="outline" size="sm" onClick={() => setStep(1)}>
              ← Back to Profile
            </Button>
            <Button
              disabled={effectiveSkillCount === 0}
              onClick={() => {
                setCloseWarning(false);
                setStep(3);
              }}
            >
              Next: Fee &amp; Availability →
            </Button>
          </div>
        ) : step === 3 ? (
          <div className="flex items-center justify-between w-full gap-2">
            <Button variant="outline" size="sm" onClick={() => setStep(2)}>
              ← Back to Skills
            </Button>
            <Button
              loading={savePreferencesMutation.isPending}
              disabled={!step3Valid}
              onClick={() => {
                setCloseWarning(false);
                savePreferencesMutation.mutate();
              }}
            >
              Submit for Admin Review
            </Button>
          </div>
        ) : (
          <Button onClick={onClose} fullWidth>
            Done — Go to Trainer Portal
          </Button>
        )
      }
    >
      <div className="space-y-4">
        {closeWarning && step < 4 && (
          <div className="rounded-control border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
            Please complete all mandatory onboarding steps (Profile, Skills, Fee &amp; Availability)
            first so Admin can review your application.
          </div>
        )}
        {/* Stepper Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center text-xs font-semibold pt-2 pb-4 border-b border-brand-border">
          {[
            { num: 1, label: '1. Profile' },
            { num: 2, label: '2. Skills' },
            { num: 3, label: '3. Fee & Batches' },
            { num: 4, label: '4. Admin Review' },
          ].map((item) => (
            <div
              key={item.num}
              className={`rounded-control py-1.5 px-2 border ${
                step === item.num
                  ? 'bg-brand-primary text-white border-brand-primary'
                  : step > item.num
                    ? 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]'
                    : 'bg-brand-light/40 text-brand-muted border-brand-border'
              }`}
            >
              {item.label}
            </div>
          ))}
        </div>

        {step < 4 && interviewReadiness && (
          <details className="rounded-control border border-brand-border p-3 text-xs">
            <summary className="cursor-pointer font-semibold">What you need before Admin can schedule your interview</summary>
            <div className="mt-3"><InterviewReadinessChecklist readiness={interviewReadiness} /></div>
          </details>
        )}

        {/* STEP 1: Mandatory Profile */}
        {step === 1 && (
          <div className="space-y-3.5">
            {profileQuery.data && <TrainerOnboardingContactCard details={profileQuery.data} />}
            <div className="flex items-center gap-2 text-xs font-semibold text-brand-primary">
              <UserCircle className="h-4 w-4" />
              <span>Mandatory Candidate Details (Used for Admin Interview)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Professional Headline"
                required
                placeholder="e.g., Senior Java & Cloud Architect"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
              />
              <Input
                label="Primary Expertise"
                required
                placeholder="e.g., Java, Spring Boot, AWS"
                value={primaryExpertise}
                onChange={(e) => setPrimaryExpertise(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                id="onboarding-total-experience"
                label="Total Experience (Years)"
                helperText="Enter 0 if you have no experience."
                type="number"
                min={0}
                max={60}
                step={0.1}
                placeholder="0–60 years"
                required
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
              />
              <Input
                label="City / Location"
                required
                placeholder="e.g., Bengaluru"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
            </div>
            <Textarea
              label="Professional Bio / Interview Summary"
              required
              rows={3}
              placeholder="Briefly describe your teaching background, key projects, and corporate/student training experience (min 10 characters)..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />

            <div className="rounded-control border border-dashed border-brand-border bg-brand-light/25 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs">
                <FileText className="h-4 w-4 text-brand-primary shrink-0" />
                <div>
                  <p className="font-semibold text-brand-text">
                    Upload Resume / CV <span className="font-normal text-brand-muted">(Optional)</span>
                  </p>
                  <p className="text-[11px] text-brand-muted">
                    {resumeFileName
                      ? `Uploaded: ${resumeFileName}`
                      : 'PDF, JPG, or PNG (max 10 MB)'}
                  </p>
                </div>
              </div>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-control border border-brand-border bg-white text-xs font-medium text-brand-primary hover:bg-brand-light cursor-pointer shrink-0">
                <Upload className="h-3.5 w-3.5" />
                <span>{uploadingResume ? 'Uploading...' : resumeFileName ? 'Replace Resume' : 'Upload Resume'}</span>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  className="hidden"
                  disabled={uploadingResume}
                  onChange={(e) => {
                    void handleResumeUpload(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          </div>
        )}

        {/* STEP 2: Mandatory Skills */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-brand-primary">
                <Award className="h-4 w-4" />
                <span>Add at least 1 Skill you can teach *</span>
              </div>
              <Badge variant={effectiveSkillCount > 0 ? 'success' : 'warning'}>
                {effectiveSkillCount} skill(s) added
              </Badge>
            </div>

            <div className="rounded-control border border-brand-border bg-brand-light/30 p-3.5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Select
                  label="Select Skill *"
                  placeholder="Choose a skill..."
                  value={selectedSkillId}
                  onChange={(e) => setSelectedSkillId(e.target.value)}
                  options={(catalogSkillsQuery.data ?? []).map((s) => ({
                    label: s.category ? `${s.name} (${s.category.name})` : s.name,
                    value: s.id,
                  }))}
                />
                <Select
                  label="Proficiency *"
                  value={proficiencyLevel}
                  onChange={(e) => setProficiencyLevel(e.target.value)}
                  options={[
                    { label: 'Select proficiency...', value: '' },
                    { label: 'Expert', value: 'EXPERT' },
                    { label: 'Advanced', value: 'ADVANCED' },
                    { label: 'Intermediate', value: 'INTERMEDIATE' },
                    { label: 'Beginner', value: 'BEGINNER' },
                  ]}
                />
                <Input
                  label="Years Teaching *"
                  type="number"
                  min={0}
                  placeholder="e.g., 2"
                  value={skillYears}
                  onChange={(e) => setSkillYears(e.target.value)}
                />
              </div>
              <Button
                size="sm"
                icon={<Plus className="h-4 w-4" />}
                loading={addSkillMutation.isPending}
                disabled={!selectedSkillId || !proficiencyLevel || skillYears === ''}
                onClick={() => addSkillMutation.mutate()}
              >
                Add Skill
              </Button>
            </div>

            {mySkills.length > 0 && (
              <div className="space-y-2 max-h-44 overflow-y-auto">
                {mySkills.map((sk) => (
                  <div
                    key={sk.id}
                    className="flex items-center justify-between gap-2 rounded-control border border-brand-border bg-white px-3 py-2 text-sm"
                  >
                    <div>
                      <span className="font-semibold text-brand-text">{sk.skillName}</span>
                      <span className="text-xs text-brand-muted ml-2">
                        {sk.proficiencyLevel} • {(sk as { yearsExperience?: number; yearsOfExperience?: number }).yearsExperience ?? sk.yearsOfExperience ?? 0} yrs
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeSkillMutation.mutate(sk.id)}
                      className="p-1 text-[#B91C1C] hover:bg-red-50 rounded"
                      title="Remove skill"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* STEP 3: Fee, Modes, Batches & Availability */}
        {step === 3 && (
          <div className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Select
                label="Currency"
                required
                value={expectedCurrency}
                onChange={(e) => setExpectedCurrency(e.target.value)}
                options={[
                  { label: 'INR (₹)', value: 'INR' },
                  { label: 'USD ($)', value: 'USD' },
                  { label: 'EUR (€)', value: 'EUR' },
                  { label: 'GBP (£)', value: 'GBP' },
                ]}
              />
              <div className="sm:col-span-2">
                <Input
                  label="Expected Training Fee"
                  type="number"
                  min={0}
                  required
                  value={expectedFee}
                  onChange={(e) => setExpectedFee(e.target.value)}
                  placeholder="e.g., 8000"
                />
              </div>
            </div>

            <div className="rounded-control border border-brand-border p-3 space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-brand-primary">
                Delivery Availability (Online / Offline) *
              </p>
              <div className="flex flex-wrap gap-4">
                {MODE_OPTIONS.map((m) => (
                  <Checkbox
                    key={m.value}
                    id={`onb-mode-${m.value}`}
                    label={m.label}
                    checked={preferredModes.includes(m.value)}
                    onChange={(e) =>
                      setPreferredModes((prev) => toggleItem(prev, m.value, e.target.checked))
                    }
                  />
                ))}
              </div>
            </div>

            <div className="rounded-control border border-brand-border p-3 space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-brand-primary">
                Batch Formats You Want to Teach *
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                {BATCH_OPTIONS.map((b) => (
                  <Checkbox
                    key={b.value}
                    id={`onb-batch-${b.value}`}
                    label={b.label}
                    checked={preferredBatches.includes(b.value)}
                    onChange={(e) =>
                      setPreferredBatches((prev) => toggleItem(prev, b.value, e.target.checked))
                    }
                    className="min-h-[32px]"
                  />
                ))}
              </div>
            </div>

            <div className="rounded-control border border-brand-border p-3 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-brand-primary flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />
                Availability Duration (Month / Year) *
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Available From"
                  type="month"
                  required
                  min={new Date().toISOString().slice(0, 7)}
                  value={availableFromMonth}
                  onChange={(e) => setAvailableFromMonth(e.target.value)}
                />
                <Input
                  label="Available Until"
                  type="month"
                  required
                  min={availableFromMonth || new Date().toISOString().slice(0, 7)}
                  value={availableToMonth}
                  onChange={(e) => setAvailableToMonth(e.target.value)}
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: Success — Admin Will Review */}
        {step === 4 && (
          <div className="rounded-card border border-green-200 bg-green-50 p-6 text-center space-y-3">
            <span className="h-12 w-12 rounded-full bg-green-100 text-green-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="h-6 w-6" />
            </span>
            <h3 className="text-lg font-bold text-green-900">
              Onboarding Submitted — Admin Will Review Your Profile
            </h3>
            <p className="text-sm text-green-800 max-w-md mx-auto">
              Thank you! Our Admin team will review your profile, skills, expected fee, and
              availability for your trainer interview. Once approved, Demo Videos, Offerings, and
              Bookings will unlock automatically.
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-1 text-xs">
              <Badge variant="success">
                <Briefcase className="h-3 w-3 mr-1 inline" /> Profile Saved
              </Badge>
              <Badge variant="success">
                <Award className="h-3 w-3 mr-1 inline" /> {effectiveSkillCount} Skill(s) Added
              </Badge>
              <Badge variant="success">
                <Calendar className="h-3 w-3 mr-1 inline" /> {availableFromMonth} →{' '}
                {availableToMonth}
              </Badge>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
