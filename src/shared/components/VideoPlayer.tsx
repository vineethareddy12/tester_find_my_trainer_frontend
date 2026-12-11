import React, { useEffect, useRef, useState } from 'react';
import { managedMedia } from '../services/managedMedia';
import { getApiErrorMessage } from '../services/apiClient';

export interface VideoPlayerProps {
  src?: string | null;
  title?: string;
  poster?: string;
  className?: string;
  demoId?: string;
  managed?: boolean;
  scope?: 'preview' | 'public';
  versionKey?: string | null;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
  src, title, poster, className = '', demoId, managed = false, scope = 'public', versionKey,
}) => {
  const [playback, setPlayback] = useState<Awaited<ReturnType<typeof managedMedia.accessDemo>>>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const playerRef = useRef<HTMLVideoElement>(null);
  const request = useRef(0);

  useEffect(() => {
    ++request.current;
    setPlayback(undefined);
    setLoading(false);
    setError('');
    return () => { ++request.current; };
  }, [demoId, scope, versionKey]);

  const activeUrl = managed ? playback?.url : src ?? undefined;
  const hlsFormat = playback?.format === 'hls';

  useEffect(() => {
    if (!activeUrl || !hlsFormat || !playerRef.current) return;
    const video = playerRef.current;
    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = activeUrl;
      return () => {
        video.removeAttribute('src');
        video.load();
      };
    }

    let cancelled = false;
    let destroy: (() => void) | undefined;
    import('hls.js').then(({ default: Hls }) => {
      if (cancelled) return;
      if (!Hls.isSupported()) {
        setError('This browser does not support HLS playback.');
        return;
      }
      const hls = new Hls();
      destroy = () => hls.destroy();
      hls.attachMedia(video);
      hls.loadSource(activeUrl);
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal && !cancelled) setError('Playback could not start. Load a fresh video link and try again.');
      });
    }).catch(() => {
      if (!cancelled) setError('Could not load the video player.');
    });
    return () => { cancelled = true; destroy?.(); };
  }, [activeUrl, hlsFormat]);

  async function loadPlayback() {
    if (!demoId) return;
    const current = ++request.current;
    setError('');
    setPlayback(undefined);
    setLoading(true);
    try {
      const next = await managedMedia.accessDemo(demoId, scope, versionKey || undefined);
      if (current === request.current) setPlayback(next);
    } catch (err) {
      if (current === request.current) setError(getApiErrorMessage(err, 'Video is unavailable.'));
    } finally {
      if (current === request.current) setLoading(false);
    }
  }

  if (!managed && !activeUrl) return null;

  return (
    <div className={`w-full max-w-full overflow-hidden rounded-card border border-brand-border bg-black ${className}`}>
      {managed && (!activeUrl || error) ? (
        <div className="w-full aspect-video flex flex-col items-center justify-center gap-2 p-4 text-center text-white">
          {error && <p role="alert" className="text-xs">{error}</p>}
          <button
            type="button"
            disabled={loading || !demoId}
            onClick={() => void loadPlayback()}
            className="rounded-control bg-white text-brand-text font-semibold px-4 py-2 text-sm disabled:opacity-60"
          >
            {loading ? 'Loading video…' : error ? 'Try video again' : scope === 'preview' ? 'Load preview' : 'Load video'}
          </button>
        </div>
      ) : (
        <video
          ref={playerRef}
          src={hlsFormat ? undefined : activeUrl}
          poster={poster ?? playback?.thumbnailUrl}
          title={title}
          controls
          preload="metadata"
          onError={managed ? () => setError('Video playback failed. Try loading a fresh link.') : undefined}
          className="w-full aspect-video object-contain"
        />
      )}
    </div>
  );
};
