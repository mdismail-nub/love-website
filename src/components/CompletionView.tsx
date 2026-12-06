import { useCallback, useState } from 'react';
import type { FrameId } from '../lib/frames';
import { renderStripToPng } from '../lib/imageUtils';
import { HeartIcon } from './HeartIcon';
import { PhotoStrip } from './PhotoStrip';
import { LocalAudioPlayer } from './LocalAudioPlayer';

export interface CompletionViewProps {
  roomId: string;
  frameId: FrameId;
  ownerPhotoUrls: string[];
  partnerPhotoUrls: string[];
  isOwner: boolean;
  notice?: string | null;
  onStartOver: () => void;
  onCloseRoom?: () => Promise<void>;
}

export function CompletionView({
  roomId,
  frameId,
  ownerPhotoUrls,
  partnerPhotoUrls,
  isOwner,
  notice,
  onStartOver,
  onCloseRoom,
}: CompletionViewProps) {
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleDownload = useCallback(async () => {
    setDownloading(true);
    setDownloadError(null);
    try {
      const pngBlob = await renderStripToPng(ownerPhotoUrls, partnerPhotoUrls, frameId);
      const url = URL.createObjectURL(pngBlob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `other-half-${roomId.slice(0, 8)}-${frameId}.png`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : 'Could not export your picture right now.');
    } finally {
      setDownloading(false);
    }
  }, [frameId, ownerPhotoUrls, partnerPhotoUrls, roomId]);

  const handleNativeShareImage = useCallback(async () => {
    if (!canNativeShare) return;
    try {
      const pngBlob = await renderStripToPng(ownerPhotoUrls, partnerPhotoUrls, frameId);
      const file = new File([pngBlob], `other-half-${roomId.slice(0, 8)}.png`, {
        type: 'image/png',
      });
      await navigator.share({
        title: 'other half — our photo strip',
        text: 'Our private couple picture.',
        files: [file],
      });
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        setDownloadError('Could not share the image. Use Download PNG instead.');
      }
    }
  }, [canNativeShare, frameId, ownerPhotoUrls, partnerPhotoUrls, roomId]);

  const handleClose = useCallback(async () => {
    if (!onCloseRoom || closing) return;
    setClosing(true);
    try {
      await onCloseRoom();
    } finally {
      setClosing(false);
    }
  }, [closing, onCloseRoom]);

  return (
    <main className="stage">
      <section className="intro" aria-label="Completed photo strip">
        <h1 className="display-title compact">
          <span className="title-star" aria-hidden="true">
            ★
          </span>
          PICTURE COMPLETE
        </h1>
        <p className="sub">
          Both photos are in your finished frame. Download your picture below. Your photos remain private inside this room.
        </p>

        {notice && (
          <div className="notice" role="status">
            {notice}
          </div>
        )}

        {downloadError && (
          <div className="alert" role="alert">
            {downloadError}
          </div>
        )}

        <div className="btn-row">
          <button
            type="button"
            className="btn"
            onClick={() => void handleDownload()}
            disabled={downloading}
          >
            {downloading ? 'Rendering PNG…' : 'Download PNG'}
            <HeartIcon />
          </button>

          {canNativeShare && (
            <button
              type="button"
              className="btn ghost"
              onClick={() => void handleNativeShareImage()}
            >
              Share image
            </button>
          )}

          <button type="button" className="btn ghost" onClick={onStartOver}>
            Make another
          </button>
        </div>
      </section>

      <section className="booth" aria-label="Finished photo strip">
        <PhotoStrip
          leftPhotos={ownerPhotoUrls}
          rightPhotos={partnerPhotoUrls}
          activeSide="none"
          frameId={frameId}
        />
      </section>

      <section className="side" aria-label="Room status">
        <LocalAudioPlayer />
        <div className="card">
          <div className="status-list">
            <div className="status-row">
              <span>Creator photo</span>
              <span className="status-pill is-done">Saved</span>
            </div>
            <div className="status-row">
              <span>Partner photo</span>
              <span className="status-pill is-done">Saved</span>
            </div>
          </div>
          {isOwner && onCloseRoom && (
            <button
              type="button"
              className="btn link"
              onClick={() => void handleClose()}
              disabled={closing}
            >
              {closing ? 'Closing room…' : 'Close room & delete photos'}
            </button>
          )}
        </div>
      </section>
    </main>
  );
}
