import { useCallback, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BoothCapture } from '../components/BoothCapture';
import { FramePicker } from '../components/FramePicker';
import { createRoom } from '../lib/api';
import { getFrameSpec, type FrameId } from '../lib/frames';

export function CreatePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const requestedFrame = (location.state as { frameId?: string } | null)?.frameId;
  const [frameId, setFrameId] = useState<FrameId>(getFrameSpec(requestedFrame).id);

  const handleSubmit = useCallback(async (photo: Blob) => {
    const result = await createRoom({ photo, frameId });
    navigate(`/room/${result.room.roomId}`, {
      replace: true,
      state: {
        room: result.room,
        joinCode: result.joinCode,
        codeExpiresAt: result.codeExpiresAt,
        csrfToken: result.csrfToken,
      },
    });
  }, [frameId, navigate]);

  const frame = getFrameSpec(frameId);

  return (
    <BoothCapture
      mode="owner"
      frameId={frameId}
      setupExtra={
        <div className="card">
          <strong className="control-heading">Choose your frame · {frame.name}</strong>
          <FramePicker selected={frameId} onSelect={setFrameId} />
        </div>
      }
      privacyText="Your photo is stored in private room storage after you create the room. Only you can see it until you approve a partner. Approved members can see both photos. They are deleted when you close the room or within 7 days."
      onSubmit={handleSubmit}
      submitLabel="Create private room"
      onBack={() => navigate('/app')}
    />
  );
}
