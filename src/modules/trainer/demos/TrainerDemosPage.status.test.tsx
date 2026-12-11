// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, expect, it, vi } from 'vitest';
import { TrainerDemosPage } from './TrainerDemosPage';
const mocks = vi.hoisted(() => ({ get: vi.fn(), status: vi.fn(), retry: vi.fn() }));
vi.mock('../../../shared/services/apiClient', () => ({ apiClient: { get: mocks.get }, getApiErrorMessage: String }));
vi.mock('../../../shared/services/managedMedia', () => ({ managedMedia: { demoProcessing: mocks.status, retryDemo: mocks.retry } }));
vi.mock('../../../shared/components/ToastNotification', () => ({ useToastStore: (pick: (x: unknown) => unknown) => pick({ showToast: () => {} }) }));
vi.mock('../../../shared/components', () => {
  const Empty = () => null;
  return {
    Button: ({ children, onClick, disabled }: React.ButtonHTMLAttributes<HTMLButtonElement>) =>
      <button onClick={onClick} disabled={disabled}>{children}</button>,
    ConfirmDialog: Empty, EmptyState: Empty, ErrorState: Empty, FileUpload: Empty,
    Input: Empty, LoadingSkeleton: Empty, Modal: Empty, PageHeader: Empty, Select: Empty,
    StatusBadge: Empty, Textarea: Empty, VideoPlayer: () => <div>Preview player</div>,
  };
});
afterEach(() => { cleanup(); vi.resetAllMocks(); });
const demo = { id: 'demo', title: 'Sample', reviewStatus: 'PENDING', skillName: 'React', mediaManaged: true, pendingVersionId: 'version', activeVersionId: null, videoUrl: '', pendingReviewStatus: 'PENDING' };
function setup(processingStatus: string) {
  mocks.get.mockImplementation(async (route: string) => ({ data: { data: route === '/trainer/demos' ? [{ ...demo, processingStatus }] : [] } }));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><TrainerDemosPage /></QueryClientProvider>);
}
it('shows long queued state without a player', async () => {
  mocks.status.mockResolvedValue({ status: 'QUEUED', stage: 'QUEUED', isTakingLong: true });
  setup('QUEUED');
  expect(await screen.findByText(/longer than usual/)).toBeTruthy();
  expect(screen.getByText(/waiting to process/i)).toBeTruthy();
  expect(screen.queryByText('Preview player')).toBeNull();
});
it('shows preview as soon as status becomes ready, before admin approval', async () => {
  mocks.status.mockResolvedValue({ status: 'READY', stage: 'READY', pendingReviewStatus: 'PENDING', versionId: 'version' });
  setup('PROCESSING');
  expect(await screen.findByText(/awaiting admin review/i)).toBeTruthy();
  expect(screen.getByText('Preview player')).toBeTruthy();
});
it('retries processing of the existing upload', async () => {
  mocks.status.mockResolvedValue({ status: 'FAILED', canRetry: true, error: 'Test processing error' });
  mocks.retry.mockResolvedValue({ status: 'QUEUED', stage: 'QUEUED', versionId: 'version' });
  setup('FAILED');
  expect(await screen.findByText('Test processing error')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: /retry processing/i }));
  expect(await screen.findByText(/waiting to process/i)).toBeTruthy();
  expect(mocks.retry.mock.calls[0][0]).toBe('demo');
});
