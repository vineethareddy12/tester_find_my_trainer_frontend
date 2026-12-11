import axios from 'axios';
import { apiClient, getApiErrorMessage } from './apiClient';
import { ApiSuccessResponse } from '../types/api.types';

export type DocumentPurpose = 'RESUME' | 'IDENTITY_PROOF' | 'QUALIFICATION' | 'CERTIFICATE';
export type UploadDestination = {
  url: string;
  method?: string;
  fields?: Record<string, string>;
  provider?: string;
};
export type UploadAuthorization = { uploadId: string; expiresAt?: string; upload: UploadDestination; provider?: string };
type PhotoResult = { status: string; photoUrl?: string; url?: string; profile?: { photoUrl?: string }; error?: string };
export type DemoProcessing = {
  status: 'DRAFT' | 'UPLOADING' | 'QUEUED' | 'PROCESSING' | 'READY' | 'FAILED';
  stage?: string;
  progress?: number | null;
  error?: string | null;
  pendingReviewStatus?: string | null;
  versionId?: string | null;
  isTakingLong?: boolean;
  attempts?: number;
  canRetry?: boolean;
  prepareLocalPreview?: boolean;
};
type FileAccess = { url: string };
type TransferProgress = (percent: number) => void;

const imageTypes = ['image/jpeg', 'image/png', 'image/webp'];
const documentTypes = ['application/pdf', 'image/jpeg', 'image/png'];
const videoTypes = ['video/mp4', 'video/webm', 'video/quicktime'];
const mimeByExtension: Record<string, string> = {
  jpeg: 'image/jpeg', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
  pdf: 'application/pdf', mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime',
};

export function fileMetadata(file: File, allowed: string[], maxMiB: number) {
  const mimeType = file.type || mimeByExtension[file.name.split('.').pop()?.toLowerCase() || ''];
  if (!allowed.includes(mimeType)) throw new Error('This file type is not supported.');
  if (!file.size || file.size > maxMiB * 1024 * 1024) {
    throw new Error(`Choose a non-empty file no larger than ${maxMiB} MB.`);
  }
  return { fileName: file.name, mimeType, sizeBytes: file.size };
}

const origin = () => window.location.origin;
export function isLocalUpload(url: string, baseURL: string, appOrigin = origin()): boolean {
  const apiOrigin = new URL(baseURL, appOrigin).origin;
  const destination = new URL(url, apiOrigin);
  return destination.origin === apiOrigin;
}

export function uploadForm(
  authorization: UploadAuthorization,
  file: File,
  isLocal: boolean,
  mimeType?: string,
): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(authorization.upload.fields ?? {})) data.append(key, value);
  if (isLocal && !data.has('uploadId')) data.append('uploadId', authorization.uploadId);
  // For POST policies, S3 requires the file part to come last. Use the reported MIME for local
  // multipart when the browser did not populate File.type (common on Windows).
  const payload = !file.type && mimeType ? new File([file], file.name, { type: mimeType }) : file;
  data.append('file', payload);
  return data;
}

async function transfer(auth: UploadAuthorization, file: File, mimeType: string, progress?: TransferProgress) {
  const upload = auth.upload;
  if (!upload?.url || !auth.uploadId) throw new Error('The upload authorization response is incomplete.');
  const apiOrigin = new URL(apiClient.defaults.baseURL || origin(), origin()).origin;
  const url = new URL(upload.url, apiOrigin);
  if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('Invalid upload URL');
  const mode = auth.provider ?? upload.provider;
  const local = mode !== 's3' && isLocalUpload(upload.url, apiClient.defaults.baseURL || origin());
  const method = (upload.method || 'POST').toUpperCase();
  if (method !== 'POST' && method !== 'PUT') throw new Error('Unexpected upload method.');
  const data = method === 'PUT' ? file : uploadForm(auth, file, local, mimeType);
  const config = {
    method,
    url: url.toString(),
    data,
    headers: { 'Content-Type': method === 'PUT' ? mimeType : 'multipart/form-data' },
    onUploadProgress: ({ loaded, total }: { loaded: number; total?: number }) => {
      if (total) progress?.(Math.min(100, Math.round(loaded / total * 100)));
    },
  };
  // Do not forward application cookies or tokens to object storage.
  if (local) await apiClient.request(config);
  else await axios.request({ ...config, withCredentials: false });
}

async function authorizeAndTransfer(
  endpoint: string, file: File, allowed: string[], maxMiB: number,
  extra: Record<string, string> = {}, progress?: TransferProgress,
) {
  const metadata = fileMetadata(file, allowed, maxMiB);
  const response = await apiClient.post<ApiSuccessResponse<UploadAuthorization>>(endpoint, { ...metadata, ...extra });
  await transfer(response.data.data, file, metadata.mimeType, progress);
  return response.data.data.uploadId;
}

const pause = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));
const photoRoot = '/trainer/profile/photo';
const documentRoot = '/trainer/document-uploads';
const demoRoot = '/trainer/demos';

export const managedMedia = {
  async uploadPhoto(file: File, progress?: TransferProgress) {
    const id = await authorizeAndTransfer(`${photoRoot}/upload-authorize`, file, imageTypes, 5, {}, progress);
    const path = `${photoRoot}/uploads/${encodeURIComponent(id)}`;
    const complete = async () => (await apiClient.post<ApiSuccessResponse<PhotoResult>>(`${path}/upload-complete`)).data.data;
    let result = await complete();
    for (let attempt = 0; attempt < 20; attempt++) {
      const photoUrl = result.photoUrl ?? result.profile?.photoUrl ?? result.url;
      if (result.status === 'FAILED') throw new Error(result.error || 'Photo validation failed.');
      if (photoUrl && (!result.status || result.status === 'READY')) return photoUrl;
      if (result.status === 'READY') {
        const active = await complete();
        const saved = active.photoUrl ?? active.profile?.photoUrl ?? active.url;
        if (saved && active.status === 'READY') return saved;
        throw new Error('No photo URL was returned.');
      }
      await pause(750);
      result = (await apiClient.get<ApiSuccessResponse<PhotoResult>>(path)).data.data;
    }
    throw new Error('Your photo is still being checked. Refresh the profile in a moment.');
  },
  async uploadDocument(file: File, purpose: DocumentPurpose, progress?: TransferProgress) {
    const id = await authorizeAndTransfer(`${documentRoot}/upload-authorize`, file, documentTypes, 10, { purpose }, progress);
    const result = await apiClient.post<ApiSuccessResponse<{ status: string; error?: string }>>(`${documentRoot}/${encodeURIComponent(id)}/upload-complete`);
    if (result.data.data.status !== 'READY') throw new Error(result.data.data.error || 'This document has not passed validation.');
    return { uploadId: id, fileName: file.name };
  },
  async accessDocument(fileId: string, mode: 'preview' | 'download') {
    const response = await apiClient.post<ApiSuccessResponse<FileAccess>>(`/document-files/${encodeURIComponent(fileId)}/${mode}`);
    return requireAccessUrl(response.data.data.url);
  },
  validateDemo(file: File) {
    return fileMetadata(file, videoTypes, 100);
  },
  async uploadDemo(demoId: string, file: File, progress?: TransferProgress) {
    const metadata = fileMetadata(file, videoTypes, 100);
    let intent: UploadAuthorization;
    try {
      const response = await apiClient.post<ApiSuccessResponse<UploadAuthorization>>(`${demoRoot}/upload-authorize`, { ...metadata, demoId });
      intent = response.data.data;
    } catch (error) {
      throw new Error(`Couldn’t start the upload. ${getApiErrorMessage(error, 'Please try again.')}`);
    }
    try {
      await transfer(intent, file, metadata.mimeType, progress);
    } catch (error) {
      throw new Error(`Couldn’t transfer the video file. ${getApiErrorMessage(error, 'Check your connection and try again.')}`);
    }
    try {
      const response = await apiClient.post<ApiSuccessResponse<DemoProcessing>>(`${demoRoot}/${encodeURIComponent(demoId)}/upload-complete`, { uploadId: intent.uploadId });
      return response.data.data;
    } catch (error) {
      throw new Error(`The file was sent, but the server couldn’t confirm the upload. ${getApiErrorMessage(error, 'Please try again.')}`);
    }
  },
  async demoProcessing(demoId: string) {
    const response = await apiClient.get<ApiSuccessResponse<DemoProcessing>>(`${demoRoot}/${encodeURIComponent(demoId)}/processing`);
    return response.data.data;
  },
  async retryDemo(demoId: string) {
    const response = await apiClient.post<ApiSuccessResponse<DemoProcessing>>(`${demoRoot}/${encodeURIComponent(demoId)}/process`);
    return response.data.data;
  },
  async accessDemo(demoId: string, scope: 'preview' | 'public', versionId?: string) {
    const id = encodeURIComponent(demoId);
    const endpoint = scope === 'public' ? `/public/demos/${id}/playback-token` : `/demos/${id}/preview-token`;
    const response = await apiClient.post<ApiSuccessResponse<{
      url: string; format?: 'hls' | 'mp4' | 'legacy'; thumbnailUrl?: string | null;
    }>>(endpoint, scope === 'preview' && versionId ? { versionId } : undefined);
    const data = response.data.data;
    return {
      url: requireAccessUrl(data.url),
      format: data.format,
      thumbnailUrl: data.thumbnailUrl ? requireAccessUrl(data.thumbnailUrl) : undefined,
    };
  },
};

function requireAccessUrl(value: string): string {
  const apiOrigin = new URL(apiClient.defaults.baseURL || origin(), origin()).origin;
  const url = new URL(value, apiOrigin);
  if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('The file link is invalid.');
  return url.toString();
}
