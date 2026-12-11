import axios from 'axios';
import { apiClient } from './apiClient';
import { ApiSuccessResponse } from '../types/api.types';

export interface UploadedFileResult {
  url: string;
  storageKey: string;
  provider: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

interface UploadSignatureResponse {
  mode: 'cloudinary_direct' | 'proxy';
  cloudName?: string;
  apiKey?: string;
  timestamp?: number;
  signature?: string;
  folder?: string;
  resourceType?: 'image' | 'raw' | 'video';
  maxBytes?: number;
}

async function uploadDirectToCloudinary(
  sig: UploadSignatureResponse,
  file: File,
): Promise<UploadedFileResult> {
  if (!sig.cloudName || !sig.apiKey || !sig.signature || !sig.timestamp || !sig.folder || !sig.resourceType) {
    throw new Error('Incomplete Cloudinary direct upload signature');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', sig.apiKey);
  formData.append('timestamp', String(sig.timestamp));
  formData.append('signature', sig.signature);
  formData.append('folder', sig.folder);

  const endpoint = `https://api.cloudinary.com/v1_1/${sig.cloudName}/${sig.resourceType}/upload`;
  const res = await axios.post<{
    secure_url: string;
    public_id: string;
  }>(endpoint, formData);

  return {
    url: res.data.secure_url,
    storageKey: res.data.public_id,
    provider: 'cloudinary',
    fileName: file.name,
    mimeType: file.type,
    sizeBytes: file.size,
  };
}

async function uploadViaBackendProxy(endpoint: string, file: File): Promise<UploadedFileResult> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await apiClient.post<ApiSuccessResponse<UploadedFileResult>>(endpoint, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.data;
}

async function uploadWithDirectPreferred(
  type: 'image' | 'document' | 'video',
  proxyEndpoint: string,
  file: File,
): Promise<UploadedFileResult> {
  try {
    const sigRes = await apiClient.get<ApiSuccessResponse<UploadSignatureResponse>>(
      '/uploads/signature',
      { params: { type } },
    );
    const sig = sigRes.data.data;
    if (sig.maxBytes && file.size > sig.maxBytes) {
      throw new Error(
        `File exceeds maximum allowed size of ${Math.round(sig.maxBytes / (1024 * 1024))} MB`,
      );
    }
    if (sig.mode === 'cloudinary_direct') {
      return await uploadDirectToCloudinary(sig, file);
    }
  } catch (err) {
    // Re-throw explicit file size validation errors immediately; otherwise fall back to proxy
    if (err instanceof Error && err.message.includes('maximum allowed size')) {
      throw err;
    }
  }
  return uploadViaBackendProxy(proxyEndpoint, file);
}

export const uploadService = {
  uploadImage: (file: File) => uploadWithDirectPreferred('image', '/uploads/image', file),
  uploadDocument: (file: File) => uploadWithDirectPreferred('document', '/uploads/document', file),
  uploadVideo: (file: File) => uploadWithDirectPreferred('video', '/uploads/video', file),
};
