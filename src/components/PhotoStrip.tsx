import type { RefObject } from 'react';
import { DEFAULT_COUPLE_FRAME_ID, type FrameId } from '../lib/frames';
import { FrameArtwork } from './FrameArtwork';

export interface PhotoStripProps {
  leftPhotos: (string | null)[];
  rightPhotos: (string | null)[];
  activeSide: 'left' | 'right' | 'none';
  activeIndex?: number;
  frameId?: FrameId;
  videoRef?: RefObject<HTMLVideoElement | null>;
  cameraActive?: boolean;
  countdown?: number | null;
  flashIndex?: number | null;
  onSelectSlot?: (index: number) => void;
  textValues?: Record<string, string>;
}

export function PhotoStrip({
  leftPhotos,
  rightPhotos,
  activeSide,
  activeIndex = 0,
  frameId = DEFAULT_COUPLE_FRAME_ID,
  videoRef,
  cameraActive = false,
  countdown = null,
  flashIndex = null,
  onSelectSlot,
  textValues,
}: PhotoStripProps) {
  return (
    <FrameArtwork
      frameId={frameId}
      leftPhotos={leftPhotos}
      rightPhotos={rightPhotos}
      activeSide={activeSide}
      activeIndex={activeIndex}
      videoRef={videoRef}
      cameraActive={cameraActive}
      countdown={countdown}
      flashIndex={flashIndex}
      onSelectSlot={onSelectSlot}
      textValues={textValues}
    />
  );
}
