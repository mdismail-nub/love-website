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
  const frame = getFrameSpec(frameId);
  const isRoom = activeSide === 'left' || activeSide === 'right' || leftPhotos.length > 0 || rightPhotos.length > 0;
  const slots = isRoom ? frame.coupleSlots : frame.slots.slice(0, 1);

  return (
    <div className="frame-artwork-wrap">
      <div className={`frame-artwork frame-artwork-${frame.id}`} style={{ backgroundColor: frame.bg }}>
        <img className="frame-artwork-background" src={getFrameBackgroundDataUrl(frame)} alt="" aria-hidden="true" />
        {slots.map((slot, index) => {
          const leftUrl = index === 0 ? leftPhotos[0] ?? null : null;
          const rightUrl = index === 1 ? rightPhotos[0] ?? null : null;
          const soloUrl = photos[0] ?? null;
          const isCurrent = index === activeIndex;
          const isActive = isCurrent && activeSide !== 'none';
          const showSoloVideo = isActive && cameraActive && !soloUrl && !isRoom;
          const showLeftVideo = isActive && cameraActive && !leftUrl && activeSide === 'left' && index === 0;
          const showRightVideo = isActive && cameraActive && !rightUrl && activeSide === 'right' && index === 1;
          const label = isRoom
            ? `${index === 0 ? 'Creator' : 'Partner'} photo area: ${leftUrl || rightUrl ? 'photo added' : 'empty'}`
            : `Your photo${soloUrl ? ', replace photo' : ', add photo'}`;
          const roomUrl = index === 0 ? leftUrl : rightUrl;
          const showRoomVideo = index === 0 ? showLeftVideo : showRightVideo;
          const contents = (
            <>
              {isRoom ? (
                roomUrl ? (
                  <img
                    src={roomUrl}
                    alt={`${index === 0 ? 'Creator' : 'Partner'} photo`}
                    style={{ objectFit: slot.cropBehavior ?? frame.cropBehavior }}
                  />
                ) : showRoomVideo && videoRef ? (
                  <video ref={videoRef} autoPlay playsInline muted className="is-mirrored" aria-label="Live camera preview" />
                ) : (
                  <span className="artwork-empty">{index === 0 ? 'creator photo' : 'partner photo'}</span>
                )
              ) : soloUrl ? (
                <img
                  src={soloUrl}
                  alt={`Photo ${index + 1} in ${frame.name} frame`}
                  className={slot.tone === 'mono' ? 'is-mono' : ''}
                  style={{ objectFit: slot.cropBehavior ?? frame.cropBehavior }}
                />
              ) : showSoloVideo && videoRef ? (
                <video ref={videoRef} autoPlay playsInline muted className="is-mirrored" aria-label="Live camera preview" />
              ) : (
                <span className="artwork-empty">{onSelectSlot ? `Add photo ${index + 1}` : isRoom ? 'their half' : 'photo slot'}</span>
              )}
              {isRoom && <span className="artwork-slot-count">{index === 0 ? 'CREATOR' : 'PARTNER'}</span>}
              {countdown !== null && isActive && <span className="artwork-countdown" aria-live="assertive">{countdown}</span>}
              {flashIndex === index && <span className="artwork-flash" aria-hidden="true" />}
            </>
          );
          const className = [
            'artwork-slot',
            `is-${slot.presentation ?? 'plain'}`,
            isRoom ? 'is-paired' : '',
            slot.tone === 'mono' && soloUrl ? 'is-mono' : '',
            isActive ? 'is-active' : '',
            onSelectSlot ? 'is-selectable' : '',
          ].filter(Boolean).join(' ');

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
        <img className="frame-artwork-overlay" src={getFrameOverlayDataUrl(frame, textValues)} alt="" aria-hidden="true" />
      </div>
    </div>
  );
}
