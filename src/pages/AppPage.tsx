import { useLocation, useNavigate } from 'react-router-dom';
import { HeartIcon } from '../components/HeartIcon';
import {
  DEFAULT_COUPLE_FRAME_ID,
  DEFAULT_SOLO_FRAME_ID,
  getFrameSpec,
  type FrameId,
} from '../lib/frames';

interface AppLocationState {
  frameId?: FrameId;
  soloFrameId?: FrameId;
  coupleFrameId?: FrameId;
}

export function AppPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as AppLocationState | null) ?? {};
  const soloFrame = getFrameSpec(state.soloFrameId ?? DEFAULT_SOLO_FRAME_ID, 'solo');
  const coupleFrame = getFrameSpec(state.coupleFrameId ?? DEFAULT_COUPLE_FRAME_ID, 'couple');

  return (
    <main className="mode-page">
      <section className="mode-intro">
        <p className="eyebrow">LOVER · YOUR CAMERA-READY KEEPSAKE</p>
        <h1 className="display-title compact">
          <span className="title-star" aria-hidden="true">★</span>
          HOW WILL YOU MAKE IT?
        </h1>
        <p className="sub">Pick a mode first. Solo and couple modes each have their own tailored frame designs and sizing.</p>
      </section>
      <section className="mode-grid" aria-label="Choose a photo mode">
        <article className="card mode-card">
          <span className="mode-icon" aria-hidden="true">✦</span>
          <h2>Solo picture</h2>
          <p>Choose a solo frame design, capture or upload your portrait, add your own text, and download a JPG.</p>
          <button
            type="button"
            className="btn"
            onClick={() => navigate('/solo', { state: { frameId: soloFrame.id } })}
          >
            Create solo picture
            <HeartIcon />
          </button>
        </article>
        <article className="card mode-card">
          <span className="mode-icon" aria-hidden="true">♡</span>
          <h2>Couple picture</h2>
          <p>Choose a couple frame, create a private room with a short-lived six-digit code, or join an existing room.</p>
          <div className="btn-row">
            <button
              type="button"
              className="btn"
              onClick={() => navigate('/create', { state: { frameId: coupleFrame.id } })}
            >
              Create private room
              <HeartIcon />
            </button>
            <button
              type="button"
              className="btn ghost"
              onClick={() => navigate('/join')}
            >
              Join with code
            </button>
          </div>
        </article>
      </section>
      <p className="mode-privacy">
        Solo photos stay in your browser. Private couple room photos are deleted when the room closes or within 7 days.
      </p>
      <button type="button" className="btn link mode-back" onClick={() => navigate('/')}>Back to home</button>
    </main>
  );
}
