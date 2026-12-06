import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HeartIcon } from '../components/HeartIcon';
import { ApiError, joinRoom } from '../lib/api';

export function JoinPage() {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleJoinRequest = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(code) || busy) return;
    setBusy(true);
    setError(null);
    try {
      const request = await joinRoom(code);
      navigate(`/room/${request.roomId}`, {
        replace: true,
        state: { csrfToken: request.csrfToken, joinRequestPending: true },
      });
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'We could not start a request. Check the code or ask the room creator if it is still available.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="join-page">
      <section className="card join-card">
        <p className="eyebrow">PRIVATE ROOM ACCESS</p>
        <h1 className="display-title compact">ENTER THE SIX-DIGIT CODE</h1>
        <p className="sub">
          The code starts a request only. The room creator must approve you before you can view or add photos.
        </p>
        <form onSubmit={(event) => void handleJoinRequest(event)} className="join-form">
          <label htmlFor="room-code">Room code</label>
          <input
            id="room-code"
            className="room-code-input"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            value={code}
            onChange={(event) => {
              setCode(event.target.value.replace(/\D/g, '').slice(0, 6));
              setError(null);
            }}
            placeholder="000000"
            aria-describedby="room-code-help"
            required
          />
          <span id="room-code-help" className="note-small">
            Codes expire after 10 minutes and are invalidated when a partner is approved.
          </span>
          {error && <div className="alert" role="alert">{error}</div>}
          <button type="submit" className="btn" disabled={busy || code.length !== 6}>
            {busy ? 'Sending request…' : 'Request to join'}
            <HeartIcon />
          </button>
        </form>
        <p className="note-small">Room photos stay private and are deleted when the creator closes the room or within 7 days.</p>
        <button type="button" className="btn link" onClick={() => navigate('/app')}>Back to modes</button>
      </section>
    </main>
  );
}
