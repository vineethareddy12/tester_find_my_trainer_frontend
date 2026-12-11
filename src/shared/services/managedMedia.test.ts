// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import axios from 'axios';
import { apiClient } from './apiClient';
import { fileMetadata, isLocalUpload, managedMedia, uploadForm } from './managedMedia';

const fixture = new File(['test pdf'], 'resume.pdf', { type: 'application/pdf' });
const apiBase = apiClient.defaults.baseURL!;
const reply = <T,>(data: T) => ({ data: { data, success: true, message: '' } });

afterEach(() => vi.restoreAllMocks());

describe('managed media upload contract', () => {
  it('posts to the same authenticated API for local storage, then confirms', async () => {
    const url = new URL(apiBase).origin + '/api/v1/trainer/document-uploads/upload-authorize?uploadId=local-id';
    const post = vi.spyOn(apiClient, 'post').mockResolvedValueOnce(reply({
      uploadId: 'local-id', provider: 'local', upload: { url, method: 'POST' },
    })).mockResolvedValueOnce(reply({ status: 'READY' }));
    const transfer = vi.spyOn(apiClient, 'request').mockResolvedValue({});
    const external = vi.spyOn(axios, 'request');

    await expect(managedMedia.uploadDocument(fixture, 'RESUME')).resolves.toEqual({
      uploadId: 'local-id', fileName: 'resume.pdf',
    });

    expect(post.mock.calls[0]).toEqual(['/trainer/document-uploads/upload-authorize', {
      fileName: 'resume.pdf', mimeType: 'application/pdf', sizeBytes: fixture.size, purpose: 'RESUME',
    }]);
    expect(transfer.mock.calls[0][0]).toMatchObject({ method: 'POST', url });
    const form = transfer.mock.calls[0][0].data as FormData;
    expect(form.get('uploadId')).toBe('local-id');
    expect(form.get('file')).toBe(fixture);
    expect(post.mock.calls[1][0]).toBe('/trainer/document-uploads/local-id/upload-complete');
    expect(external).not.toHaveBeenCalled();
  });

  it('uploads direct to object storage without app authorization and keeps the policy fields', async () => {
    const url = 'https://private-bucket.s3.example.net/';
    const post = vi.spyOn(apiClient, 'post').mockResolvedValueOnce(reply({
      uploadId: 's3-id', provider: 's3', upload: { url, method: 'POST', fields: { key: 'staging/demo', Policy: 'signed' } },
    })).mockResolvedValueOnce(reply({ status: 'READY' }));
    const internal = vi.spyOn(apiClient, 'request');
    const transfer = vi.spyOn(axios, 'request').mockResolvedValue({});

    await managedMedia.uploadDocument(fixture, 'CERTIFICATE');

    expect(transfer.mock.calls[0][0]).toMatchObject({ method: 'POST', url, withCredentials: false });
    const form = transfer.mock.calls[0][0].data as FormData;
    expect([...form.keys()]).toEqual(['key', 'Policy', 'file']);
    expect(transfer.mock.calls[0][0].headers).not.toHaveProperty('Authorization');
    expect(internal).not.toHaveBeenCalled();
    expect(post.mock.calls[1][0]).toBe('/trainer/document-uploads/s3-id/upload-complete');
  });

  it('does not confirm a failed transfer', async () => {
    const post = vi.spyOn(apiClient, 'post').mockResolvedValueOnce(reply({
      uploadId: 's3-id', provider: 's3', upload: { url: 'https://private-bucket.s3.example.net/', method: 'POST' },
    }));
    vi.spyOn(axios, 'request').mockRejectedValue(new Error('transfer failed'));
    await expect(managedMedia.uploadDocument(fixture, 'RESUME')).rejects.toThrow('transfer failed');
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('uses normal browser origins, never suffix matching, to identify the authenticated API', () => {
    expect(isLocalUpload('https://api.example.test/api/v1/upload', 'https://api.example.test/api/v1', 'https://ui.example.test')).toBe(true);
    expect(isLocalUpload('https://api.example.test.evil.test/upload', 'https://api.example.test/api/v1', 'https://ui.example.test')).toBe(false);
  });

  it('can infer an empty browser MIME value without bypassing the allow list', () => {
    const file = new File(['test pdf'], 'resume.PDF');
    expect(fileMetadata(file, ['application/pdf'], 10)).toMatchObject({ mimeType: 'application/pdf' });
    expect(() => fileMetadata(file, ['image/jpeg'], 10)).toThrow('not supported');
    expect(() => fileMetadata(new File([], 'resume.pdf'), ['application/pdf'], 10)).toThrow('non-empty');
    const data = uploadForm({ uploadId: 'id', upload: { url: 'https://example.test' } }, file, true, 'application/pdf');
    expect((data.get('file') as File).type).toBe('application/pdf');
  });
});

describe('photo and demo upload sequence', () => {
  it('activates a replacement photo only with the URL returned from completion', async () => {
    const file = new File(['test photo'], 'avatar.png', { type: 'image/png' });
    const post = vi.spyOn(apiClient, 'post').mockResolvedValueOnce(reply({
      uploadId: 'photo-id',
      upload: { url: '/api/v1/trainer/profile/photo/upload-authorize?uploadId=photo-id' },
    })).mockResolvedValueOnce(reply({ status: 'READY', photoUrl: 'https://media.example.test/image.png' }));
    vi.spyOn(apiClient, 'request').mockResolvedValue({});
    await expect(managedMedia.uploadPhoto(file)).resolves.toBe('https://media.example.test/image.png');
    expect(post.mock.calls.map((call) => call[0])).toEqual([
      '/trainer/profile/photo/upload-authorize',
      '/trainer/profile/photo/uploads/photo-id/upload-complete',
    ]);
  });

  it('authorizes a video for its draft and confirms the matching upload ID', async () => {
    const fixtureVideo = new File(['test video'], 'lesson.mp4', { type: 'video/mp4' });
    const post = vi.spyOn(apiClient, 'post').mockResolvedValueOnce(reply({
      uploadId: 'vid-file-id',
      upload: { url: '/api/v1/trainer/demos/upload-authorize?uploadId=vid-file-id', method: 'POST' },
    })).mockResolvedValueOnce(reply({ status: 'PROCESSING' }));
    vi.spyOn(apiClient, 'request').mockResolvedValue({});
    await managedMedia.uploadDemo('demo-id', fixtureVideo);
    expect(post.mock.calls[0]).toEqual(['/trainer/demos/upload-authorize', {
      fileName: 'lesson.mp4', mimeType: 'video/mp4', sizeBytes: fixtureVideo.size, demoId: 'demo-id',
    }]);
    expect(post.mock.calls[1]).toEqual(['/trainer/demos/demo-id/upload-complete', { uploadId: 'vid-file-id' }]);
  });
});
