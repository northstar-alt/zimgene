import { useState } from 'react';
import { ArrowUpRight, ExternalLink, Menu, X } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { BrandMark } from '../components/BrandMark';
import { ThemeToggle } from '../components/ThemeToggle';
import { API_DOCS_URL } from '../lib/api';

export function LandingLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-[var(--bg-fill)] text-[var(--text-primary)]'
        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-fill)] hover:text-[var(--text-primary)]'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <header className="sticky top-0 z-30 bg-[var(--bg-surface-translucent)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <BrandMark to="/" />

          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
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
              className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-fill)] hover:text-[var(--text-primary)]"
            >
              API Docs
              <ExternalLink size={13} />
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              to="/app"
              className="luma-btn-primary hidden items-center gap-1.5 px-4 py-2 text-xs font-semibold sm:inline-flex"
            >
              Open Explorer
              <ArrowUpRight size={14} />
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-fill)] text-[var(--text-secondary)] md:hidden"
            >
              {mobileMenuOpen ? <X size={16} /> : <Menu size={16} />}
            </button>
          </div>
        </div>

        {mobileMenuOpen ? (
          <div className="border-t border-[var(--divider)] bg-[var(--bg-canvas)] px-4 py-4 md:hidden">
            <nav className="flex flex-col gap-2" aria-label="Mobile navigation">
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
                className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium text-[var(--text-secondary)]"
              >
                API Docs
                <ExternalLink size={13} />
              </a>
              <Link
                to="/app"
                onClick={() => setMobileMenuOpen(false)}
                className="luma-btn-primary mt-1 inline-flex w-full items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold"
              >
                Open Explorer
                <ArrowUpRight size={14} />
              </Link>
            </nav>
          </div>
        ) : null}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-[var(--divider)]">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
            <div className="space-y-2.5 md:col-span-6">
              <BrandMark to="/" />
              <p className="max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
                Independent student bioinformatics prototype curating agricultural livestock and crop pathogen reference genomes from NCBI GenBank. Not affiliated with or endorsed by any government body.
              </p>
            </div>

            <div className="space-y-2.5 text-xs md:col-span-3">
              <div className="font-medium text-[var(--text-primary)]">Explorer</div>
              <ul className="space-y-2 text-[var(--text-secondary)]">
                <li>
                  <Link to="/app" className="hover:text-[var(--text-primary)]">
                    Dashboard
                  </Link>
                </li>
                <li>
                  <Link to="/app/sequences" className="hover:text-[var(--text-primary)]">
                    Reference Sequences
                  </Link>
                </li>
                <li>
                  <Link to="/app/organisms" className="hover:text-[var(--text-primary)]">
                    Surveillance Specimens
                  </Link>
                </li>
                <li>
                  <Link to="/app/sites" className="hover:text-[var(--text-primary)]">
                    Collection Sites
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5 text-xs md:col-span-3">
              <div className="font-medium text-[var(--text-primary)]">Documentation</div>
              <ul className="space-y-2 text-[var(--text-secondary)]">
                <li>
                  <Link to="/about" className="hover:text-[var(--text-primary)]">
                    Methodology &amp; Schema
                  </Link>
                </li>
                <li>
                  <Link to="/app/catalog" className="hover:text-[var(--text-primary)]">
                    Taxa Catalog
                  </Link>
                </li>
                <li>
                  <Link to="/app/qc" className="hover:text-[var(--text-primary)]">
                    Quality Control Ledger
                  </Link>
                </li>
                <li>
                  <a
                    href={API_DOCS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                  >
                    Swagger REST API
                    <ExternalLink size={11} />
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
