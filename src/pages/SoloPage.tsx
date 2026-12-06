import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FrameArtwork } from '../components/FrameArtwork';
import { FramePicker } from '../components/FramePicker';
import { HeartIcon } from '../components/HeartIcon';
import { LocalAudioPlayer } from '../components/LocalAudioPlayer';
import {
  DEFAULT_SOLO_FRAME_ID,
  getFrameSpec,
  getFrameTextDefaults,
  type FrameId,
} from '../lib/frames';
import {
  type CropParams,
  captureVideoRawDataUrl,
  renderCroppedSoloDataUrl,
  renderSoloToJpg,
} from '../lib/imageUtils';

const DEFAULT_CROP: CropParams = { zoom: 1, panX: 0, panY: 0 };

export function SoloPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const requestedFrame = (location.state as { frameId?: string } | null)?.frameId;
  const resolvedInitial = getFrameSpec(requestedFrame, 'solo');
  const initialFrameId = resolvedInitial.mode === 'solo' ? resolvedInitial.id : DEFAULT_SOLO_FRAME_ID;

  const [frameId, setFrameId] = useState<FrameId>(initialFrameId);
  const frame = getFrameSpec(frameId, 'solo');
  const [rawPhoto, setRawPhoto] = useState<string | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [crop, setCrop] = useState<CropParams>(DEFAULT_CROP);
  const [textValues, setTextValues] = useState<Record<string, string>>(() => getFrameTextDefaults(frame));
  const [previewLoading, setPreviewLoading] = useState(false);
  const [cameraStatus, setCameraStatus] = useState<'idle' | 'requesting' | 'ready' | 'unavailable'>('idle');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (videoRef.current && stream) videoRef.current.srcObject = stream;
  }, [stream, cameraStatus, rawPhoto]);

  useEffect(() => () => stream?.getTracks().forEach((track) => track.stop()), [stream]);

  useEffect(() => {
    if (!rawPhoto) {
      setPhotoPreview(null);
      setPreviewLoading(false);
      return;
    }
    let cancelled = false;
    setPreviewLoading(true);
    renderCroppedSoloDataUrl(rawPhoto, crop)
      .then((preview) => {
        if (!cancelled) {
          setPhotoPreview(preview);
          setPreviewLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setCameraError(err instanceof Error ? err.message : 'Could not render the photo preview.');
          setPreviewLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [crop, rawPhoto]);

  const stopCamera = useCallback(() => {
    stream?.getTracks().forEach((track) => track.stop());
    setStream(null);
    setCameraStatus('idle');
  }, [stream]);

  const requestCamera = useCallback(async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraStatus('unavailable');
      setCameraError('Camera access is unavailable in this browser. You can upload a photo instead.');
      return;
    }
    setCameraStatus('requesting');
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1920 }, height: { ideal: 1920 } },
        audio: false,
      });
      setStream(mediaStream);
      setCameraStatus('ready');
    } catch (err) {
      setCameraStatus('unavailable');
      const denied = err instanceof Error &&
        (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError');
      setCameraError(
        denied
          ? 'Camera permission was denied. You can upload a photo or allow camera access in browser settings.'
          : 'Could not access a camera. You can upload a photo instead.',
      );
    }
  }, []);

  const savePhoto = useCallback((source: string) => {
    setRawPhoto(source);
    setCrop(DEFAULT_CROP);
    setCameraError(null);
    setExportError(null);
    stopCamera();
  }, [stopCamera]);

  const handleCapture = useCallback(async () => {
    if (cameraStatus !== 'ready' || !videoRef.current) {
      await requestCamera();
      return;
    }
    try {
      savePhoto(await captureVideoRawDataUrl(videoRef.current));
    } catch (err) {
      setCameraError(err instanceof Error ? err.message : 'Could not capture photo.');
    }
  }, [cameraStatus, requestCamera, savePhoto]);

  const handleFile = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setCameraError('Choose an image file such as JPEG, PNG, or WebP.');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setCameraError('Choose an image smaller than 25 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') savePhoto(reader.result);
      else setCameraError('Could not read the selected image.');
    };
    reader.onerror = () => setCameraError('Could not read the selected image.');
    reader.readAsDataURL(file);
  }, [savePhoto]);

  const handleFrameSelect = useCallback((nextFrameId: FrameId) => {
    const nextFrame = getFrameSpec(nextFrameId, 'solo');
    setFrameId(nextFrame.id);
    setTextValues(getFrameTextDefaults(nextFrame));
    setExportError(null);
  }, []);

  const handleDownload = useCallback(async () => {
    if (!photoPreview || previewLoading || downloading) return;
    setDownloading(true);
    setExportError(null);
    try {
      const blob = await renderSoloToJpg([photoPreview], frameId, textValues);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `lover-solo-${frameId}.jpg`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Could not export the image.');
    } finally {
      setDownloading(false);
    }
  }, [downloading, frameId, photoPreview, previewLoading, textValues]);

  return (
    <main className="stage">
      <section className="intro" aria-label="Solo photo studio">
        <h1 className="display-title compact">
          <span className="title-star" aria-hidden="true">★</span>
          SOLO PICTURE
        </h1>
        <p className="sub">
          Choose a solo frame, add your photo, enter any text you want, and download your JPG. Your photo stays in this browser.
        </p>
        {cameraError && <div className="alert" role="alert">{cameraError}</div>}
        {exportError && <div className="alert" role="alert">{exportError}</div>}
        {previewLoading && <div className="notice" role="status">Updating photo preview…</div>}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="sr-only"
          aria-label="Upload or replace your photo"
          onChange={handleFile}
        />
        <div className="btn-row">
          <button
            type="button"
            className="btn"
            onClick={() => {
              if (rawPhoto) {
                setRawPhoto(null);
                setPhotoPreview(null);
                setCrop(DEFAULT_CROP);
              } else {
                void handleCapture();
              }
            }}
            disabled={cameraStatus === 'requesting'}
          >
            {cameraStatus === 'requesting'
              ? 'Starting camera…'
              : rawPhoto
                ? 'Retake photo'
                : cameraStatus === 'ready'
                  ? 'Take photo'
                  : 'Capture photo'}
            <HeartIcon />
          </button>
          <button type="button" className="btn ghost" onClick={() => fileInputRef.current?.click()}>
            {rawPhoto ? 'Replace photo' : 'Upload photo'}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => void handleDownload()}
            disabled={!photoPreview || previewLoading || downloading}
          >
            {downloading ? 'Rendering JPG…' : 'Download JPG'}
            <HeartIcon />
          </button>
        </div>
        <p className="note-small">Your photo is not uploaded or shared.</p>
        {photoPreview && (
          <div className="card crop-card" aria-label="Photo crop adjustments">
            <div className="control-title-row">
              <strong className="control-heading">Adjust crop</strong>
              <button type="button" className="btn link" onClick={() => setCrop(DEFAULT_CROP)}>Reset</button>
            </div>
            <label className="crop-control">
              <span>Zoom: {crop.zoom.toFixed(2)}×</span>
              <input
                type="range"
                min={1}
                max={2.5}
                step={0.05}
                value={crop.zoom}
                onChange={(event) => setCrop((current) => ({ ...current, zoom: Number(event.target.value) }))}
              />
            </label>
            <label className="crop-control">
              <span>Horizontal position</span>
              <input
                type="range"
                min={-1}
                max={1}
                step={0.05}
                value={crop.panX}
                onChange={(event) => setCrop((current) => ({ ...current, panX: Number(event.target.value) }))}
              />
            </label>
            <label className="crop-control">
              <span>Vertical position</span>
              <input
                type="range"
                min={-1}
                max={1}
                step={0.05}
                value={crop.panY}
                onChange={(event) => setCrop((current) => ({ ...current, panY: Number(event.target.value) }))}
              />
            </label>
          </div>
        )}
        {photoPreview && <LocalAudioPlayer />}
        <button type="button" className="btn link" onClick={() => navigate('/app')}>Back to modes</button>
      </section>

      <section className="booth" aria-label={`Preview of ${frame.name}`}>
        <FrameArtwork
          frameId={frameId}
          photos={[photoPreview]}
          activeSide="solo"
          videoRef={videoRef}
          cameraActive={cameraStatus === 'ready'}
          textValues={textValues}
        />
      </section>

      <section className="side" aria-label="Frame controls">
        <div className="card">
          <strong className="control-heading">Solo Frame ({frame.name})</strong>
          <FramePicker selected={frameId} onSelect={handleFrameSelect} mode="solo" />
        </div>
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
                  onChange={(event) => setTextValues((values) => ({ ...values, [field.id]: event.target.value }))}
                />
              </label>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
