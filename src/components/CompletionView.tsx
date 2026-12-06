import { useCallback, useState } from 'react';
import { getFrameSpec, getFrameTextDefaults, type FrameId } from '../lib/frames';
import { renderStripToJpg } from '../lib/imageUtils';
import { HeartIcon } from './HeartIcon';
import { PhotoStrip } from './PhotoStrip';
import { LocalAudioPlayer } from './LocalAudioPlayer';

export interface CompletionViewProps {
  roomId: string;
  frameId: FrameId;
  ownerPhotoUrls: string[];
  partnerPhotoUrls: string[];
  isOwner: boolean;
  initialTextValues?: Record<string, string>;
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
  initialTextValues,
  notice,
  onStartOver,
  onCloseRoom,
}: CompletionViewProps) {
  const frame = getFrameSpec(frameId, 'couple');
  const [textValues, setTextValues] = useState<Record<string, string>>(() => ({
    ...getFrameTextDefaults(frame),
    ...initialTextValues,
  }));
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleDownload = useCallback(async () => {
    setDownloading(true);
    setDownloadError(null);
    try {
      const jpgBlob = await renderStripToJpg(ownerPhotoUrls, partnerPhotoUrls, frame.id, textValues);
      const url = URL.createObjectURL(jpgBlob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `lover-${roomId.slice(0, 8)}-${frame.id}.jpg`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : 'Could not export your picture right now.');
    } finally {
      setDownloading(false);
    }
  }, [frame.id, ownerPhotoUrls, partnerPhotoUrls, roomId, textValues]);

  const handleNativeShareImage = useCallback(async () => {
    if (!canNativeShare) return;
    try {
      const jpgBlob = await renderStripToJpg(ownerPhotoUrls, partnerPhotoUrls, frame.id, textValues);
      const file = new File([jpgBlob], `lover-${roomId.slice(0, 8)}.jpg`, {
        type: 'image/jpeg',
      });
      await navigator.share({
        title: 'lover — our picture',
        text: 'Our private couple picture.',
        files: [file],
      });
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        setDownloadError('Could not share the image. Use Download JPG instead.');
      }
    }
  }, [canNativeShare, frame.id, ownerPhotoUrls, partnerPhotoUrls, roomId, textValues]);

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
      <section className="intro" aria-label="Completed photo frame">
        <h1 className="display-title compact">
          <span className="title-star" aria-hidden="true">
            ★
          </span>
          PICTURE COMPLETE
        </h1>
        <p className="sub">
          Both photos are in your finished frame. Add your own text if you like, then download your JPG below.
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
            {downloading ? 'Rendering JPG…' : 'Download JPG'}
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

      <section className="booth" aria-label="Finished photo frame">
        <PhotoStrip
          leftPhotos={ownerPhotoUrls}
          rightPhotos={partnerPhotoUrls}
          activeSide="none"
          frameId={frame.id}
          textValues={textValues}
        />
      </section>

      <section className="side" aria-label="Customize and audio">
        {frame.textFields.length > 0 && (
          <div className="card" aria-label="Frame text">
            <strong className="control-heading">Add your text</strong>
            {frame.textFields.map((field) => (
              <label className="frame-text-field" key={field.id}>
                <span>{field.label}</span>
                <input
                  type="text"
                  maxLength={60}
                  placeholder={field.placeholder}
                  value={textValues[field.id] ?? ''}
                  onChange={(event) =>
                    setTextValues((values) => ({ ...values, [field.id]: event.target.value }))
                  }
                />
              </label>
            ))}
          </div>
        )}
        <LocalAudioPlayer />
        <div className="card">
          <div className="status-list">
            <div className="status-row">
              <span>First portrait</span>
              <span className="status-pill is-done">Saved</span>
            </div>
            <div className="status-row">
              <span>Second portrait</span>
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
