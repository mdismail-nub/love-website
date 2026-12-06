import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DEFAULT_COUPLE_FRAME_ID,
  DEFAULT_SOLO_FRAME_ID,
  getFrameSpec,
  type FrameId,
  type FrameMode,
} from '../lib/frames';
import { FrameArtwork } from '../components/FrameArtwork';
import { FramePicker } from '../components/FramePicker';

export function LandingPage() {
  const navigate = useNavigate();
  const [previewMode, setPreviewMode] = useState<FrameMode>('solo');
  const [soloFrame, setSoloFrame] = useState<FrameId>(DEFAULT_SOLO_FRAME_ID);
  const [coupleFrame, setCoupleFrame] = useState<FrameId>(DEFAULT_COUPLE_FRAME_ID);

  const activeFrameId = previewMode === 'solo' ? soloFrame : coupleFrame;
  const activeFrame = getFrameSpec(activeFrameId, previewMode);

  const handleSelectFrame = (id: FrameId) => {
    if (previewMode === 'solo') setSoloFrame(id);
    else setCoupleFrame(id);
  };

  return (
    <main className="stage">
      <section className="intro" aria-label="Introduction">
        <h1 className="display-title">
          <span className="title-star" aria-hidden="true">
            ★
          </span>
          <span className="title-lines">
            <span>MAKE</span>
            <span>A MOMENT</span>
            <span>TOGETHER</span>
          </span>
        </h1>
        <p className="sub">
          Make one picture on your own, or invite someone to complete a private two-person frame with your own words.
        </p>
        <div className="btn-row">
          <button
            type="button"
            className="btn"
            onClick={() =>
              navigate('/app', {
                state: {
                  soloFrameId: soloFrame,
                  coupleFrameId: coupleFrame,
                },
              })
            }
          >
            Start creating
            <span aria-hidden="true">→</span>
          </button>
          <button
            type="button"
            className="btn ghost"
            onClick={() => navigate('/join')}
          >
            Join with code
          </button>
        </div>
        <p className="note-small privacy-teaser">
          Solo photos stay on your device. Couple rooms stay private, require creator approval, and are deleted when closed or within 7 days.
        </p>
      </section>

      <section className="booth" aria-label="Frame preview">
        {previewMode === 'solo' ? (
          <FrameArtwork
            frameId={activeFrame.id}
            photos={[]}
            activeSide="none"
          />
        ) : (
          <FrameArtwork
            frameId={activeFrame.id}
            leftPhotos={[null]}
            rightPhotos={[null]}
            activeSide="none"
          />
        )}
      </section>

      <section className="side" aria-label="Preview frame styles">
        <div className="mode-tabs" role="tablist" aria-label="Preview solo or couple frames">
          <button
            type="button"
            role="tab"
            aria-selected={previewMode === 'solo'}
            className={`mode-tab ${previewMode === 'solo' ? 'is-active' : ''}`}
            onClick={() => setPreviewMode('solo')}
          >
            Solo frames
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={previewMode === 'couple'}
            className={`mode-tab ${previewMode === 'couple' ? 'is-active' : ''}`}
            onClick={() => setPreviewMode('couple')}
          >
            Couple frames
          </button>
        </div>
        <p className="note-small preview-heading">
          {previewMode === 'solo' ? 'Solo portrait designs & sizing' : 'Couple duo designs & sizing'} · {activeFrame.name}
        </p>
        <FramePicker selected={activeFrame.id} onSelect={handleSelectFrame} mode={previewMode} />
      </section>
    </main>
  );
}
