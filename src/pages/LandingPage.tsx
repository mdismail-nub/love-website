import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { FrameId } from '../lib/frames';
import { PhotoStrip } from '../components/PhotoStrip';
import { FramePicker } from '../components/FramePicker';

export function LandingPage() {
  const navigate = useNavigate();
  const [previewFrame, setPreviewFrame] = useState<FrameId>('torn-paper');
  const emptyHalves = [null];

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
          Make one picture on your own, or invite someone to complete a private two-person frame.
        </p>
        <div className="btn-row">
          <button
            type="button"
            className="btn"
            onClick={() => navigate('/app', { state: { frameId: previewFrame } })}
          >
            Start creating
            <span aria-hidden="true">→</span>
          </button>
        </div>
        <p className="note-small privacy-teaser">
          Solo photos stay on your device. Couple photos are private, require creator approval, and are deleted when the room closes or within 7 days.
        </p>
      </section>

      <section className="booth" aria-label="Frame preview">
        <PhotoStrip
          leftPhotos={emptyHalves}
          rightPhotos={emptyHalves}
          activeSide="left"
          activeIndex={0}
          frameId={previewFrame}
        />
      </section>

      <section className="side" aria-label="Preview frame styles">
        <p className="note-small" style={{ color: 'var(--ink)', fontWeight: 700, textTransform: 'uppercase' }}>
          Preview 10 frame styles
        </p>
        <FramePicker selected={previewFrame} onSelect={setPreviewFrame} />
      </section>
    </main>
  );
}
