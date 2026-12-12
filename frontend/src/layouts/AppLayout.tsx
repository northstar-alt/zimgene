import { useCallback, useState, type FormEvent } from 'react';
import { ExternalLink, Menu, RotateCw, Search, X } from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate, useOutletContext } from 'react-router-dom';
import { BrandMark } from '../components/BrandMark';
import { ConnectionBanner } from '../components/ConnectionBanner';
import { SequenceDetailDrawer } from '../components/SequenceDetailDrawer';
import { ThemeToggle } from '../components/ThemeToggle';
import { useDatabase } from '../context/DatabaseContext';
import { API_DOCS_URL } from '../lib/api';

export interface AppOutletContext {
  openSequenceDrawer: (sequenceId: number) => void;
  closeSequenceDrawer: () => void;
  selectedSequenceId: number | null;
}

export function useAppExplorerContext(): AppOutletContext {
  return useOutletContext<AppOutletContext>();
}

export function AppLayout() {
  const { status, stats, refresh } = useDatabase();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');
  const [selectedSequenceId, setSelectedSequenceId] = useState<number | null>(null);

  const openSequenceDrawer = useCallback((sequenceId: number) => {
    setSelectedSequenceId(sequenceId);
  }, []);

  const closeSequenceDrawer = useCallback(() => {
    setSelectedSequenceId(null);
  }, []);

  const handleGlobalSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = quickSearch.trim();
    if (!trimmed) {
      navigate('/app/sequences');
      return;
    }
    navigate(`/app/sequences?q=${encodeURIComponent(trimmed)}`);
    setSidebarOpen(false);
  };

  const navItems = [
    { to: '/app', label: 'Dashboard', end: true, count: null },
    { to: '/app/sequences', label: 'Sequences', end: false, count: stats.counts.sequences },
    { to: '/app/organisms', label: 'Specimens', end: false, count: stats.counts.organisms },
    {
      to: '/app/catalog',
      label: 'Taxa Catalog',
      end: false,
      count: stats.counts.pathogens + stats.counts.species,
    },
    { to: '/app/sites', label: 'Collection Sites', end: false, count: stats.counts.collection_sites },
    { to: '/app/qc', label: 'Quality Control', end: false, count: stats.counts.qc },
  ];

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center justify-between rounded-md px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-[var(--bg-subtle)] text-[var(--accent)]'
        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
    }`;

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between">
      <div className="space-y-6">
        <div className="flex h-14 items-center justify-between border-b border-[var(--border)] px-4">
          <BrandMark to="/" subtitle="Explorer" />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--border)] text-[var(--text-secondary)] lg:hidden"
          >
            <X size={15} />
          </button>
        </div>

        <nav className="space-y-1 px-3" aria-label="Database sections">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={navLinkClass}
            >
              <span>{item.label}</span>
              {item.count !== null && status === 'ready' ? (
                <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                  {item.count}
                </span>
              ) : null}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="border-t border-[var(--border)] px-3 py-4 space-y-1 text-xs">
        <Link
          to="/about"
          onClick={() => setSidebarOpen(false)}
          className="block rounded-md px-3 py-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
        >
          Methodology
        </Link>
        <a
          href={API_DOCS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between rounded-md px-3 py-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
        >
          <span>API Docs</span>
          <ExternalLink size={12} />
        </a>
        <Link
          to="/"
          onClick={() => setSidebarOpen(false)}
          className="block rounded-md px-3 py-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
        >
          Back to Home
        </Link>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop persistent sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-[var(--border)] bg-[var(--bg-surface)] lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      {/* Mobile slide-over sidebar */}
      {sidebarOpen ? (
        <div
          className="fixed inset-0 z-40 flex bg-slate-950/45 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        >
          <aside
            className="h-full w-64 border-r border-[var(--border)] bg-[var(--bg-surface)]"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      {/* Main workspace column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--bg-surface)] px-4 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation sidebar"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[var(--border)] text-[var(--text-secondary)] lg:hidden"
            >
              <Menu size={16} />
            </button>

            <form onSubmit={handleGlobalSearch} className="relative w-full max-w-md">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
              />
              <input
                type="search"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Search accession, pathogen, or host..."
                aria-label="Global sequence search"
                className="h-8 w-full rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </form>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <div className="hidden items-center gap-1.5 text-xs text-[var(--text-muted)] sm:flex">
              <span
                className={`h-2 w-2 rounded-full ${
                  status === 'ready'
                    ? 'bg-emerald-500'
                    : status === 'loading'
                    ? 'bg-amber-500 animate-pulse'
                    : 'bg-rose-500'
                }`}
              />
              <span>
                {status === 'ready'
                  ? 'API Connected'
                  : status === 'loading'
                  ? 'Syncing'
                  : 'Offline'}
              </span>
            </div>

            <button
              type="button"
              onClick={refresh}
              disabled={status === 'loading'}
              aria-label="Refresh database records"
              title="Refresh data"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:opacity-50"
            >
              <RotateCw size={13} className={status === 'loading' ? 'animate-spin' : ''} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <ThemeToggle />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
          <ConnectionBanner />
          <Outlet
            context={{
              openSequenceDrawer,
              closeSequenceDrawer,
              selectedSequenceId,
            }}
          />
        </main>
      </div>

      <SequenceDetailDrawer
        sequenceId={selectedSequenceId}
        onClose={closeSequenceDrawer}
      />
    </div>
  );
}
