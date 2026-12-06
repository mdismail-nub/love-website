import { useEffect, useRef, useState } from 'react';

export function LocalAudioPlayer({ className = '' }: { className?: string }) {
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const handleFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size === 0 || file.size > 100 * 1024 * 1024) {
      setError('Choose an audio file smaller than 100 MB.');
      return;
    }

    const nextUrl = URL.createObjectURL(file);
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(nextUrl);
    setFileName(file.name);
    setError(null);
  };

  return (
    <div className={`card local-audio ${className}`.trim()}>
      <strong className="control-heading">Listen while you look</strong>
      <p className="note-small">
        Audio is played only on this device. It is not uploaded or shared with the room.
      </p>
      <input
        ref={inputRef}
        type="file"
        accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg,.webm,.flac"
        className="sr-only"
        aria-label="Choose audio file from device"
        onChange={handleFile}
      />
      <button type="button" className="btn ghost small" onClick={() => inputRef.current?.click()}>
        {audioUrl ? 'Choose a different audio file' : 'Choose audio file'}
      </button>
      {audioUrl && (
        <div className="local-audio-player">
          <span className="note-small" title={fileName}>{fileName}</span>
          <audio
            src={audioUrl}
            controls
            preload="metadata"
            onError={() => setError('This browser could not play that audio file. Try MP3, M4A, WAV, or OGG.')}
            onCanPlay={() => setError(null)}
          />
        </div>
      )}
      {error && <div className="alert" role="alert">{error}</div>}
    </div>
  );
}
