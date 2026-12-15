import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Save } from 'lucide-react';
import {
  Badge,
  Button,
  ErrorState,
  Input,
  LoadingSkeleton,
  PageHeader,
  Textarea,
} from '../../../shared/components';
import { getApiErrorMessage } from '../../../shared/services/apiClient';
import { applicantApi, ApplicantType, TrainingMode } from '../services/applicantApi';

export const ApplicantProfilePage: React.FC = () => {
  const queryClient = useQueryClient();

  const { data: profile, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['applicant', 'my-profile'],
    queryFn: () => applicantApi.getMyProfile(),
  });

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [applicantType, setApplicantType] = useState<ApplicantType>('INDIVIDUAL');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [country, setCountry] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [educationOrRole, setEducationOrRole] = useState('');
  const [preferredMode, setPreferredMode] = useState<TrainingMode | ''>('');
  const [bio, setBio] = useState('');
  const [learningGoals, setLearningGoals] = useState('');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.fullName ?? '');
    setPhone(profile.phone ?? '');
    setApplicantType(profile.applicantType ?? 'INDIVIDUAL');
    setCity(profile.city ?? '');
    setState(profile.state ?? '');
    setCountry(profile.country ?? '');
    setOrganizationName(profile.organizationName ?? '');
    setEducationOrRole(profile.educationOrRole ?? '');
    setPreferredMode(profile.preferredMode ?? '');
    setBio(profile.bio ?? '');
    setLearningGoals(profile.learningGoals ?? '');
  }, [profile]);

  const mutation = useMutation({
    mutationFn: () =>
      applicantApi.updateMyProfile({
        fullName: fullName.trim(),
        phone: phone.trim() || null,
        applicantType,
        city: city.trim() || null,
        state: state.trim() || null,
        country: country.trim() || null,
        organizationName: organizationName.trim() || null,
        educationOrRole: educationOrRole.trim() || null,
        preferredMode: preferredMode || null,
        bio: bio.trim() || null,
        learningGoals: learningGoals.trim() || null,
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(['applicant', 'my-profile'], updated);
      queryClient.invalidateQueries({ queryKey: ['applicant', 'dashboard'] });
      setFormError(null);
      setSavedNotice('Applicant profile updated successfully.');
      setTimeout(() => setSavedNotice(null), 4000);
    },
    onError: (err) => {
      setSavedNotice(null);
      setFormError(getApiErrorMessage(err, 'Could not update profile.'));
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedNotice(null);
    setFormError(null);
    mutation.mutate();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Applicant Profile"
        description="Manage your individual or corporate learner details, location, preferred training mode, and learning goals."
        breadcrumbs={[{ label: 'Applicant', to: '/applicant/dashboard' }, { label: 'My Profile' }]}
        actions={
          profile ? (
            <Badge variant={profile.profileCompletionPct >= 80 ? 'success' : 'brand'}>
              {profile.profileCompletionPct}% Profile Complete
            </Badge>
          ) : undefined
        }
      />

      {isLoading ? (
        <LoadingSkeleton variant="card" rows={3} />
      ) : isError ? (
        <ErrorState message={getApiErrorMessage(error)} onRetry={() => refetch()} />
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-card border border-brand-border bg-white p-6 space-y-6"
        >
          {savedNotice && (
            <div className="rounded-[8px] border border-green-200 bg-green-50 px-4 py-3 text-xs text-green-800 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{savedNotice}</span>
            </div>
          )}
          {formError && (
            <div className="rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Full Name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
            <Input
              label="Email Address"
              value={profile?.email ?? ''}
              disabled
              helperText="Managed in Account Settings"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Phone Number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 9876543210"
            />
            <div>
              <label className="block text-sm font-medium text-brand-text mb-1.5">Applicant Type</label>
              <select
                value={applicantType}
                onChange={(e) => setApplicantType(e.target.value as ApplicantType)}
                className="w-full h-11 px-3 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text"
              >
                <option value="INDIVIDUAL">Individual Learner</option>
                <option value="CORPORATE">Corporate / Organization</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-text mb-1.5">Preferred Training Mode</label>
              <select
                value={preferredMode}
                onChange={(e) => setPreferredMode(e.target.value as TrainingMode | '')}
                className="w-full h-11 px-3 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text"
              >
                <option value="">Any Mode</option>
                <option value="ONLINE">Online (Live Virtual)</option>
                <option value="OFFLINE">Offline (In-Person)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={applicantType === 'CORPORATE' ? 'Organization / Company Name' : 'College / Company (Optional)'}
              value={organizationName}
              onChange={(e) => setOrganizationName(e.target.value)}
              placeholder="e.g., Acme Software Pvt Ltd"
            />
            <Input
              label="Current Role or Education"
              value={educationOrRole}
              onChange={(e) => setEducationOrRole(e.target.value)}
              placeholder="e.g., Final Year B.Tech / Engineering Manager"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input label="City" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Hyderabad" />
            <Input label="State" value={state} onChange={(e) => setState(e.target.value)} placeholder="Telangana" />
            <Input label="Country" value={country} onChange={(e) => setCountry(e.target.value)} placeholder="India" />
          </div>

          <Textarea
            label="Background / About"
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Brief background of your current experience level or team context..."
          />

          <Textarea
            label="Learning Goals & Preferred Skills"
            rows={3}
            value={learningGoals}
            onChange={(e) => setLearningGoals(e.target.value)}
            placeholder="Which skills, project goals, or certification tracks are you planning to pursue?"
          />

          <div className="flex justify-end pt-2 border-t border-brand-border">
            <Button type="submit" loading={mutation.isPending} icon={<Save className="h-4 w-4" />}>
              Save Profile Changes
            </Button>
          </div>
        </form>
      )}
    </div>
  );
};
