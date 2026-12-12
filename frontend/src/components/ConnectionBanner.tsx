import { RotateCw } from 'lucide-react';
import { useDatabase } from '../context/DatabaseContext';

export function ConnectionBanner() {
  const { status, elapsedSeconds, errorMessage, refresh } = useDatabase();

  if (status === 'ready' || status === 'idle') {
    return null;
  }

  if (status === 'loading') {
    if (elapsedSeconds < 2) return null;
    return (
      <div
        role="status"
        aria-live="polite"
        className="luma-card mb-6 flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm"
      >
        <span className="text-[var(--text-secondary)]">
          Connecting to the ZimGENE API. Free-tier instances sleep when idle and can take up to 60 seconds to wake up.
        </span>
        <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
          {elapsedSeconds}s
        </span>
      </div>
    );
  }

  return (
    <div
      role="alert"
      className="luma-card mb-6 flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm"
    >
      <div>
        <span className="font-medium text-[var(--text-primary)]">Unable to load database records. </span>
        <span className="text-[var(--text-secondary)]">
          {errorMessage ?? 'The API server may still be waking up.'}
        </span>
      </div>
      <button
        type="button"
        onClick={refresh}
        className="luma-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium"
      >
        <RotateCw size={13} />
        Retry
      </button>
    </div>
  );
}
