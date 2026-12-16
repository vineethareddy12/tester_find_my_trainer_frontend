import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit2, FileText, Plus, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  EmptyState,
  Input,
  LoadingSkeleton,
  Modal,
  PageHeader,
  Select,
  Tabs,
  Textarea,
} from '../../../shared/components';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { apiClient, getApiErrorMessage } from '../../../shared/services/apiClient';
const formatCurrency = (amount: number, currency = 'INR') =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount);
import { CurriculumModule, Workshop, WorkshopInquiry, workshopsApi } from '../../workshops/services/workshopsApi';

export const AdminWorkshopsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.showToast);
  const [activeTab, setActiveTab] = useState<'workshops' | 'inquiries'>('workshops');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Workshop | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [fullDescription, setFullDescription] = useState('');
  const [mode, setMode] = useState('ONLINE');
  const [duration, setDuration] = useState('');
  const [fee, setFee] = useState('');
  const [upcomingDate, setUpcomingDate] = useState('');
  const [locationOrPlatform, setLocationOrPlatform] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [curriculum, setCurriculum] = useState<CurriculumModule[]>([]);
  const [curriculumFileId, setCurriculumFileId] = useState<string | null>(null);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [extractingDoc, setExtractingDoc] = useState(false);

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [publishFilter, setPublishFilter] = useState<'ALL' | 'PUBLISHED' | 'DRAFT'>('ALL');
  const [selectedInquiry, setSelectedInquiry] = useState<WorkshopInquiry | null>(null);
  const [inquiryStatus, setInquiryStatus] = useState('CONTACTED');
  const [inquiryNotes, setInquiryNotes] = useState('');

  const workshopsQuery = useQuery({
    queryKey: ['admin-workshops'],
    queryFn: workshopsApi.listAdmin,
  });

  const inquiriesQuery = useQuery({
    queryKey: ['admin-workshop-inquiries', statusFilter],
    queryFn: () => workshopsApi.listInquiries({ status: statusFilter }),
    enabled: activeTab === 'inquiries',
  });

  const openForm = (w?: Workshop) => {
    if (w) {
      setEditing(w);
      setTitle(w.title);
      setCategory(w.category);
      setShortDescription(w.shortDescription);
      setFullDescription(w.fullDescription || '');
      setMode(w.mode);
      setDuration(w.duration);
      setFee(w.fee !== null ? String(w.fee) : '');
      setUpcomingDate(w.upcomingDate ? w.upcomingDate.slice(0, 10) : '');
      setLocationOrPlatform(w.locationOrPlatform || '');
      setIsPublished(w.isPublished);
      setCurriculum(Array.isArray(w.curriculumJson) ? w.curriculumJson : []);
      setCurriculumFileId(w.curriculumFileId);
    } else {
      setEditing(null);
      setTitle('');
      setCategory('');
      setShortDescription('');
      setFullDescription('');
      setMode('ONLINE');
      setDuration('');
      setFee('');
      setUpcomingDate('');
      setLocationOrPlatform('');
      setIsPublished(true);
      setCurriculum([{ moduleTitle: '', duration: '', topics: [''] }]);
      setCurriculumFileId(null);
    }
    setModalOpen(true);
  };

  const handleExtractFromDocument = async (file: File) => {
    setExtractingDoc(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiClient.post<{
        success: boolean;
        data: {
          title?: string;
          category?: string;
          duration?: string;
          fee?: number | null;
          upcomingDate?: string;
          locationOrPlatform?: string;
          shortDescription?: string;
          fullDescription?: string;
          curriculum?: CurriculumModule[];
        };
      }>('/admin/workshops/extract-document', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const d = res.data.data;
      if (d.title) setTitle(d.title);
      if (d.category) setCategory(d.category);
      if (d.duration) setDuration(d.duration);
      if (d.fee !== null && d.fee !== undefined) setFee(String(d.fee));
      if (d.upcomingDate) setUpcomingDate(d.upcomingDate);
      if (d.locationOrPlatform) setLocationOrPlatform(d.locationOrPlatform);
      if (d.shortDescription) setShortDescription(d.shortDescription);
      if (d.fullDescription) setFullDescription(d.fullDescription);
      if (d.curriculum && d.curriculum.length > 0) setCurriculum(d.curriculum);
      showToast('Extracted workshop details & modules from document.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not extract details from document.'), 'error');
    } finally {
      setExtractingDoc(false);
    }
  };

  const handlePdfUpload = async (file: File) => {
    setUploadingPdf(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiClient.post<{ success: boolean; data: { id: string } }>('/media/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setCurriculumFileId(res.data.data.id);
      showToast('Curriculum PDF uploaded.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'PDF upload failed.'), 'error');
    } finally {
      setUploadingPdf(false);
    }
  };

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload: Partial<Workshop> = {
        title,
        category,
        shortDescription,
        fullDescription: fullDescription || null,
        mode,
        duration,
        fee: fee ? Number(fee) : null,
        upcomingDate: upcomingDate || null,
        locationOrPlatform: locationOrPlatform || null,
        isPublished,
        curriculumJson: curriculum.filter((m) => m.moduleTitle.trim()),
        curriculumFileId,
      };
      return editing ? workshopsApi.update(editing.id, payload) : workshopsApi.create(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-workshops'] });
      setModalOpen(false);
      showToast(editing ? 'Workshop updated.' : 'Workshop created.', 'success');
    },
    onError: (err) => showToast(getApiErrorMessage(err, 'Could not save workshop.'), 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => workshopsApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-workshops'] });
      showToast('Workshop deleted.', 'success');
    },
  });

  const togglePublishMutation = useMutation({
    mutationFn: ({ id, isPublished }: { id: string; isPublished: boolean }) =>
      workshopsApi.update(id, { isPublished }),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ['admin-workshops'] });
      showToast(vars.isPublished ? 'Workshop published.' : 'Workshop moved to Draft.', 'success');
    },
  });

  const updateInquiryMutation = useMutation({
    mutationFn: () =>
      workshopsApi.updateInquiry(selectedInquiry!.id, { status: inquiryStatus, adminNotes: inquiryNotes }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-workshop-inquiries'] });
      setSelectedInquiry(null);
      showToast('Inquiry updated.', 'success');
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workshops & Inquiries"
        description="Create and publish workshops with course curricula, optional PDF syllabi, and manage incoming workshop inquiries."
        breadcrumbs={[{ label: 'Admin', to: '/admin/dashboard' }, { label: 'Workshops' }]}
        actions={
          <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => openForm()}>
            Add Workshop
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-4">
        <div className="shrink-0">
          <Tabs
            value={activeTab}
            onChange={(t) => setActiveTab(t as 'workshops' | 'inquiries')}
            items={[
              { label: 'Manage Workshops', value: 'workshops', count: workshopsQuery.data?.length },
              { label: 'Workshop Inquiries', value: 'inquiries', count: inquiriesQuery.data?.length },
            ]}
          />
        </div>
        {activeTab === 'workshops' ? (
          <div className="w-44 shrink-0">
            <Select
              aria-label="Filter workshop status"
              value={publishFilter}
              onChange={(e) => setPublishFilter(e.target.value as 'ALL' | 'PUBLISHED' | 'DRAFT')}
              options={[
                { label: 'All Workshops', value: 'ALL' },
                { label: 'Published', value: 'PUBLISHED' },
                { label: 'Drafts', value: 'DRAFT' },
              ]}
            />
          </div>
        ) : (
          <div className="w-44 shrink-0">
            <Select
              aria-label="Filter inquiry status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { label: 'All Statuses', value: 'ALL' },
                { label: 'New', value: 'NEW' },
                { label: 'Contacted', value: 'CONTACTED' },
                { label: 'Completed', value: 'COMPLETED' },
                { label: 'Rejected', value: 'REJECTED' },
              ]}
            />
          </div>
        )}
      </div>

      {activeTab === 'workshops' && (
        <div className="space-y-4">
          {workshopsQuery.isLoading ? (
            <LoadingSkeleton rows={4} />
          ) : (workshopsQuery.data ?? []).filter((w) =>
            publishFilter === 'ALL' ? true : publishFilter === 'PUBLISHED' ? w.isPublished : !w.isPublished
          ).length === 0 ? (
            <EmptyState title="No workshops found" description="Try changing the filter or click Add Workshop." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(workshopsQuery.data ?? [])
                .filter((w) =>
                  publishFilter === 'ALL' ? true : publishFilter === 'PUBLISHED' ? w.isPublished : !w.isPublished
                )
                .map((w) => (
                  <div key={w.id} className="rounded-card border border-brand-border bg-white p-5 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={w.isPublished ? 'success' : 'neutral'}>
                          {w.isPublished ? 'Published' : 'Draft'}
                        </Badge>
                        <Badge variant="brand">{w.category}</Badge>
                        <Badge variant="neutral">{w.mode}</Badge>
                      </div>
                      <h3 className="text-base font-bold text-brand-text">{w.title}</h3>
                      <p className="text-xs text-brand-muted line-clamp-3">{w.shortDescription}</p>
                    </div>
                    <div className="space-y-3 pt-3 border-t border-brand-border">
                      <div className="flex flex-wrap items-center justify-between text-xs text-brand-muted">
                        <span>{w.duration} • {w.fee !== null ? formatCurrency(w.fee, w.currency) : 'Custom Fee'}</span>
                        <span>{w._count?.inquiries ?? 0} inquiry(s)</span>
                      </div>
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <Button
                          size="sm"
                          variant={w.isPublished ? 'outline' : 'primary'}
                          loading={togglePublishMutation.isPending}
                          onClick={() => togglePublishMutation.mutate({ id: w.id, isPublished: !w.isPublished })}
                        >
                          {w.isPublished ? 'Unpublish' : 'Publish'}
                        </Button>
                        <Button size="sm" variant="outline" icon={<Edit2 className="h-3.5 w-3.5" />} onClick={() => openForm(w)}>
                          Edit
                        </Button>
                        <Button size="sm" variant="danger" icon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => deleteMutation.mutate(w.id)} />
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'inquiries' && (
        <div className="space-y-4">
          {inquiriesQuery.isLoading ? (
            <LoadingSkeleton rows={4} />
          ) : (inquiriesQuery.data ?? []).length === 0 ? (
            <EmptyState title="No workshop inquiries" description="Inquiries submitted from the public Workshops page will appear here." />
          ) : (
            <div className="space-y-3">
              {(inquiriesQuery.data ?? []).map((inq) => (
                <div key={inq.id} className="rounded-card border border-brand-border bg-white p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-brand-text">{inq.name}</span>
                      <Badge variant="brand">{inq.workshop.title}</Badge>
                      <Badge variant={inq.status === 'NEW' ? 'warning' : 'success'}>{inq.status}</Badge>
                    </div>
                    <p className="text-xs text-brand-muted">
                      {inq.email} • {inq.phone} • {inq.participantsCount} participant(s)
                      {inq.organization ? ` • ${inq.organization}` : ''}
                    </p>
                    {inq.message && <p className="text-xs text-brand-text">{inq.message}</p>}
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSelectedInquiry(inq);
                      setInquiryStatus(inq.status);
                      setInquiryNotes(inq.adminNotes || '');
                    }}
                  >
                    Manage
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Workshop Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Workshop' : 'Add Workshop'}
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button loading={saveMutation.isPending} onClick={() => saveMutation.mutate()}>
              {editing ? 'Save Changes' : 'Create Workshop'}
            </Button>
          </>
        }
      >
        <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-1">
          <div className="rounded-control border border-dashed border-brand-primary/50 bg-brand-light/40 p-3 space-y-1.5">
            <label className="text-xs font-semibold text-brand-primary flex items-center gap-1.5">
              <FileText className="h-4 w-4" /> Auto-Fill from PDF or Document (Optional)
            </label>
            <p className="text-[11px] text-brand-muted">
              Upload a `.pdf` or `.txt` syllabus to automatically extract title, duration, fee, description, and curriculum modules. You can still edit everything manually below.
            </p>
            <input
              type="file"
              accept=".pdf,.txt,.md,application/pdf,text/plain"
              disabled={extractingDoc}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleExtractFromDocument(file);
              }}
              className="text-xs pt-1"
            />
            {extractingDoc && <p className="text-xs text-brand-primary font-medium">Extracting content...</p>}
          </div>
          <Input label="Workshop Title *" required value={title} onChange={(e) => setTitle(e.target.value)} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Category *" placeholder="e.g., Cloud & DevOps" required value={category} onChange={(e) => setCategory(e.target.value)} />
            <div>
              <label className="block text-xs font-medium text-brand-text mb-1.5">Modes *</label>
              <div className="flex flex-wrap gap-3 pt-1">
                {(['ONLINE', 'OFFLINE', 'HYBRID'] as const).map((m) => {
                  const selected = mode.split(',').map((s) => s.trim()).filter(Boolean);
                  const checked = selected.includes(m);
                  return (
                    <label key={m} className="inline-flex items-center gap-1.5 text-xs text-brand-text cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          const next = checked ? selected.filter((x) => x !== m) : [...selected, m];
                          setMode(next.length > 0 ? next.join(', ') : m);
                        }}
                      />
                      {m}
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input label="Duration *" placeholder="e.g., 2 Days (12 hrs)" required value={duration} onChange={(e) => setDuration(e.target.value)} />
            <Input label="Fee (INR)" type="number" min={0} value={fee} onChange={(e) => setFee(e.target.value)} />
            <Input
              label="Upcoming Date"
              type="date"
              min={new Date().toISOString().split('T')[0]}
              value={upcomingDate}
              onChange={(e) => setUpcomingDate(e.target.value)}
            />
          </div>
          <Input label="Location or Platform" placeholder="e.g., Zoom / Hyderabad" value={locationOrPlatform} onChange={(e) => setLocationOrPlatform(e.target.value)} />
          <Textarea label="Short Description *" rows={2} required value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} />
          <Textarea label="Full Description" rows={3} value={fullDescription} onChange={(e) => setFullDescription(e.target.value)} />

          {/* Optional Curriculum PDF */}
          <div className="rounded-control border border-brand-border p-3 space-y-2">
            <label className="text-xs font-semibold text-brand-text flex items-center gap-1.5">
              <FileText className="h-4 w-4 text-brand-primary" /> Curriculum PDF (Optional)
            </label>
            <input
              type="file"
              accept="application/pdf"
              disabled={uploadingPdf}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handlePdfUpload(file);
              }}
              className="text-xs"
            />
            {curriculumFileId && (
              <p className="text-xs text-green-700">PDF attached (ID: {curriculumFileId.slice(0, 8)}...)</p>
            )}
          </div>

          {/* Curriculum Modules */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-brand-text">Curriculum Modules</span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setCurriculum([...curriculum, { moduleTitle: '', duration: '', topics: [''] }])}
              >
                + Add Module
              </Button>
            </div>
            {curriculum.map((mod, idx) => (
              <div key={idx} className="rounded-control border border-brand-border p-3 space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <Input
                    label={`Module ${idx + 1} Title`}
                    value={mod.moduleTitle}
                    onChange={(e) => {
                      const next = [...curriculum];
                      next[idx].moduleTitle = e.target.value;
                      setCurriculum(next);
                    }}
                  />
                  <Input
                    label="Duration"
                    placeholder="e.g., 3 hrs"
                    value={mod.duration || ''}
                    onChange={(e) => {
                      const next = [...curriculum];
                      next[idx].duration = e.target.value;
                      setCurriculum(next);
                    }}
                  />
                </div>
                <Textarea
                  label="Topics (one per line)"
                  rows={2}
                  value={(mod.topics || []).join('\n')}
                  onChange={(e) => {
                    const next = [...curriculum];
                    next[idx].topics = e.target.value.split('\n').filter(Boolean);
                    setCurriculum(next);
                  }}
                />
              </div>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-brand-text pt-1">
            <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} />
            Publish immediately on public Workshops page
          </label>
        </div>
      </Modal>

      {/* Manage Inquiry Modal */}
      <Modal
        open={Boolean(selectedInquiry)}
        onClose={() => setSelectedInquiry(null)}
        title="Manage Workshop Inquiry"
        footer={
          <>
            <Button variant="outline" onClick={() => setSelectedInquiry(null)}>Cancel</Button>
            <Button loading={updateInquiryMutation.isPending} onClick={() => updateInquiryMutation.mutate()}>Save</Button>
          </>
        }
      >
        <div className="space-y-3">
          <Select
            label="Status"
            value={inquiryStatus}
            onChange={(e) => setInquiryStatus(e.target.value)}
            options={[
              { label: 'New', value: 'NEW' },
              { label: 'Contacted', value: 'CONTACTED' },
              { label: 'Completed', value: 'COMPLETED' },
              { label: 'Rejected', value: 'REJECTED' },
            ]}
          />
          <Textarea label="Admin Notes" rows={3} value={inquiryNotes} onChange={(e) => setInquiryNotes(e.target.value)} />
        </div>
      </Modal>
    </div>
  );
};
