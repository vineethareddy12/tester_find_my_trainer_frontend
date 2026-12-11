// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { VideoPlayer } from './VideoPlayer';
import { managedMedia } from '../services/managedMedia';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('managed and existing demo playback', () => {
  it('never uses a raw legacy URL for a managed demo and requests access on click', async () => {
    const authorize = vi.spyOn(managedMedia, 'accessDemo').mockResolvedValue({
      url: 'https://media.example.test/temp-link', format: 'legacy', thumbnailUrl: undefined,
    });
    const { container } = render(<VideoPlayer managed demoId="demo-a" src="https://storage.example.test/raw" />);
    expect(container.querySelector('video')).toBeNull();
    expect(authorize).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Load video' }));
    await waitFor(() => expect(container.querySelector('video')?.getAttribute('src')).toBe('https://media.example.test/temp-link'));
    expect(authorize).toHaveBeenCalledWith('demo-a', 'public', undefined);
  });

  it('continues playing a legacy demo without requesting an authorization', () => {
    const authorize = vi.spyOn(managedMedia, 'accessDemo');
    const { container } = render(<VideoPlayer src="https://media.example.test/legacy.mp4" />);
    expect(container.querySelector('video')?.getAttribute('src')).toBe('https://media.example.test/legacy.mp4');
    expect(authorize).not.toHaveBeenCalled();
  });
});
