interface StatusBadgeProps {
  value: string | null | undefined;
  variant?: 'qc' | 'host' | 'neutral';
}

export function StatusBadge({ value, variant = 'neutral' }: StatusBadgeProps) {
  const normalized = (value ?? 'unknown').toLowerCase();

  let toneClass = 'text-[var(--text-secondary)] bg-[var(--bg-fill)]';

  if (variant === 'qc') {
    if (normalized === 'pass') {
      toneClass = 'text-emerald-700 dark:text-emerald-400 bg-emerald-500/[0.08]';
    } else if (normalized === 'fail') {
      toneClass = 'text-rose-700 dark:text-rose-400 bg-rose-500/[0.09]';
    } else if (normalized === 'pending') {
      toneClass = 'text-amber-700 dark:text-amber-300 bg-amber-500/[0.09]';
    }
  } else if (variant === 'host') {
    if (normalized === 'infected' || normalized === 'suspected') {
      toneClass = 'text-amber-800 dark:text-amber-300 bg-amber-500/[0.09]';
    } else if (normalized === 'healthy') {
      toneClass = 'text-emerald-700 dark:text-emerald-400 bg-emerald-500/[0.08]';
    }
  }

  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium capitalize ${toneClass}`}
    >
      {normalized}
    </span>
  );
}
