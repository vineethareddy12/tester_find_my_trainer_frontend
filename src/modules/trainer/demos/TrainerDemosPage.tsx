import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, Clock3, Loader2, Plus, RefreshCw, Trash2, Video } from 'lucide-react';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  FileUpload,
  Input,
  LoadingSkeleton,
  Modal,
  PageHeader,
  Select,
  StatusBadge,
  Textarea,
  VideoPlayer,
} from '../../../shared/components';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { apiClient, getApiErrorMessage } from '../../../shared/services/apiClient';
import { managedMedia } from '../../../shared/services/managedMedia';
import { ApiSuccessResponse } from '../../../shared/types/api.types';

interface TrainerSkillOption {
  id: string;
  skillName: string;
}

interface DemoVideoRow {
  id: string;
  trainerSkillId: string;
  skillName: string;
  title: string;
  description: string | null;
  videoUrl: string | null;
  mediaManaged?: boolean;
  processingStatus?: string;
  pendingReviewStatus?: string | null;
  pendingVersionId?: string | null;
  activeVersionId?: string | null;
  durationSeconds: number | null;
  reviewStatus: string;
  reviewNotes: string | null;
}

const isProcessing = (status?: string) => ['UPLOADING', 'QUEUED', 'PROCESSING'].includes(status ?? '');

function DemoMediaStatus({ demo, retrying, onRetry }: { demo: DemoVideoRow; retrying: boolean; onRetry: () => void }) {
  const queryClient = useQueryClient();
  const version = demo.pendingVersionId ?? demo.activeVersionId;
  const watched = Boolean(demo.mediaManaged && (isProcessing(demo.processingStatus) || demo.processingStatus === 'FAILED'));
  const processingQuery = useQuery({
    queryKey: ['trainer', 'demo-processing', demo.id, version],
    queryFn: () => managedMedia.demoProcessing(demo.id),
    enabled: watched,
    refetchInterval: (query) => {
      const last = query.state.data;
      if (last && ['READY', 'FAILED', 'DRAFT'].includes(last.status)) return false;
      return isProcessing(last?.status ?? demo.processingStatus) ? 2500 : false;
    },
    retry: 1,
  });
  const process = watched ? processingQuery.data : undefined;
  const status = process?.stage === 'QUEUED' ? 'QUEUED' : process?.status ?? demo.processingStatus;
  const review = process?.pendingReviewStatus ?? demo.pendingReviewStatus;
  const pendingIsReady = status === 'READY' && Boolean(demo.pendingVersionId);
  const playerVersion = pendingIsReady ? demo.pendingVersionId : demo.activeVersionId;
  const prepareLocalPreview = process?.prepareLocalPreview === true;
  const hasPreview = Boolean(playerVersion || demo.videoUrl);
  const hasCurrentVideo = Boolean(demo.activeVersionId || demo.videoUrl);

  useEffect(() => {
    if (isProcessing(demo.processingStatus) && (status === 'READY' || status === 'FAILED')) {
      void queryClient.invalidateQueries({ queryKey: ['trainer', 'demos'] });
      void queryClient.invalidateQueries({ queryKey: ['trainer', 'dashboard'] });
    }
  }, [demo.id, demo.processingStatus, queryClient, status]);

  let title = demo.reviewStatus === 'APPROVED' ? 'Approved' : 'Preview ready';
  let message = demo.reviewStatus === 'APPROVED' ? 'This demo has been approved.' : 'You can open the video preview below.';
  if (status === 'QUEUED') {
    title = 'Upload complete · Waiting to process';
    message = process?.isTakingLong
      ? 'This is taking longer than usual. Your file is saved, so don’t upload it again. You can leave this page and check back.'
      : 'Your video is in the queue. The preview will appear when it’s ready.';
  } else if (status === 'PROCESSING') {
    title = 'Preparing your video preview';
    message = process?.isTakingLong
      ? 'This is taking longer than usual. You can leave this page and check back later.'
      : 'We’re converting your video for playback. You can leave this page while it runs.';
  } else if (status === 'UPLOADING') {
    title = 'Uploading video';
    message = 'Keep this page open until the upload finishes.';
  } else if (status === 'FAILED') {
    title = 'Couldn’t prepare your video';
    message = process?.error ?? 'The upload completed, but the preview could not be created.';
  } else if (status === 'DRAFT') {
    title = 'Draft · Video not uploaded';
    message = 'Choose Replace / Edit to attach a video.';
  } else if (status === 'READY' && (review === 'PENDING' || (!demo.pendingVersionId && demo.reviewStatus === 'PENDING'))) {
    title = 'Preview ready · Awaiting admin review';
    message = 'You can watch the preview now. Applicants won’t see this version until it’s approved.';
  } else if (status === 'READY' && (review === 'REJECTED' || (!demo.activeVersionId && demo.reviewStatus === 'REJECTED'))) {
    title = 'Preview ready · Changes requested';
    message = 'Check admin feedback and replace the video when it’s ready.';
  }

  if (prepareLocalPreview) {
    message = 'This earlier upload can be previewed locally without a video worker. Choose Prepare local preview to check the saved MP4.';
  }
  const isBusy = isProcessing(status) && !prepareLocalPreview;
  const Icon = status === 'FAILED' ? AlertCircle
    : status === 'PROCESSING' ? Loader2
    : status === 'READY' ? CheckCircle2 : Clock3;
  const tone = status === 'FAILED' ? 'border-red-200 bg-red-50'
    : status === 'READY' ? 'border-emerald-200 bg-emerald-50' : 'border-brand-border bg-brand-background';
  return (
    <>
      <div className={`space-y-2 rounded-control border p-3 ${tone}`}>
        <div role="status" aria-live="polite" aria-atomic="true" className="flex items-start gap-2">
          <Icon aria-hidden="true" className={`mt-0.5 h-4 w-4 shrink-0 ${status === 'PROCESSING' ? 'motion-safe:animate-spin' : ''}`} />
          <div>
            <p className="text-sm font-semibold text-brand-text">{title}</p>
            <p className="mt-1 text-xs text-brand-muted">{message}</p>
            {isBusy && demo.pendingVersionId && hasCurrentVideo && (
              <p className="mt-1 text-xs text-brand-muted">Your previous video is still available.</p>
            )}
            {processingQuery.isError && watched && (
              <p className="mt-1 text-xs text-brand-muted">Couldn’t refresh the status. The last known state is shown.</p>
            )}
            {status === 'FAILED' && process?.canRetry === false && (
              <p className="mt-1 text-xs text-brand-muted">No retries left. Choose Replace / Edit to upload another file.</p>
            )}
          </div>
        </div>
        {(prepareLocalPreview || (status === 'FAILED' && process?.canRetry !== false)) && (
          <Button size="sm" variant="outline" loading={retrying} disabled={retrying} onClick={onRetry}>
            {prepareLocalPreview ? 'Prepare local preview' : 'Retry processing'}
          </Button>
        )}
        {processingQuery.isError && watched && (
          <Button size="sm" variant="outline" onClick={() => void processingQuery.refetch()}>Check status</Button>
        )}
      </div>
      {hasPreview && (
        <VideoPlayer
          src={demo.videoUrl} title={demo.title} demoId={demo.id}
          managed={Boolean(playerVersion)} scope="preview" versionKey={playerVersion}
        />
      )}
    </>
  );
}

export const TrainerDemosPage: React.FC = () => {
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.showToast);

  const [modalOpen, setModalOpen] = useState(false);
  const [replacingDemo, setReplacingDemo] = useState<DemoVideoRow | null>(null);
  const [trainerSkillId, setTrainerSkillId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [videoFile, setVideoFile] = useState<File>();
  const [draftId, setDraftId] = useState<string>();
  const [transferProgress, setTransferProgress] = useState(0);
  const [uploadError, setUploadError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<DemoVideoRow | null>(null);

  const skillsQuery = useQuery({
    queryKey: ['trainer', 'skills'],
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<TrainerSkillOption[]>>('/trainer/skills');
      return res.data.data;
    },
  });

  const demosQuery = useQuery({
    queryKey: ['trainer', 'demos'],
    refetchInterval: 30000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<DemoVideoRow[]>>('/trainer/demos');
      return res.data.data;
    },
  });

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['trainer', 'demos'] }),
      queryClient.invalidateQueries({ queryKey: ['trainer', 'skills'] }),
      queryClient.invalidateQueries({ queryKey: ['trainer', 'dashboard'] }),
    ]);
  };

  const handleVideoFile = (file: File) => {
    setUploadError('');
    try {
      managedMedia.validateDemo(file);
      setVideoFile(file);
      setTransferProgress(0);
    } catch (err) {
      setVideoFile(undefined);
      setUploadError(getApiErrorMessage(err, 'Choose a supported video file.'));
    }
  };

  const saveDemoMutation = useMutation({
    mutationFn: async () => {
      setUploadError('');
      let demoId = replacingDemo?.id ?? draftId;
      const metadata = { title: title.trim(), description: description.trim() || null };
      setTransferProgress(0);
      if (!demoId) {
        if (!videoFile) throw new Error('Choose a video file first.');
        const result = await apiClient.post<ApiSuccessResponse<{ id: string }>>('/trainer/demos', { trainerSkillId, ...metadata });
        demoId = result.data.data.id;
        setDraftId(demoId);
      } else {
        await apiClient.patch(`/trainer/demos/${demoId}`, metadata);
      }
      const upload = videoFile ? await managedMedia.uploadDemo(demoId, videoFile, setTransferProgress) : undefined;
      return { demoId, upload };
    },
    onSuccess: ({ demoId, upload }) => {
      void queryClient.invalidateQueries({ queryKey: ['trainer', 'demo-processing', demoId] });
      showToast(upload?.status === 'READY' ? 'Preview ready. Your demo is awaiting admin review.'
        : upload ? 'Video uploaded. It’s waiting to be processed.' : 'Demo details saved', 'success');
      setModalOpen(false);
      setDraftId(undefined);
      refresh();
    },
    onError: (err) => { setUploadError(getApiErrorMessage(err)); void refresh(); },
  });

  const retryMutation = useMutation({
    mutationFn: managedMedia.retryDemo,
    onSuccess: (result, id) => {
      showToast(result.status === 'READY' ? 'Preview ready. Your demo is awaiting admin review.' : 'Video processing queued', 'success');
      queryClient.setQueryData(['trainer', 'demo-processing', id, result.versionId], result);
      void refresh();
    },
    onError: (err, id) => {
      showToast(getApiErrorMessage(err), 'error');
      void queryClient.invalidateQueries({ queryKey: ['trainer', 'demo-processing', id] });
      void refresh();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/trainer/demos/${id}`),
    onSuccess: () => {
      showToast('Demo video deleted', 'success');
      setDeleteTarget(null);
      refresh();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Skill Demo Videos"
        description="Upload a dedicated demonstration video for each skill so Admin can verify teaching quality."
        breadcrumbs={[{ label: 'Trainer', to: '/trainer/dashboard' }, { label: 'Demo Videos' }]}
        actions={
          <Button
            icon={<Plus className="h-4 w-4" />}
            disabled={(skillsQuery.data?.length ?? 0) === 0}
            onClick={() => {
              setReplacingDemo(null);
              setTrainerSkillId(skillsQuery.data?.[0]?.id || '');
              setTitle('');
              setDescription('');
              setVideoFile(undefined);
              setDraftId(undefined);
              setTransferProgress(0);
              setUploadError('');
              setModalOpen(true);
            }}
          >
            Upload Demo Video
          </Button>
        }
      />

      {demosQuery.isLoading ? (
        <LoadingSkeleton rows={3} variant="card" />
      ) : demosQuery.error ? (
        <ErrorState
          message={getApiErrorMessage(demosQuery.error)}
          onRetry={() => demosQuery.refetch()}
        />
      ) : (demosQuery.data ?? []).length === 0 ? (
        <EmptyState
          icon={<Video className="h-6 w-6" />}
          title="No demo videos uploaded"
          description={
            (skillsQuery.data?.length ?? 0) === 0
              ? 'First add a skill under My Skills, then upload a demo video for it.'
              : 'Upload your first skill demonstration video for Admin review.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {(demosQuery.data ?? []).map((demo) => (
            <div
              key={demo.id}
              className="rounded-card border border-brand-border bg-white p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-brand-primary uppercase">
                    {demo.skillName}
                  </p>
                  <h3 className="text-base font-semibold text-brand-text truncate">{demo.title}</h3>
                </div>
                <StatusBadge status={demo.reviewStatus} />
              </div>

              <DemoMediaStatus
                demo={demo}
                retrying={retryMutation.isPending && retryMutation.variables === demo.id}
                onRetry={() => retryMutation.mutate(demo.id)}
              />

              {demo.description && <p className="text-xs text-brand-muted">{demo.description}</p>}

              {demo.reviewNotes && (
                <p className="text-xs text-[#B91C1C] bg-[#FEE2E2]/60 border border-[#FECACA] rounded-control p-2.5">
                  Admin Feedback: {demo.reviewNotes}
                </p>
              )}

              <div className="pt-2 border-t border-brand-border flex flex-col sm:flex-row gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1"
                  icon={<RefreshCw className="h-3.5 w-3.5" />}
                  onClick={() => {
                    setReplacingDemo(demo);
                    setTrainerSkillId(demo.trainerSkillId);
                    setTitle(demo.title);
                    setDescription(demo.description || '');
                    setVideoFile(undefined);
                    setDraftId(undefined);
                    setTransferProgress(0);
                    setUploadError('');
                    setModalOpen(true);
                  }}
                >
                  Replace / Edit
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<Trash2 className="h-3.5 w-3.5 text-[#B91C1C]" />}
                  onClick={() => setDeleteTarget(demo)}
                >
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => { if (!saveDemoMutation.isPending) setModalOpen(false); }}
        title={replacingDemo ? `Update Demo: ${replacingDemo.skillName}` : 'Upload Skill Demo Video'}
        footer={
          <>
            <Button variant="outline" disabled={saveDemoMutation.isPending} onClick={() => setModalOpen(false)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button
              onClick={() => saveDemoMutation.mutate()}
              loading={saveDemoMutation.isPending}
              disabled={!title.trim() || (!replacingDemo && (!trainerSkillId || !videoFile)) || saveDemoMutation.isPending}
              className="w-full sm:w-auto"
            >
              Submit Demo
            </Button>
          </>
        }
      >
        <div className="space-y-4 pt-1">
          {!replacingDemo && (
            <Select
              label="Mapped Skill"
              required
              value={trainerSkillId}
              onChange={(e) => setTrainerSkillId(e.target.value)}
              options={(skillsQuery.data ?? []).map((s) => ({
                label: s.skillName,
                value: s.id,
              }))}
            />
          )}
          <Input
            id="trainer-demo-video-title"
            label="Demo Video Title"
            required
            placeholder="e.g. Spring Boot REST Microservices Architecture Walkthrough"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Textarea
            label="Video Description"
            placeholder="Outline what learners will see in this demo..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <FileUpload
            label="Upload Video File"
            accept="video/mp4,video/webm,video/quicktime"
            fileName={videoFile?.name}
            helperText="Max 100 MB. Local testing: H.264 MP4. S3: MP4, WebM, or MOV, converted to HLS before review."
            onFileSelect={handleVideoFile}
            disabled={saveDemoMutation.isPending}
          />
          {saveDemoMutation.isPending && videoFile &&
            <p aria-live="polite" className="text-xs text-brand-primary">{transferProgress < 100 ? `Uploading: ${transferProgress}%` : 'File sent. Waiting for server confirmation…'}</p>}
          {uploadError && (
            <p role="alert" className="rounded-control border border-red-200 bg-red-50 p-3 text-sm text-red-800">{uploadError}</p>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        loading={deleteMutation.isPending}
        variant="danger"
        title="Delete Demo Video"
        message={`Delete "${deleteTarget?.title}"?`}
      />
    </div>
  );
};
