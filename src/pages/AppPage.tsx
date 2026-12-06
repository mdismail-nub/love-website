import { useLocation, useNavigate } from 'react-router-dom';
import { HeartIcon } from '../components/HeartIcon';
import { getFrameSpec, type FrameId } from '../lib/frames';

export function AppPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const frameId = (location.state as { frameId?: FrameId } | null)?.frameId || 'torn-paper';
  const frame = getFrameSpec(frameId);

  return (
    <main className="mode-page">
      <section className="mode-intro">
        <p className="eyebrow">YOUR CAMERA-READY KEEPSAKE</p>
        <h1 className="display-title compact">
          <span className="title-star" aria-hidden="true">★</span>
          HOW WILL YOU MAKE IT?
        </h1>
        <p className="sub">Pick a mode first. You can choose a frame before any camera permission is requested.</p>
      </section>
      <section className="mode-grid" aria-label="Choose a photo mode">
        <article className="card mode-card">
          <span className="mode-icon" aria-hidden="true">✦</span>
          <h2>Solo picture</h2>
          <p>Make one portrait your own with a frame, crop controls, editable details, and a private local audio player.</p>
          <button
            type="button"
            className="btn"
            onClick={() => navigate('/solo', { state: { frameId } })}
          >
            Create solo picture
            <HeartIcon />
          </button>
        </article>
        <article className="card mode-card">
          <span className="mode-icon" aria-hidden="true">♡</span>
          <h2>Couple picture</h2>
          <p>Capture your portrait, share a short-lived six-digit code, and approve your partner before their photo is accepted.</p>
          <button
            type="button"
            className="btn"
            onClick={() => navigate('/create', { state: { frameId } })}
          >
            Create private room
            <HeartIcon />
          </button>
        </article>
      </section>
      <p className="mode-privacy">
        Current frame: <strong>{frame.name}</strong>. Private room photos are deleted when the room closes or within 7 days.
      </p>
      <button type="button" className="btn link mode-back" onClick={() => navigate('/')}>Back to home</button>
    </main>
  );
}
