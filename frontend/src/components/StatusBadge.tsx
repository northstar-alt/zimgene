interface StatusBadgeProps {
  value: string | null | undefined;
  variant?: 'qc' | 'host' | 'neutral';
}

export function StatusBadge({ value, variant = 'neutral' }: StatusBadgeProps) {
  const normalized = (value ?? 'unknown').toLowerCase();

  let colorClass =
    'border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]';

  if (variant === 'qc') {
    if (normalized === 'pass') {
      colorClass =
        'border-emerald-300/80 bg-transparent text-emerald-700 dark:border-emerald-700/70 dark:text-emerald-400';
    } else if (normalized === 'fail') {
      colorClass =
        'border-rose-300/80 bg-transparent text-rose-700 dark:border-rose-700/70 dark:text-rose-400';
    } else if (normalized === 'pending') {
      colorClass =
        'border-amber-300/80 bg-transparent text-amber-700 dark:border-amber-700/70 dark:text-amber-400';
    }
  } else if (variant === 'host') {
    if (normalized === 'infected') {
      colorClass =
        'border-amber-300/80 bg-transparent text-amber-800 dark:border-amber-700/70 dark:text-amber-300';
    } else if (normalized === 'healthy') {
      colorClass =
        'border-emerald-300/80 bg-transparent text-emerald-700 dark:border-emerald-700/70 dark:text-emerald-400';
    }
  }

  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium capitalize tracking-wide ${colorClass}`}
    >
      {normalized}
    </span>
  );
}
