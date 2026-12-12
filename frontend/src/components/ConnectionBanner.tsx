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
        className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-3 text-sm"
      >
        <div className="flex items-center gap-2.5 text-[var(--text-secondary)]">
          <span className="h-2 w-2 rounded-full bg-[var(--accent)] animate-pulse" />
          <span>
            Connecting to the ZimGENE API. Free-tier instances sleep when idle and can take up to 60 seconds to wake up.
          </span>
        </div>
        <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
          {elapsedSeconds}s elapsed
        </span>
      </div>
    );
  }

  return (
    <div
      role="alert"
      className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-300 dark:border-rose-800 bg-[var(--bg-surface)] px-4 py-3 text-sm"
    >
      <div className="text-[var(--text-primary)]">
        <span className="font-medium">Unable to load database records. </span>
        <span className="text-[var(--text-secondary)]">
          {errorMessage ?? 'The API server may still be waking up.'}
        </span>
      </div>
      <button
        type="button"
        onClick={refresh}
        className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
      >
        <RotateCw size={13} />
        Retry
      </button>
    </div>
  );
}
