import { useState } from 'react';
import { ExternalLink, Menu, X } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { BrandMark } from '../components/BrandMark';
import { ThemeToggle } from '../components/ThemeToggle';
import { API_DOCS_URL } from '../lib/api';

export function LandingLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors ${
      isActive
        ? 'text-[var(--text-primary)]'
        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg-surface)]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <BrandMark to="/" />

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-7 md:flex" aria-label="Primary">
            <NavLink to="/" end className={navLinkClass}>
              Overview
            </NavLink>
            <NavLink to="/about" className={navLinkClass}>
              Methodology
            </NavLink>
            <a
              href={API_DOCS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
            >
              API Docs
              <ExternalLink size={13} />
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              to="/app"
              className="hidden rounded-md bg-[var(--accent)] px-3.5 py-2 text-sm font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] sm:inline-flex"
            >
              Open Explorer
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] text-[var(--text-secondary)] md:hidden"
            >
              {mobileMenuOpen ? <X size={16} /> : <Menu size={16} />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen ? (
          <div className="border-t border-[var(--border)] bg-[var(--bg-surface)] px-4 py-4 md:hidden">
            <nav className="flex flex-col gap-3" aria-label="Mobile navigation">
              <NavLink
                to="/"
                end
                onClick={() => setMobileMenuOpen(false)}
                className={navLinkClass}
              >
                Overview
              </NavLink>
              <NavLink
                to="/about"
                onClick={() => setMobileMenuOpen(false)}
                className={navLinkClass}
              >
                Methodology
              </NavLink>
              <a
                href={API_DOCS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm font-medium text-[var(--text-secondary)]"
              >
                API Docs
                <ExternalLink size={13} />
              </a>
              <Link
                to="/app"
                onClick={() => setMobileMenuOpen(false)}
                className="mt-1 inline-flex w-full items-center justify-center rounded-md bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-ink)]"
              >
                Open Explorer
              </Link>
            </nav>
          </div>
        ) : null}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--bg-surface)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="space-y-1">
            <p className="font-medium text-[var(--text-secondary)]">
              ZimGENE — Agricultural Pathogen Genomics Reference Prototype
            </p>
            <p>
              Independent student research project. Not affiliated with or endorsed by any government body. Reference sequence records are sourced from NCBI GenBank.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-[var(--text-secondary)]">
            <Link to="/app" className="hover:text-[var(--text-primary)]">
              Explorer
            </Link>
            <Link to="/about" className="hover:text-[var(--text-primary)]">
              Methodology
            </Link>
            <a
              href={API_DOCS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[var(--text-primary)]"
            >
              Swagger API
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
