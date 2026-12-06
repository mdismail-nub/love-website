import { FRAMES, getFrameOverlayDataUrl, type FrameId } from '../lib/frames';

export interface FramePickerProps {
  selected: FrameId;
  onSelect: (id: FrameId) => void;
}

export function FramePicker({ selected, onSelect }: FramePickerProps) {
  return (
    <div className="frame-picker" role="group" aria-label="Choose a photo frame design">
      {FRAMES.map((frame) => {
        const isSelected = frame.id === selected;
        return (
          <button
            key={frame.id}
            type="button"
            className={`frame-option ${isSelected ? 'is-selected' : ''}`}
            aria-pressed={isSelected}
            onClick={() => onSelect(frame.id)}
          >
            <span className={`frame-thumb frame-thumb-${frame.id}`} style={{ backgroundColor: frame.bg }} aria-hidden="true">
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
              <img src={getFrameOverlayDataUrl(frame)} alt="" />
            </span>
            <span className="frame-option-name">{frame.name}</span>
            <span className="frame-option-tag">{frame.tagline}</span>
          </button>
        );
      })}
    </div>
  );
}
