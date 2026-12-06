import { useCallback, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BoothCapture } from '../components/BoothCapture';
import { FramePicker } from '../components/FramePicker';
import { createRoom } from '../lib/api';
import {
  DEFAULT_COUPLE_FRAME_ID,
  getFrameSpec,
  getFrameTextDefaults,
  type FrameId,
} from '../lib/frames';

export function CreatePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const requestedFrame = (location.state as { frameId?: string } | null)?.frameId;
  const resolvedInitial = getFrameSpec(requestedFrame, 'couple');
  const initialFrameId = resolvedInitial.mode === 'couple' ? resolvedInitial.id : DEFAULT_COUPLE_FRAME_ID;

  const [frameId, setFrameId] = useState<FrameId>(initialFrameId);
  const frame = getFrameSpec(frameId, 'couple');
  const [textValues, setTextValues] = useState<Record<string, string>>(() => getFrameTextDefaults(frame));

  const handleFrameSelect = useCallback((nextId: FrameId) => {
    const nextFrame = getFrameSpec(nextId, 'couple');
    setFrameId(nextFrame.id);
    setTextValues(getFrameTextDefaults(nextFrame));
  }, []);

  const handleSubmit = useCallback(async (photo: Blob) => {
    const result = await createRoom({ photo, frameId, frameText: textValues });
    navigate(`/room/${result.room.roomId}`, {
      replace: true,
      state: {
        room: result.room,
        joinCode: result.joinCode,
        codeExpiresAt: result.codeExpiresAt,
        csrfToken: result.csrfToken,
      },
    });
  }, [frameId, navigate, textValues]);

  return (
    <BoothCapture
      mode="owner"
      frameId={frameId}
      textValues={textValues}
      setupExtra={
        <>
          <div className="card">
            <strong className="control-heading">Couple Frame · {frame.name}</strong>
            <FramePicker selected={frameId} onSelect={handleFrameSelect} mode="couple" />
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
        </>
      }
      privacyText="Your photo is stored in private room storage after you create the room. Only you can see it until you approve a partner. Approved members can see both photos. They are deleted when you close the room or within 7 days."
      onSubmit={handleSubmit}
      submitLabel="Create private room"
      onBack={() => navigate('/app')}
    />
  );
}
