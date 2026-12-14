import { Link } from 'react-router-dom';

interface BrandMarkProps {
  to?: string;
  subtitle?: string;
}

export function BrandMark({ to = '/', subtitle }: BrandMarkProps) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-2.5 text-[var(--text-primary)] no-underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-sm"
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0 text-[var(--accent)]"
      >
        <path
          d="M4 7h16M4 12h10M4 17h14"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="18" cy="12" r="2" fill="currentColor" />
      </svg>
      <span className="flex items-baseline gap-2">
        <span className="text-[17px] font-bold tracking-tight text-[var(--text-primary)]">
          ZimGENE
        </span>
        {subtitle ? (
          <span className="text-xs font-medium text-[var(--text-muted)]">
            {subtitle}
          </span>
        ) : null}
      </span>
    </Link>
  );
}
