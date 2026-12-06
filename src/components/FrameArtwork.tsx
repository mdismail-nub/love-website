import type { CSSProperties, RefObject } from 'react';
import {
  getFrameBackgroundDataUrl,
  getFrameOverlayDataUrl,
  getFrameSpec,
  type FrameId,
  type FrameSlot,
} from '../lib/frames';

type ActiveSide = 'solo' | 'left' | 'right' | 'none';

export interface FrameArtworkProps {
  frameId: FrameId;
  photos?: (string | null)[];
  leftPhotos?: (string | null)[];
  rightPhotos?: (string | null)[];
  activeSide?: ActiveSide;
  activeIndex?: number;
  videoRef?: RefObject<HTMLVideoElement | null>;
  cameraActive?: boolean;
  countdown?: number | null;
  flashIndex?: number | null;
  onSelectSlot?: (index: number) => void;
  textValues?: Record<string, string>;
}

function slotStyle(slot: FrameSlot): CSSProperties {
  return {
    left: `${slot.x * 100}%`,
    top: `${slot.y * 100}%`,
    width: `${slot.width * 100}%`,
    height: `${slot.height * 100}%`,
    transform: `rotate(${slot.rotation ?? 0}deg)`,
  };
}

export function FrameArtwork({
  frameId,
  photos = [],
  leftPhotos = [],
  rightPhotos = [],
  activeSide = 'none',
  activeIndex = 0,
  videoRef,
  cameraActive = false,
  countdown = null,
  flashIndex = null,
  onSelectSlot,
  textValues,
}: FrameArtworkProps) {
  const isRoom =
    activeSide === 'left' ||
    activeSide === 'right' ||
    leftPhotos.length > 0 ||
    rightPhotos.length > 0;
  const frame = getFrameSpec(frameId, isRoom ? 'couple' : 'solo');
  const slots = frame.slots;
  const aspectRatio = frame.width / frame.height;
  const wrapWidth =
    aspectRatio >= 1
      ? 'min(88vw, 540px)'
      : `min(86vw, 430px, calc((100dvh - 68px) * ${aspectRatio.toFixed(4)}))`;

  return (
    <div className="frame-artwork-wrap" style={{ width: wrapWidth }}>
      <div
        className={`frame-artwork frame-artwork-${frame.id} ${frame.backgroundImage ? 'has-custom-bg' : ''}`}
        style={{ backgroundColor: frame.bg, aspectRatio: `${frame.width} / ${frame.height}` }}
      >
        <img
          className="frame-artwork-background"
          src={getFrameBackgroundDataUrl(frame)}
          alt=""
          aria-hidden="true"
        />
        {slots.map((slot, index) => {
          const slotSide = slot.side ?? (index % 2 === 0 ? 'owner' : 'partner');
          const leftUrl = leftPhotos[0] ?? null;
          const rightUrl = rightPhotos[0] ?? null;
          const soloUrl = photos[index] ?? photos[0] ?? null;
          const isCurrent = isRoom
            ? (activeSide === 'left' && slotSide === 'owner') ||
              (activeSide === 'right' && slotSide === 'partner')
            : index === activeIndex;
          const isFirstOfSide = isRoom
            ? slots.findIndex((s, i) => (s.side ?? (i % 2 === 0 ? 'owner' : 'partner')) === slotSide) === index
            : index === 0;
          const isActive = isRoom ? isCurrent && isFirstOfSide : isCurrent && activeSide !== 'none';
          const showSoloVideo = !isRoom && activeSide === 'solo' && cameraActive && !soloUrl && isFirstOfSide;
          const roomUrl = slotSide === 'owner' ? leftUrl : rightUrl;
          const showRoomVideo =
            isRoom &&
            cameraActive &&
            !roomUrl &&
            isFirstOfSide &&
            ((activeSide === 'left' && slotSide === 'owner') ||
              (activeSide === 'right' && slotSide === 'partner'));

          const label = isRoom
            ? `Photo area ${index + 1}: ${roomUrl ? 'photo added' : 'empty'}`
            : `Photo ${index + 1}${soloUrl ? ', added' : ', empty'}`;

          const contents = (
            <>
              {isRoom ? (
                roomUrl ? (
                  <img
                    src={roomUrl}
                    alt={`Portrait ${slotSide === 'owner' ? 1 : 2}`}
                    style={{ objectFit: slot.cropBehavior ?? frame.cropBehavior }}
                  />
                ) : showRoomVideo && videoRef ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="is-mirrored"
                    aria-label="Live camera preview"
                  />
                ) : (
                  <span className="artwork-empty" aria-hidden="true">
                    {slotSide === 'owner' ? 'Photo 1' : 'Photo 2'}
                  </span>
                )
              ) : soloUrl ? (
                <img
                  src={soloUrl}
                  alt={`Photo ${index + 1} in ${frame.name} frame`}
                  className={slot.tone === 'mono' ? 'is-mono' : ''}
                  style={{ objectFit: slot.cropBehavior ?? frame.cropBehavior }}
                />
              ) : showSoloVideo && videoRef ? (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="is-mirrored"
                  aria-label="Live camera preview"
                />
              ) : (
                <span className="artwork-empty" aria-hidden="true">
                  {onSelectSlot ? `Photo ${index + 1}` : 'Your photo'}
                </span>
              )}
              {countdown !== null && isActive && (
                <span className="artwork-countdown" aria-live="assertive">
                  {countdown}
                </span>
              )}
              {flashIndex === index && <span className="artwork-flash" aria-hidden="true" />}
            </>
          );

          const className = [
            'artwork-slot',
            `is-${slot.presentation ?? 'plain'}`,
            frame.backgroundImage ? 'is-uploaded-frame-slot' : '',
            isRoom ? 'is-paired' : '',
            slot.tone === 'mono' && soloUrl ? 'is-mono' : '',
            isActive ? 'is-active' : '',
            onSelectSlot ? 'is-selectable' : '',
          ]
            .filter(Boolean)
            .join(' ');

          return onSelectSlot ? (
            <button
              key={index}
              type="button"
              className={className}
              style={slotStyle(slot)}
              aria-label={label}
              aria-pressed={isCurrent}
              onClick={() => onSelectSlot(index)}
            >
              {contents}
            </button>
          ) : (
            <div key={index} className={className} style={slotStyle(slot)} aria-label={label}>
              {contents}
            </div>
          );
        })}
        <img
          className="frame-artwork-overlay"
          src={getFrameOverlayDataUrl(frame, textValues)}
          alt=""
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
