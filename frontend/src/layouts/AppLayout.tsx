import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Bug,
  Dna,
  ExternalLink,
  FileText,
  LayoutDashboard,
  MapPin,
  Menu,
  RotateCw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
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
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const openSequenceDrawer = useCallback((sequenceId: number) => {
    setSelectedSequenceId(sequenceId);
  }, []);

  const closeSequenceDrawer = useCallback(() => {
    setSelectedSequenceId(null);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      searchInputRef.current?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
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
    { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true, count: null },
    { to: '/app/sequences', label: 'Sequences', icon: Dna, end: false, count: stats.counts.sequences },
    { to: '/app/organisms', label: 'Specimens', icon: Bug, end: false, count: stats.counts.organisms },
    {
      to: '/app/catalog',
      label: 'Taxa Catalog',
      icon: BookOpen,
      end: false,
      count: stats.counts.pathogens + stats.counts.species,
    },
    { to: '/app/sites', label: 'Collection Sites', icon: MapPin, end: false, count: stats.counts.collection_sites },
    { to: '/app/qc', label: 'Quality Control', icon: ShieldCheck, end: false, count: stats.counts.qc },
  ];

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `group flex items-center justify-between rounded-xl px-3 py-2 text-[13.5px] transition-colors ${
      isActive
        ? 'bg-[var(--bg-fill-active)] font-semibold text-[var(--text-primary)]'
        : 'font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-fill)] hover:text-[var(--text-primary)]'
    }`;

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between py-4">
      <div className="space-y-6">
        <div className="flex h-10 items-center justify-between px-5">
          <BrandMark to="/" subtitle="Explorer" />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-fill)] lg:hidden"
          >
            <X size={16} />
          </button>
        </div>

        <nav className="space-y-1 px-3" aria-label="Database sections">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={navLinkClass}
              >
                {({ isActive }) => (
                  <>
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Icon
                        size={16}
                        strokeWidth={isActive ? 2 : 1.75}
                        className={
                          isActive
                            ? 'shrink-0 text-[var(--text-primary)]'
                            : 'shrink-0 text-[var(--text-muted)] transition-colors group-hover:text-[var(--text-primary)]'
                        }
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.count !== null && status === 'ready' ? (
                      <span className="ml-2 font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                        {item.count}
                      </span>
                    ) : null}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="space-y-0.5 border-t border-[var(--divider)] px-3 pt-4 text-[13px]">
        <Link
          to="/about"
          onClick={() => setSidebarOpen(false)}
          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-fill)] hover:text-[var(--text-primary)]"
        >
          <FileText size={15} className="text-[var(--text-muted)]" />
          <span>Methodology</span>
        </Link>
        <a
          href={API_DOCS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-fill)] hover:text-[var(--text-primary)]"
        >
          <ExternalLink size={15} className="text-[var(--text-muted)]" />
          <span>API Docs</span>
        </a>
        <Link
          to="/"
          onClick={() => setSidebarOpen(false)}
          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-fill)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft size={15} className="text-[var(--text-muted)]" />
          <span>Back to Home</span>
        </Link>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop persistent sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-[var(--divider)] lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      {/* Mobile slide-over sidebar */}
      {sidebarOpen ? (
        <div
          className="fixed inset-0 z-40 flex bg-black/50 backdrop-blur-[2px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
        >
          <aside
            className="h-full w-64 bg-[var(--bg-elevated)]"
            style={{ boxShadow: 'var(--shadow-luma-lg)' }}
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      {/* Main workspace column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 bg-[var(--bg-surface-translucent)] px-4 backdrop-blur-md sm:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation sidebar"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--bg-fill)] text-[var(--text-secondary)] hover:bg-[var(--bg-fill-hover)] lg:hidden"
            >
              <Menu size={16} />
            </button>

            <form onSubmit={handleGlobalSearch} className="relative w-full max-w-md">
              <Search
                size={14}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
              />
              <input
                ref={searchInputRef}
                type="search"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Search accession, pathogen, or host..."
                aria-label="Global sequence search"
                className="luma-input h-9 w-full rounded-full pl-9 pr-4 text-xs placeholder:text-[var(--text-muted)]"
              />
            </form>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={refresh}
              disabled={status === 'loading'}
              aria-label="Refresh database records"
              title="Refresh data"
              className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-fill)] hover:text-[var(--text-primary)] disabled:opacity-50"
            >
              <RotateCw size={13} className={status === 'loading' ? 'animate-spin' : ''} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <ThemeToggle />
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-12 pt-3 sm:px-8">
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
