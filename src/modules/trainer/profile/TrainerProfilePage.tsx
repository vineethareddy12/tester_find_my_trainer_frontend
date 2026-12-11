import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FileText, Plus, Trash2 } from 'lucide-react';
import {
  Button,
  Checkbox,
  DatePicker,
  ErrorState,
  FileUpload,
  ImageUpload,
  Input,
  LoadingSkeleton,
  Modal,
  PageHeader,
  Select,
  StatusBadge,
  Tabs,
  Textarea,
} from '../../../shared/components';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { apiClient, getApiErrorMessage } from '../../../shared/services/apiClient';
import { managedMedia, DocumentPurpose } from '../../../shared/services/managedMedia';
import { ManagedDocumentActions } from '../../../shared/components/ManagedDocumentActions';
import { useAuthStore } from '../../../shared/stores/authStore';
import { ApiSuccessResponse } from '../../../shared/types/api.types';
import { formatDate } from '../../../shared/utils/formatters';

interface TrainerProfileData {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  headline: string | null;
  bio: string | null;
  primaryExpertise: string | null;
  totalExperienceYears: number;
  experienceProvided?: boolean;
  photoUrl: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  languages: string[];
  accountStatus: string;
  profileApprovalStatus: string;
  profileCompletionPct: number;
  documents: Array<{
    id: string;
    documentType: string;
    fileName: string;
    fileUrl: string | null;
    fileId?: string | null;
    reviewStatus: string;
  }>;
}

interface ExperienceRow {
  id: string;
  organization: string;
  roleTitle: string;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
  description: string | null;
}

interface CertificationRow {
  id: string;
  title: string;
  issuingBody: string;
  issueDate: string | null;
  credentialId: string | null;
  certificateFileUrl: string | null;
  fileId?: string | null;
}

export const TrainerProfilePage: React.FC = () => {
  const [tab, setTab] = useState('personal');
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.showToast);
  const updateUser = useAuthStore((s) => s.updateUser);

  const profileQuery = useQuery({
    queryKey: ['trainer', 'profile'],
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<TrainerProfileData>>('/trainer/profile');
      return res.data.data;
    },
  });

  const experienceQuery = useQuery({
    queryKey: ['trainer', 'experience'],
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<ExperienceRow[]>>('/trainer/experience');
      return res.data.data;
    },
  });

  const certsQuery = useQuery({
    queryKey: ['trainer', 'certifications'],
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<CertificationRow[]>>('/trainer/certifications');
      return res.data.data;
    },
  });

  const [formState, setFormState] = useState<{
    fullName: string;
    phone: string;
    headline: string;
    bio: string;
    primaryExpertise: string;
    totalExperienceYears: string;
    photoUrl: string;
    city: string;
    state: string;
    country: string;
    languagesText: string;
  } | null>(null);

  React.useEffect(() => {
    if (profileQuery.data && !formState) {
      const p = profileQuery.data;
      setFormState({
        fullName: p.fullName || '',
        phone: p.phone || '',
        headline: p.headline || '',
        bio: p.bio || '',
        primaryExpertise: p.primaryExpertise || '',
        totalExperienceYears: p.experienceProvided ? String(p.totalExperienceYears) : '',
        photoUrl: p.photoUrl || '',
        city: p.city || '',
        state: p.state || '',
        country: p.country || '',
        languagesText: p.languages.join(', '),
      });
    }
  }, [profileQuery.data, formState]);

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [docType, setDocType] = useState<Exclude<DocumentPurpose, 'CERTIFICATE'>>('RESUME');

  // Experience Modal
  const [expModalOpen, setExpModalOpen] = useState(false);
  const [expOrg, setExpOrg] = useState('');
  const [expRole, setExpRole] = useState('');
  const [expStart, setExpStart] = useState('');
  const [expEnd, setExpEnd] = useState('');
  const [expCurrent, setExpCurrent] = useState(false);
  const [expDesc, setExpDesc] = useState('');

  // Certification Modal
  const [certModalOpen, setCertModalOpen] = useState(false);
  const [certTitle, setCertTitle] = useState('');
  const [certBody, setCertBody] = useState('');
  const [certDate, setCertDate] = useState('');
  const [certCredId, setCertCredId] = useState('');
  const [certFile, setCertFile] = useState<{ uploadId: string; fileName: string }>();
  const [uploadingCert, setUploadingCert] = useState(false);

  const refreshProfile = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['trainer', 'profile'] }),
      queryClient.invalidateQueries({ queryKey: ['trainer', 'dashboard'] }),
    ]);
  };

  const updateProfileMutation = useMutation({
    mutationFn: () => {
      if (!formState) return Promise.reject(new Error('Form not loaded'));
      const languages = formState.languagesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      return apiClient.patch('/trainer/profile', {
        fullName: formState.fullName,
        phone: formState.phone || null,
        headline: formState.headline || null,
        bio: formState.bio || null,
        primaryExpertise: formState.primaryExpertise || null,
        ...(formState.totalExperienceYears.trim() ? { totalExperienceYears: Number(formState.totalExperienceYears) } : {}),
        city: formState.city || null,
        state: formState.state || null,
        country: formState.country || null,
        languages,
      });
    },
    onSuccess: async () => {
      if (formState) {
        updateUser({
          fullName: formState.fullName,
          phone: formState.phone || null,
        });
      }
      showToast('Profile saved successfully', 'success');
      await refreshProfile();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const handlePhotoUpload = async (file: File) => {
    try {
      setUploadingPhoto(true);
      const photoUrl = await managedMedia.uploadPhoto(file);
      setFormState((prev) => (prev ? { ...prev, photoUrl } : prev));
      showToast('Profile photo uploaded', 'success');
      await refreshProfile();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Photo upload failed'), 'error');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleDocUpload = async (file: File) => {
    try {
      setUploadingDoc(true);
      const uploaded = await managedMedia.uploadDocument(file, docType);
      await apiClient.post('/trainer/profile/documents', { documentType: docType, uploadId: uploaded.uploadId });
      showToast('Document uploaded', 'success');
      await refreshProfile();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Document upload failed'), 'error');
    } finally {
      setUploadingDoc(false);
    }
  };

  const deleteDocMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/trainer/profile/documents/${id}`),
    onSuccess: () => {
      showToast('Document removed', 'success');
      refreshProfile();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const addExpMutation = useMutation({
    mutationFn: () =>
      apiClient.post('/trainer/experience', {
        organization: expOrg,
        roleTitle: expRole,
        startDate: expStart,
        endDate: expCurrent ? null : expEnd || null,
        isCurrent: expCurrent,
        description: expDesc || null,
      }),
    onSuccess: () => {
      showToast('Experience added', 'success');
      setExpModalOpen(false);
      setExpOrg('');
      setExpRole('');
      setExpStart('');
      setExpEnd('');
      setExpCurrent(false);
      setExpDesc('');
      queryClient.invalidateQueries({ queryKey: ['trainer', 'experience'] });
      refreshProfile();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const deleteExpMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/trainer/experience/${id}`),
    onSuccess: () => {
      showToast('Experience removed', 'success');
      queryClient.invalidateQueries({ queryKey: ['trainer', 'experience'] });
      refreshProfile();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const addCertMutation = useMutation({
    mutationFn: () =>
      apiClient.post('/trainer/certifications', {
        title: certTitle,
        issuingBody: certBody,
        issueDate: certDate || null,
        credentialId: certCredId || null,
        uploadId: certFile?.uploadId,
      }),
    onSuccess: () => {
      showToast('Certification added', 'success');
      setCertModalOpen(false);
      setCertTitle('');
      setCertBody('');
      setCertDate('');
      setCertCredId('');
      setCertFile(undefined);
      queryClient.invalidateQueries({ queryKey: ['trainer', 'certifications'] });
      refreshProfile();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const deleteCertMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/trainer/certifications/${id}`),
    onSuccess: () => {
      showToast('Certification removed', 'success');
      queryClient.invalidateQueries({ queryKey: ['trainer', 'certifications'] });
      refreshProfile();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  if (profileQuery.isLoading || !formState) return <LoadingSkeleton rows={5} />;
  if (profileQuery.error) {
    return (
      <ErrorState
        message={getApiErrorMessage(profileQuery.error)}
        onRetry={() => profileQuery.refetch()}
      />
    );
  }

  const profile = profileQuery.data!;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Professional Profile"
        description="Build your verified trainer profile for Admin review and public listing."
        breadcrumbs={[{ label: 'Trainer', to: '/trainer/dashboard' }, { label: 'My Profile' }]}
        actions={<StatusBadge status={profile.profileApprovalStatus} />}
      />

      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: 'personal', label: 'Personal & Bio' },
          { value: 'experience', label: 'Experience', count: experienceQuery.data?.length },
          { value: 'certifications', label: 'Certifications', count: certsQuery.data?.length },
          { value: 'documents', label: 'Resume & Documents', count: profile.documents.length },
        ]}
      />

      {tab === 'personal' && (
        <div className="rounded-card border border-brand-border bg-white p-5 space-y-5">
          <ImageUpload
            label="Profile Photo"
            name={formState.fullName}
            previewUrl={formState.photoUrl}
            onImageSelect={handlePhotoUpload}
            disabled={uploadingPhoto}
          />
          {uploadingPhoto && <p className="text-xs text-brand-primary">Uploading photo...</p>}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Full Name"
              required
              value={formState.fullName}
              onChange={(e) => setFormState({ ...formState, fullName: e.target.value })}
            />
            <Input
              label="Phone"
              value={formState.phone}
              onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <Input
                label="Professional Headline"
                placeholder="e.g. Senior Java Full Stack & Cloud Trainer"
                value={formState.headline}
                onChange={(e) => setFormState({ ...formState, headline: e.target.value })}
              />
            </div>
            <Input
              label="Total Experience (Years)"
              type="number"
              min="0"
              max="60"
              step="0.1"
              placeholder="Enter 0 if you have no experience"
              value={formState.totalExperienceYears}
              onChange={(e) =>
                setFormState({ ...formState, totalExperienceYears: e.target.value })
              }
            />
          </div>

          <Textarea
            label="Professional Bio & Teaching Approach"
            rows={4}
            autoResize
            placeholder="Describe your industry background, teaching style, and core strengths..."
            value={formState.bio}
            onChange={(e) => setFormState({ ...formState, bio: e.target.value })}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="City"
              value={formState.city}
              onChange={(e) => setFormState({ ...formState, city: e.target.value })}
            />
            <Input
              label="State"
              value={formState.state}
              onChange={(e) => setFormState({ ...formState, state: e.target.value })}
            />
            <Input
              label="Country"
              value={formState.country}
              onChange={(e) => setFormState({ ...formState, country: e.target.value })}
            />
          </div>

          <Input
            label="Teaching Languages (comma-separated)"
            placeholder="e.g. English, Hindi, Telugu"
            value={formState.languagesText}
            onChange={(e) => setFormState({ ...formState, languagesText: e.target.value })}
          />

          <Button
            onClick={() => updateProfileMutation.mutate()}
            loading={updateProfileMutation.isPending}
            className="w-full sm:w-auto"
          >
            Save Profile Details
          </Button>
        </div>
      )}

      {tab === 'experience' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button icon={<Plus className="h-4 w-4" />} onClick={() => setExpModalOpen(true)}>
              Add Experience
            </Button>
          </div>
          {(experienceQuery.data ?? []).length === 0 ? (
            <div className="rounded-card border border-brand-border bg-white p-6 text-center text-sm text-brand-muted">
              No work or training experience added yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {(experienceQuery.data ?? []).map((exp) => (
                <div
                  key={exp.id}
                  className="rounded-card border border-brand-border bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-brand-text">{exp.roleTitle}</h3>
                    <p className="text-xs font-medium text-brand-primary">{exp.organization}</p>
                    <p className="text-xs text-brand-muted mt-0.5">
                      {formatDate(exp.startDate)} – {exp.isCurrent ? 'Present' : formatDate(exp.endDate)}
                    </p>
                    {exp.description && <p className="text-xs text-brand-text mt-2">{exp.description}</p>}
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={<Trash2 className="h-4 w-4 text-[#B91C1C]" />}
                    onClick={() => deleteExpMutation.mutate(exp.id)}
                  >
                    Remove
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'certifications' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button icon={<Plus className="h-4 w-4" />} onClick={() => setCertModalOpen(true)}>
              Add Certification
            </Button>
          </div>
          {(certsQuery.data ?? []).length === 0 ? (
            <div className="rounded-card border border-brand-border bg-white p-6 text-center text-sm text-brand-muted">
              No education or certifications added yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {(certsQuery.data ?? []).map((c) => (
                <div
                  key={c.id}
                  className="rounded-card border border-brand-border bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-brand-text">{c.title}</h3>
                    <p className="text-xs text-brand-muted">
                      {c.issuingBody} {c.credentialId ? `• ID: ${c.credentialId}` : ''}
                    </p>
                    <ManagedDocumentActions fileId={c.fileId} legacyUrl={c.certificateFileUrl} label="View Certificate" />
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={<Trash2 className="h-4 w-4 text-[#B91C1C]" />}
                    onClick={() => deleteCertMutation.mutate(c.id)}
                  >
                    Remove
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'documents' && (
        <div className="rounded-card border border-brand-border bg-white p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <Select
              label="Document Type"
              value={docType}
              onChange={(e) => setDocType(e.target.value as Exclude<DocumentPurpose, 'CERTIFICATE'>)}
              options={[
                { label: 'Resume / CV', value: 'RESUME' },
                { label: 'ID Verification', value: 'IDENTITY_PROOF' },
                { label: 'Qualification Document', value: 'QUALIFICATION' },
              ]}
            />
          </div>
          <FileUpload
            label="Upload Resume or Verification Document"
            accept=".pdf,.png,.jpg,.jpeg"
            helperText="PDF, JPG or PNG (max 10 MB)"
            onFileSelect={handleDocUpload}
            disabled={uploadingDoc}
          />
          {uploadingDoc && <p className="text-xs text-brand-primary">Uploading document...</p>}

          <div className="space-y-2.5 pt-2">
            {profile.documents.map((doc) => (
              <div
                key={doc.id}
                className="rounded-control border border-brand-border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="h-4 w-4 text-brand-primary shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-brand-text truncate">{doc.fileName}</p>
                    <p className="text-xs text-brand-muted">{doc.documentType}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <ManagedDocumentActions fileId={doc.fileId} legacyUrl={doc.fileUrl} />
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => deleteDocMutation.mutate(doc.id)}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Experience Modal */}
      <Modal
        open={expModalOpen}
        onClose={() => setExpModalOpen(false)}
        title="Add Work / Training Experience"
        footer={
          <>
            <Button variant="outline" onClick={() => setExpModalOpen(false)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button
              onClick={() => addExpMutation.mutate()}
              loading={addExpMutation.isPending}
              disabled={!expOrg || !expRole || !expStart}
              className="w-full sm:w-auto"
            >
              Save Experience
            </Button>
          </>
        }
      >
        <div className="space-y-4 pt-1">
          <Input label="Organization" required value={expOrg} onChange={(e) => setExpOrg(e.target.value)} />
          <Input label="Role / Title" required value={expRole} onChange={(e) => setExpRole(e.target.value)} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <DatePicker label="Start Date" required value={expStart} onChange={(e) => setExpStart(e.target.value)} />
            {!expCurrent && (
              <DatePicker label="End Date" value={expEnd} onChange={(e) => setExpEnd(e.target.value)} />
            )}
          </div>
          <Checkbox
            label="I currently work/train here"
            checked={expCurrent}
            onChange={(e) => setExpCurrent(e.target.checked)}
          />
          <Textarea label="Description" value={expDesc} onChange={(e) => setExpDesc(e.target.value)} />
        </div>
      </Modal>

      {/* Certification Modal */}
      <Modal
        open={certModalOpen}
        onClose={() => { if (!uploadingCert) { setCertModalOpen(false); setCertFile(undefined); } }}
        title="Add Certification / Qualification"
        footer={
          <>
            <Button variant="outline" onClick={() => { setCertModalOpen(false); setCertFile(undefined); }} disabled={uploadingCert} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button
              onClick={() => addCertMutation.mutate()}
              loading={addCertMutation.isPending}
              disabled={!certTitle || !certBody || uploadingCert}
              className="w-full sm:w-auto"
            >
              Save Certification
            </Button>
          </>
        }
      >
        <div className="space-y-4 pt-1">
          <Input id="trainer-certification-title" label="Title" required value={certTitle} onChange={(e) => setCertTitle(e.target.value)} />
          <Input id="trainer-certification-issuer" label="Issuing Body" required value={certBody} onChange={(e) => setCertBody(e.target.value)} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <DatePicker label="Issue Date" value={certDate} onChange={(e) => setCertDate(e.target.value)} />
            <Input label="Credential ID" value={certCredId} onChange={(e) => setCertCredId(e.target.value)} />
          </div>
          <FileUpload
            label="Certificate File (Optional)"
            accept=".pdf,.png,.jpg,.jpeg"
            fileName={certFile?.fileName}
            disabled={uploadingCert}
            onFileSelect={async (file) => {
              try {
                setUploadingCert(true);
                setCertFile(await managedMedia.uploadDocument(file, 'CERTIFICATE'));
                showToast('Certificate file attached', 'success');
              } catch (err) {
                showToast(getApiErrorMessage(err, 'Certificate upload failed'), 'error');
              } finally {
                setUploadingCert(false);
              }
            }}
          />
        </div>
      </Modal>
    </div>
  );
};
