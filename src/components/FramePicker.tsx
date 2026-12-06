import {
  FRAMES,
  getFrameBackgroundDataUrl,
  getFrameOverlayDataUrl,
  getFramesByMode,
  type FrameId,
  type FrameMode,
} from '../lib/frames';

export interface FramePickerProps {
  selected: FrameId;
  onSelect: (id: FrameId) => void;
  mode?: FrameMode | 'all';
}

export function FramePicker({ selected, onSelect, mode = 'all' }: FramePickerProps) {
  const frames = mode === 'all' ? FRAMES : getFramesByMode(mode);

  return (
    <div className="frame-picker" role="group" aria-label="Choose a photo frame design">
      {frames.map((frame) => {
        const isSelected = frame.id === selected;
        const isLandscape = frame.width > frame.height;
        const thumbStyle = isLandscape
          ? { backgroundColor: frame.bg, width: '68px', height: `${Math.round(68 * (frame.height / frame.width))}px` }
          : { backgroundColor: frame.bg, height: '78px', width: `${Math.max(32, Math.round(78 * (frame.width / frame.height)))}px` };

        return (
          <button
            key={frame.id}
            type="button"
            className={`frame-option ${isSelected ? 'is-selected' : ''}`}
            aria-pressed={isSelected}
            onClick={() => onSelect(frame.id)}
          >
            <span className={`frame-thumb frame-thumb-${frame.id}`} style={thumbStyle} aria-hidden="true">
              {frame.backgroundImage && (
                <img
                  className="frame-thumb-bg"
                  src={getFrameBackgroundDataUrl(frame)}
                  alt=""
                />
              )}
              {frame.slots.map((slot, index) => (
                <span
                  key={index}
                  className={`frame-thumb-slot ${slot.presentation === 'polaroid' ? 'is-polaroid' : ''}`}
                  style={{
                    left: `${slot.x * 100}%`,
                    top: `${slot.y * 100}%`,
                    width: `${slot.width * 100}%`,
                    height: `${slot.height * 100}%`,
                    transform: `rotate(${slot.rotation ?? 0}deg)`,
                  }}
                />
              ))}
              <img className="frame-thumb-overlay" src={getFrameOverlayDataUrl(frame)} alt="" />
            </span>
            <span className="frame-option-name">{frame.name}</span>
            <span className="frame-option-tag">{frame.tagline}</span>
          </button>
        );
      })}
    </div>
  );
}
