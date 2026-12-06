import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import type { FrameId } from '../lib/frames';
import { captureVideoHalfFrame, compressImageFile } from '../lib/imageUtils';
import { HeartIcon } from './HeartIcon';
import { PhotoStrip } from './PhotoStrip';

export interface BoothCaptureProps {
  mode: 'owner' | 'partner';
  frameId: FrameId;
  textValues?: Record<string, string>;
  setupExtra?: ReactNode;
  onSubmit: (photo: Blob) => Promise<void>;
  submitLabel: string;
  privacyText: string;
  onBack?: () => void;
}

export function BoothCapture({
  mode,
  frameId,
  textValues,
  setupExtra,
  onSubmit,
  submitLabel,
  privacyText,
  onBack,
}: BoothCaptureProps) {
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [cameraStatus, setCameraStatus] = useState<'idle' | 'requesting' | 'ready' | 'unavailable'>('idle');
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (videoRef.current && stream) videoRef.current.srcObject = stream;
  }, [stream, cameraStatus, photo]);

  useEffect(() => {
    return () => stream?.getTracks().forEach((track) => track.stop());
  }, [stream]);

  useEffect(() => {
    if (!photo) {
      setPhotoUrl(null);
      return;
    }
    const url = URL.createObjectURL(photo);
    setPhotoUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  const stopCamera = useCallback(() => {
    stream?.getTracks().forEach((track) => track.stop());
    setStream(null);
    setCameraStatus('idle');
  }, [stream]);

  const startCamera = useCallback(async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraStatus('unavailable');
      setCameraError('Camera access is not available in this browser. You can upload a photo instead.');
      return;
    }
    setCameraStatus('requesting');
    try {
      const nextStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1920 }, height: { ideal: 1920 } },
        audio: false,
      });
      setStream(nextStream);
      setCameraStatus('ready');
    } catch (err) {
      setCameraStatus('unavailable');
      const denied = err instanceof Error &&
        (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError');
      setCameraError(
        denied
          ? 'Camera permission was denied. Allow it in your browser settings, or upload a photo instead.'
          : 'Could not start a camera. You can upload a photo instead.',
      );
    }
  }, []);

  const capture = useCallback(async () => {
    if (cameraStatus !== 'ready' || !videoRef.current) {
      await startCamera();
      return;
    }
    try {
      setPhoto(await captureVideoHalfFrame(videoRef.current));
      setCameraError(null);
      setSubmitError(null);
      stopCamera();
    } catch (err) {
      setCameraError(err instanceof Error ? err.message : 'Could not capture photo.');
    }
  }, [cameraStatus, startCamera, stopCamera]);

  const handleUpload = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    setCameraError(null);
    try {
      const compressed = await compressImageFile(file);
      setPhoto(compressed);
      setSubmitError(null);
      stopCamera();
    } catch (err) {
      setCameraError(err instanceof Error ? err.message : 'Could not process this image.');
    } finally {
      setBusy(false);
    }
  }, [stopCamera]);

  const handleSubmit = useCallback(async () => {
    if (!photo || busy) return;
    setBusy(true);
    setSubmitError(null);
    try {
      await onSubmit(photo);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not save your photo. Please try again.');
    } finally {
      setBusy(false);
    }
  }, [busy, onSubmit, photo]);

  const creatorPhotos = mode === 'owner' ? [photoUrl] : [];
  const partnerPhotos = mode === 'partner' ? [photoUrl] : [];
  const activeSide = mode === 'owner' ? 'left' : 'right';
  const activeIndex = mode === 'owner' ? 0 : 1;

  return (
    <main className="stage">
      <section className="intro" aria-label="Photo capture">
        <h1 className="display-title compact">
          <span className="title-star" aria-hidden="true">★</span>
          {mode === 'owner' ? 'CREATE COUPLE PICTURE' : 'ADD YOUR PHOTO'}
        </h1>
        <p className="sub">
          {mode === 'owner'
            ? 'Choose your frame, capture one photo, then create a private room and share its short-lived code.'
            : 'Add one photo to the frame. Your partner must approve your request before this photo can be submitted.'}
        </p>
        <div className="privacy-notice" role="note">
          <strong>Private photo notice</strong>
          <p>{privacyText}</p>
        </div>
        {cameraError && <div className="alert" role="alert">{cameraError}</div>}
        {submitError && <div className="alert" role="alert">{submitError}</div>}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="sr-only"
          aria-label="Upload or replace your photo"
          onChange={(event) => void handleUpload(event)}
        />
        <div className="btn-row">
          {photo ? (
            <button type="button" className="btn ghost" onClick={() => setPhoto(null)} disabled={busy}>
              Retake photo
            </button>
          ) : (
            <button
              type="button"
              className="btn"
              onClick={() => void capture()}
              disabled={cameraStatus === 'requesting' || busy}
            >
              {cameraStatus === 'requesting'
                ? 'Starting camera…'
                : cameraStatus === 'ready'
                  ? 'Take photo'
                  : 'Capture photo'}
              <HeartIcon />
            </button>
          )}
          <button
            type="button"
            className="btn ghost"
            onClick={() => fileInputRef.current?.click()}
            disabled={busy}
          >
            {photo ? 'Replace with upload' : 'Upload photo instead'}
          </button>
        </div>
        {photo && (
          <div className="btn-row">
            <button type="button" className="btn" onClick={() => void handleSubmit()} disabled={busy}>
              {busy ? 'Saving photo…' : submitLabel}
              <HeartIcon />
            </button>
          </div>
        )}
        {busy && <p className="notice" role="status">Processing photo…</p>}
        {onBack && <button type="button" className="btn link" onClick={onBack}>Back to modes</button>}
      </section>

      <section className="booth" aria-label="Two-person frame preview">
        <PhotoStrip
          leftPhotos={creatorPhotos}
          rightPhotos={partnerPhotos}
          activeSide={activeSide}
          activeIndex={activeIndex}
          frameId={frameId}
          videoRef={videoRef}
          cameraActive={cameraStatus === 'ready'}
          textValues={textValues}
        />
      </section>

      <section className="side" aria-label="Frame setup">
        {setupExtra}
        {photo && <div className="notice" role="status">Your photo is ready to submit. You can retake or replace it first.</div>}
      </section>
    </main>
  );
}
