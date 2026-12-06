import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { BoothCapture } from '../components/BoothCapture';
import { CompletionView } from '../components/CompletionView';
import { HeartIcon } from '../components/HeartIcon';
import { PhotoStrip } from '../components/PhotoStrip';
import {
  ApiError,
  approveJoinRequest,
  closeRoom,
  fetchProtectedObjectUrl,
  fetchRoom,
  rejectJoinRequest,
  revokeRoomCode,
  submitPartnerPhoto,
} from '../lib/api';
import { getFrameSpec } from '../lib/frames';
import type { RoomData } from '../types/session';

interface RoomNavigationState {
  room?: RoomData;
  joinCode?: string;
  codeExpiresAt?: number;
  csrfToken?: string;
}

export function RoomPage() {
  const { roomId = '' } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const navigationState = (location.state as RoomNavigationState | null) ?? {};
  const [room, setRoom] = useState<RoomData | null>(navigationState.room ?? null);
  const [csrfToken, setCsrfToken] = useState<string | null>(navigationState.csrfToken ?? null);
  const [joinCode] = useState(navigationState.joinCode ?? null);
  const [codeExpiresAt] = useState(navigationState.codeExpiresAt ?? null);
  const [now, setNow] = useState(Date.now());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [ownerPhotoUrls, setOwnerPhotoUrls] = useState<string[]>([]);
  const [partnerPhotoUrls, setPartnerPhotoUrls] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [closed, setClosed] = useState(false);
  const objectUrlsRef = useRef<string[]>([]);

  const clearPhotoUrls = useCallback(() => {
    objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    objectUrlsRef.current = [];
    setOwnerPhotoUrls([]);
    setPartnerPhotoUrls([]);
  }, []);

  useEffect(() => () => {
    objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const loadRoomState = useCallback(async (silent = false) => {
    if (!roomId) {
      setError(new ApiError('INVALID_ROOM', 'This private room is unavailable.', 404));
      setLoading(false);
      return;
    }
    if (!silent) setLoading(true);
    try {
      const response = await fetchRoom(roomId);
      setRoom(response.room);
      if (response.csrfToken) setCsrfToken(response.csrfToken);
      setError(null);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err
          : new ApiError('NETWORK_ERROR', 'Could not load the private room right now.', 0),
      );
    } finally {
      if (!silent) setLoading(false);
    }
  }, [roomId]);

  useEffect(() => {
    void loadRoomState(false);
  }, [loadRoomState]);

  useEffect(() => {
    if (!room || error || room.status === 'completed' || room.status === 'closed') return;
    const timer = window.setInterval(() => void loadRoomState(true), 2500);
    return () => window.clearInterval(timer);
  }, [error, loadRoomState, room]);

  useEffect(() => {
    if (!room || room.role === 'pending') {
      clearPhotoUrls();
      return;
    }
    let cancelled = false;
    const loadMedia = async () => {
      setMediaLoading(true);
      setMediaError(null);
      const createdUrls: string[] = [];
      try {
        const ownerUrls = await Promise.all(
          (room.ownerPhotos ?? []).map(async (url) => {
            const objectUrl = await fetchProtectedObjectUrl(url);
            createdUrls.push(objectUrl);
            return objectUrl;
          }),
        );
        const partnerUrls = await Promise.all(
          (room.partnerPhotos ?? []).map(async (url) => {
            const objectUrl = await fetchProtectedObjectUrl(url);
            createdUrls.push(objectUrl);
            return objectUrl;
          }),
        );
        if (cancelled) {
          createdUrls.forEach((url) => URL.revokeObjectURL(url));
          return;
        }
        clearPhotoUrls();
        objectUrlsRef.current = createdUrls;
        setOwnerPhotoUrls(ownerUrls);
        setPartnerPhotoUrls(partnerUrls);
      } catch (err) {
        createdUrls.forEach((url) => URL.revokeObjectURL(url));
        if (!cancelled) {
          setMediaError(err instanceof Error ? err.message : 'Could not load private room photos.');
        }
      } finally {
        if (!cancelled) setMediaLoading(false);
      }
    };
    void loadMedia();
    return () => {
      cancelled = true;
    };
  }, [clearPhotoUrls, room?.role, room?.roomId, room?.status]);

  const handleApprove = useCallback(async () => {
    if (!csrfToken || actionBusy) return;
    setActionBusy(true);
    setActionError(null);
    try {
      setRoom(await approveJoinRequest(roomId, csrfToken));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not approve this request.');
    } finally {
      setActionBusy(false);
    }
  }, [actionBusy, csrfToken, roomId]);

  const handleReject = useCallback(async () => {
    if (!csrfToken || actionBusy) return;
    setActionBusy(true);
    setActionError(null);
    try {
      setRoom(await rejectJoinRequest(roomId, csrfToken));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not decline this request.');
    } finally {
      setActionBusy(false);
    }
  }, [actionBusy, csrfToken, roomId]);

  const handleRevokeCode = useCallback(async () => {
    if (!csrfToken || actionBusy) return;
    setActionBusy(true);
    setActionError(null);
    try {
      setRoom(await revokeRoomCode(roomId, csrfToken));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not revoke the code.');
    } finally {
      setActionBusy(false);
    }
  }, [actionBusy, csrfToken, roomId]);

  const handleCloseRoom = useCallback(async () => {
    if (!csrfToken || actionBusy) return;
    setActionBusy(true);
    setActionError(null);
    try {
      await closeRoom(roomId, csrfToken);
      clearPhotoUrls();
      setClosed(true);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not close the room.');
    } finally {
      setActionBusy(false);
    }
  }, [actionBusy, clearPhotoUrls, csrfToken, roomId]);

  const handlePartnerSubmit = useCallback(async (photo: Blob) => {
    if (!csrfToken) throw new Error('Refresh the room before submitting your photo.');
    setRoom(await submitPartnerPhoto(roomId, photo, csrfToken));
  }, [csrfToken, roomId]);

  const handleCopyCode = useCallback(async () => {
    if (!joinCode) return;
    try {
      await navigator.clipboard.writeText(joinCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setActionError('Copy was blocked. Select the six-digit code and copy it manually.');
    }
  }, [joinCode]);

  const handleShareCode = useCallback(async () => {
    if (!joinCode || typeof navigator.share !== 'function') return;
    try {
      await navigator.share({
        title: 'Private photo room code',
        text: `Enter code ${joinCode} at ${window.location.origin}/join. The room creator must approve your request.`,
      });
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        setActionError('Could not share the code. Copy it instead.');
      }
    }
  }, [joinCode]);

  if (closed) {
    return (
      <main className="join-page">
        <section className="card join-card">
          <h1 className="display-title compact">ROOM CLOSED</h1>
          <p className="sub">The room is closed and its photos have been deleted.</p>
          <button type="button" className="btn" onClick={() => navigate('/app')}>Make another picture</button>
        </section>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="join-page" aria-live="polite">
        <section className="card join-card">
          <h1 className="display-title compact">CHECKING PRIVATE ROOM…</h1>
          <p className="sub">Verifying room access before loading any photos.</p>
        </section>
      </main>
    );
  }

  if (error || !room) {
    const title = error?.code === 'EXPIRED'
      ? 'ROOM EXPIRED'
      : error?.code === 'UNAUTHORIZED' || error?.code === 'FORBIDDEN'
        ? 'PRIVATE ROOM'
        : error?.code === 'ROOM_CLOSED'
          ? 'ROOM CLOSED'
          : 'ROOM UNAVAILABLE';
    return (
      <main className="join-page">
        <section className="card join-card">
          <h1 className="display-title compact">{title}</h1>
          <p className="sub">{error?.message || 'Could not load this private room.'}</p>
          <div className="btn-row">
            <button type="button" className="btn" onClick={() => void loadRoomState(false)}>Try again<HeartIcon /></button>
            <button type="button" className="btn ghost" onClick={() => navigate('/join')}>Enter a code</button>
            <button type="button" className="btn link" onClick={() => navigate('/app')}>Back to modes</button>
          </div>
        </section>
      </main>
    );
  }

  if (room.role === 'pending') {
    return (
      <main className="join-page">
        <section className="card join-card" aria-live="polite">
          <h1 className="display-title compact">REQUEST SENT</h1>
          <p className="sub">
            You cannot see or upload photos yet. The creator must approve your request; this page will update automatically.
          </p>
          <div className="notice" role="status">Waiting for creator approval…</div>
          <button type="button" className="btn link" onClick={() => navigate('/app')}>Leave room</button>
        </section>
      </main>
    );
  }

  if (mediaError) {
    return (
      <main className="join-page">
        <section className="card join-card">
          <h1 className="display-title compact">PHOTO STORAGE UNAVAILABLE</h1>
          <p className="alert" role="alert">{mediaError}</p>
          <button type="button" className="btn" onClick={() => void loadRoomState(false)}>Try again<HeartIcon /></button>
        </section>
      </main>
    );
  }

  if (room.role === 'partner' && room.status !== 'completed') {
    const partnerFrame = getFrameSpec(room.frameId, 'couple');
    return (
      <BoothCapture
        mode="partner"
        frameId={partnerFrame.id}
        textValues={room.frameText}
        privacyText="Your photo is stored in this private room only after you submit it. The creator approved your access and can see both photos. They are deleted when the creator closes the room or within 7 days."
        onSubmit={handlePartnerSubmit}
        submitLabel="Add photo to room"
      />
    );
  }

  if (room.status === 'completed') {
    if (mediaLoading || ownerPhotoUrls.length !== 1 || partnerPhotoUrls.length !== 1) {
      return (
        <main className="join-page" aria-live="polite">
          <section className="card join-card">
            <h1 className="display-title compact">LOADING FINISHED PICTURE…</h1>
            <p className="sub">Checking your room membership before loading both photos.</p>
          </section>
        </main>
      );
    }
    const completedFrame = getFrameSpec(room.frameId, 'couple');
    return (
      <CompletionView
        roomId={room.roomId}
        frameId={completedFrame.id}
        ownerPhotoUrls={ownerPhotoUrls}
        partnerPhotoUrls={partnerPhotoUrls}
        isOwner={room.role === 'owner'}
        initialTextValues={room.frameText}
        onStartOver={() => navigate('/app')}
        onCloseRoom={room.role === 'owner' ? handleCloseRoom : undefined}
      />
    );
  }

  const frame = getFrameSpec(room.frameId, 'couple');
  const codeAvailable = Boolean(
    room.role === 'owner' &&
    joinCode &&
    codeExpiresAt &&
    now < codeExpiresAt &&
    !room.partnerJoined &&
    !room.inviteRevoked,
  );
  const codeRemainingMinutes = codeExpiresAt
    ? Math.max(0, Math.ceil((codeExpiresAt - now) / 60000))
    : 0;

  return (
    <main className="stage">
      <section className="intro" aria-label="Private couple room">
        <h1 className="display-title compact">
          <span className="title-star" aria-hidden="true">★</span>
          {room.partnerJoined ? 'PARTNER APPROVED' : 'PRIVATE ROOM READY'}
        </h1>
        <p className="sub">
          This {frame.name} room is private. Your portrait is visible only to you until you approve the partner request.
        </p>
        {codeAvailable && (
          <div className="room-code-card">
            <span className="eyebrow">SHARE THIS CODE OUT OF BAND</span>
            <div className="room-code-value" aria-label="Six-digit room code">{joinCode}</div>
            <p className="note-small">Expires in about {codeRemainingMinutes} minute{codeRemainingMinutes === 1 ? '' : 's'}. It starts a request; it does not grant photo access.</p>
            <div className="btn-row">
              <button type="button" className="btn small" onClick={() => void handleCopyCode()}>{copied ? 'Copied' : 'Copy code'}</button>
              {typeof navigator.share === 'function' && (
                <button type="button" className="btn ghost small" onClick={() => void handleShareCode()}>Share code</button>
              )}
              <button type="button" className="btn ghost small" onClick={() => void handleRevokeCode()} disabled={actionBusy}>Revoke code</button>
            </div>
          </div>
        )}
        {room.joinRequested && (
          <div className="card approval-card">
            <strong>Someone requested to join</strong>
            <p className="note-small">No room contents or photos were revealed. Approve only if you recognize the person you shared the code with.</p>
            <div className="btn-row">
              <button type="button" className="btn" onClick={() => void handleApprove()} disabled={actionBusy || !csrfToken}>
                {actionBusy ? 'Updating…' : 'Approve partner'}<HeartIcon />
              </button>
              <button type="button" className="btn ghost" onClick={() => void handleReject()} disabled={actionBusy || !csrfToken}>
                Decline request
              </button>
            </div>
          </div>
        )}
        {room.partnerJoined && !room.joinRequested && (
          <div className="notice" role="status">Your partner is approved. Waiting for their photo.</div>
        )}
        {!room.partnerJoined && !codeAvailable && !room.joinRequested && (
          <div className="notice" role="status">
            {room.inviteRevoked
              ? 'The join code was revoked or already used. Close this room to delete the photo.'
              : room.codeExpiresAt && now >= room.codeExpiresAt
                ? 'The join code has expired. Close this room to delete the photo.'
                : 'The join code is shown only once and cannot be recovered after leaving this page. Close this room to delete the photo.'}
          </div>
        )}
        {actionError && <div className="alert" role="alert">{actionError}</div>}
        <button type="button" className="btn link" onClick={() => void handleCloseRoom()} disabled={actionBusy}>
          {actionBusy ? 'Closing room…' : 'Close room & delete photos'}
        </button>
        <p className="note-small">Private room photos are deleted when this room is closed or within 7 days.</p>
      </section>

      <section className="booth" aria-label="Your private frame">
        {mediaLoading
          ? <div className="notice" role="status">Loading your private photo…</div>
          : (
            <PhotoStrip
              leftPhotos={ownerPhotoUrls}
              rightPhotos={[]}
              activeSide="none"
              frameId={frame.id}
              textValues={room.frameText}
            />
          )}
      </section>

      <section className="side" aria-label="Couple room status">
        <div className="card">
          <strong className="control-heading">ROOM STATUS</strong>
          <div className="status-list">
            <div className="status-row"><span>Your photo</span><span className="status-pill is-done">Saved privately</span></div>
            <div className="status-row">
              <span>Partner</span>
              <span className={`status-pill ${room.partnerJoined ? 'is-done' : ''}`}>
                {room.partnerJoined ? 'Approved · adding photo' : room.joinRequested ? 'Approval needed' : 'Waiting for request'}
              </span>
            </div>
            <div className="status-row"><span>Frame</span><span>{frame.name}</span></div>
          </div>
        </div>
      </section>
    </main>
  );
}
