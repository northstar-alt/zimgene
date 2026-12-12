import { useMemo, useState } from 'react';
import { ArrowRight, Download, RotateCcw, Search, X } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { StatusBadge } from '../../components/StatusBadge';
import { useDatabase } from '../../context/DatabaseContext';
import { exportRowsToCsv } from '../../lib/genbank';
import { getPathogenShortCode } from '../../lib/pathogenTheme';
import type { EnrichedOrganism } from '../../types/api';

export function OrganismsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { status, organisms, species, pathogens } = useDatabase();
  const [selectedOrganism, setSelectedOrganism] = useState<EnrichedOrganism | null>(null);

  const q = searchParams.get('q') ?? '';
  const hostStatusFilter = searchParams.get('status') ?? '';
  const speciesFilter = searchParams.get('species') ?? '';
  const pathogenFilter = searchParams.get('pathogen') ?? '';
  const specimenTypeFilter = searchParams.get('specimenType') ?? '';
  const provinceFilter = searchParams.get('province') ?? '';

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value) next.delete(key);
    else next.set(key, value);
    setSearchParams(next, { replace: true });
  };

  const resetFilters = () => {
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const specimenTypes = useMemo(() => {
    const set = new Set<string>();
    organisms.forEach((o) => {
      if (o.specimen_type) set.add(o.specimen_type);
    });
    return Array.from(set).sort();
  }, [organisms]);

  const provinces = useMemo(() => {
    const set = new Set<string>();
    organisms.forEach((o) => {
      if (o.province) set.add(o.province);
    });
    return Array.from(set).sort();
  }, [organisms]);

  const filtered = useMemo(() => {
    const qLower = q.trim().toLowerCase();
    return organisms.filter((o) => {
      if (hostStatusFilter && o.host_status !== hostStatusFilter) return false;
      if (speciesFilter && o.species_name !== speciesFilter) return false;
      if (pathogenFilter && o.pathogen_name !== pathogenFilter) return false;
      if (specimenTypeFilter && o.specimen_type !== specimenTypeFilter) return false;
      if (provinceFilter && o.province !== provinceFilter) return false;
      if (qLower) {
        const hay = [
          o.species_name,
          o.species_common_name,
          o.pathogen_name,
          o.specimen_type,
          o.host_status,
          o.province,
          o.site_name,
          o.notes,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });
  }, [
    organisms,
    q,
    hostStatusFilter,
    speciesFilter,
    pathogenFilter,
    specimenTypeFilter,
    provinceFilter,
  ]);

  const hasFilters = Boolean(
    q || hostStatusFilter || speciesFilter || pathogenFilter || specimenTypeFilter || provinceFilter
  );

  const handleExportCsv = () => {
    exportRowsToCsv(
      'zimgene-specimens.csv',
      [
        { header: 'organism_id', accessor: (r: EnrichedOrganism) => r.organism_id },
        { header: 'species_name', accessor: (r: EnrichedOrganism) => r.species_name },
        { header: 'species_category', accessor: (r: EnrichedOrganism) => r.species_category },
        { header: 'pathogen_name', accessor: (r: EnrichedOrganism) => r.pathogen_name ?? '' },
        { header: 'host_status', accessor: (r: EnrichedOrganism) => r.host_status },
        { header: 'specimen_type', accessor: (r: EnrichedOrganism) => r.specimen_type ?? '' },
        { header: 'collection_date', accessor: (r: EnrichedOrganism) => r.collection_date ?? '' },
        { header: 'province', accessor: (r: EnrichedOrganism) => r.province ?? '' },
        { header: 'site_name', accessor: (r: EnrichedOrganism) => r.site_name ?? '' },
        { header: 'notes', accessor: (r: EnrichedOrganism) => r.notes ?? '' },
      ],
      filtered
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Specimen &amp; Surveillance Records
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Individual host specimen entries tracked in the <code className="font-mono text-xs">organism</code> table.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filtered.length === 0}
          className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40"
        >
          <Download size={14} />
          Export CSV ({filtered.length})
        </button>
      </div>

      {/* Honest provenance distinction notice */}
      <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-3 text-xs text-[var(--text-secondary)]">
        <strong className="font-medium text-[var(--text-primary)]">Scope note:</strong> These specimen records represent local surveillance host-pathogen metadata. Nucleotide sequences in the Sequences explorer are global NCBI GenBank reference records rather than direct sequencing output from these specimens.
      </div>

      {/* Filters */}
      <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-4 space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              type="search"
              value={q}
              onChange={(e) => updateParam('q', e.target.value)}
              placeholder="Search species, pathogen, specimen, notes..."
              aria-label="Search specimens"
              className="h-9 w-full rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <select
            value={hostStatusFilter}
            onChange={(e) => updateParam('status', e.target.value)}
            aria-label="Filter by host status"
            className="h-9 w-full min-w-0 truncate rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="">All host statuses</option>
            <option value="infected">Infected</option>
            <option value="healthy">Healthy</option>
            <option value="suspected">Suspected</option>
            <option value="unknown">Unknown</option>
          </select>

          <select
            value={speciesFilter}
            onChange={(e) => updateParam('species', e.target.value)}
            aria-label="Filter by host species"
            className="h-9 w-full min-w-0 truncate rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="">All host species</option>
            {species.map((s) => (
              <option key={s.species_id} value={s.scientific_name}>
                {s.common_name ? `${s.common_name} (${s.scientific_name})` : s.scientific_name}
              </option>
            ))}
          </select>

          <select
            value={pathogenFilter}
            onChange={(e) => updateParam('pathogen', e.target.value)}
            aria-label="Filter by pathogen"
            className="h-9 w-full min-w-0 truncate rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="">All pathogens</option>
            {pathogens.map((p) => (
              <option key={p.pathogen_id} value={p.scientific_name}>
                {p.scientific_name}
              </option>
            ))}
          </select>
        </div>

        {(specimenTypes.length > 0 || provinces.length > 0 || hasFilters) && (
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {specimenTypes.length > 0 ? (
              <select
                value={specimenTypeFilter}
                onChange={(e) => updateParam('specimenType', e.target.value)}
                aria-label="Filter by specimen type"
                className="h-8 rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              >
                <option value="">All specimen types</option>
                {specimenTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            ) : null}

            {provinces.length > 0 ? (
              <select
                value={provinceFilter}
                onChange={(e) => updateParam('province', e.target.value)}
                aria-label="Filter by province"
                className="h-8 rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              >
                <option value="">All provinces</option>
                {provinces.map((prov) => (
                  <option key={prov} value={prov}>
                    {prov}
                  </option>
                ))}
              </select>
            ) : null}

            {hasFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
              >
                <RotateCcw size={12} />
                Reset filters
              </button>
            ) : null}
          </div>
        )}
      </div>

      <div className="text-xs tabular-nums text-[var(--text-secondary)]">
        {status === 'ready'
          ? `Showing ${filtered.length} of ${organisms.length} specimen records`
          : 'Loading specimen records...'}
      </div>

      <div className="overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--bg-surface)]">
        <table className="w-full min-w-[700px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text-muted)]">
              <th className="px-4 py-2.5 font-medium">ID</th>
              <th className="px-4 py-2.5 font-medium">Host Species</th>
              <th className="px-4 py-2.5 font-medium">Associated Pathogen</th>
              <th className="px-4 py-2.5 font-medium">Status</th>
              <th className="px-4 py-2.5 font-medium">Specimen Type</th>
              <th className="px-4 py-2.5 font-medium">Collected</th>
              <th className="px-4 py-2.5 font-medium">Location</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {status === 'loading' ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-[var(--text-muted)]">
                  Loading specimens...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-[var(--text-muted)]">
                  No specimen records match the current filters.
                </td>
              </tr>
            ) : (
              filtered.map((org) => (
                <tr
                  key={org.organism_id}
                  onClick={() => setSelectedOrganism(org)}
                  className="cursor-pointer transition-colors hover:bg-[var(--bg-subtle)]"
                >
                  <td className="px-4 py-3 font-mono tabular-nums text-[var(--text-muted)]">
                    #{org.organism_id}
                  </td>
                  <td className="px-4 py-3">
                    <div className="italic text-[var(--text-primary)]">{org.species_name}</div>
                    {org.species_common_name ? (
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {org.species_common_name}
                      </div>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    {org.pathogen_name ? (
                      <>
                        <div className="italic text-[var(--text-primary)]">
                          {org.pathogen_name}
                        </div>
                        <div className="font-mono text-[11px] text-[var(--text-muted)]">
                          {getPathogenShortCode(org.pathogen_name)}
                        </div>
                      </>
                    ) : (
                      <span className="text-[var(--text-muted)]">None (healthy)</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge value={org.host_status} variant="host" />
                  </td>
                  <td className="px-4 py-3 capitalize text-[var(--text-secondary)]">
                    {org.specimen_type ?? '—'}
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-[var(--text-secondary)]">
                    {org.collection_date ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-[var(--text-secondary)]">
                    {org.province ?? org.site_name ?? '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Specimen Detail Drawer */}
      {selectedOrganism ? (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/45"
          onClick={() => setSelectedOrganism(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="specimen-drawer-title"
        >
          <div
            className="flex h-full w-full max-w-md flex-col border-l border-[var(--border)] bg-[var(--bg-surface)] shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <div>
                <h2
                  id="specimen-drawer-title"
                  className="font-mono text-base font-semibold text-[var(--text-primary)]"
                >
                  Specimen #{selectedOrganism.organism_id}
                </h2>
                <p className="text-xs italic text-[var(--text-secondary)]">
                  {selectedOrganism.species_name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrganism(null)}
                aria-label="Close specimen detail"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
              <dl className="space-y-2.5">
                <div className="flex justify-between border-b border-[var(--border)] pb-2">
                  <dt className="text-[var(--text-muted)]">Host Status</dt>
                  <dd>
                    <StatusBadge value={selectedOrganism.host_status} variant="host" />
                  </dd>
                </div>
                <div className="flex justify-between border-b border-[var(--border)] pb-2">
                  <dt className="text-[var(--text-muted)]">Host Species</dt>
                  <dd className="italic text-[var(--text-primary)]">
                    {selectedOrganism.species_name}
                  </dd>
                </div>
                <div className="flex justify-between border-b border-[var(--border)] pb-2">
                  <dt className="text-[var(--text-muted)]">Pathogen</dt>
                  <dd className="italic text-[var(--text-primary)]">
                    {selectedOrganism.pathogen_name ?? 'None'}
                  </dd>
                </div>
                <div className="flex justify-between border-b border-[var(--border)] pb-2">
                  <dt className="text-[var(--text-muted)]">Specimen Type</dt>
                  <dd className="capitalize text-[var(--text-primary)]">
                    {selectedOrganism.specimen_type ?? '—'}
                  </dd>
                </div>
                <div className="flex justify-between border-b border-[var(--border)] pb-2">
                  <dt className="text-[var(--text-muted)]">Collection Date</dt>
                  <dd className="font-mono tabular-nums text-[var(--text-primary)]">
                    {selectedOrganism.collection_date ?? '—'}
                  </dd>
                </div>
                <div className="flex justify-between border-b border-[var(--border)] pb-2">
                  <dt className="text-[var(--text-muted)]">Site / Province</dt>
                  <dd className="text-[var(--text-primary)]">
                    {selectedOrganism.site_name
                      ? `${selectedOrganism.site_name}${selectedOrganism.province ? ` (${selectedOrganism.province})` : ''}`
                      : selectedOrganism.province ?? 'Not linked in API payload'}
                  </dd>
                </div>
              </dl>

              {selectedOrganism.notes ? (
                <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-3 space-y-1">
                  <div className="font-medium text-[var(--text-primary)]">Notes</div>
                  <p className="leading-relaxed text-[var(--text-secondary)]">
                    {selectedOrganism.notes}
                  </p>
                </div>
              ) : null}

              {selectedOrganism.pathogen_name ? (
                <Link
                  to={`/app/sequences?pathogen=${encodeURIComponent(selectedOrganism.pathogen_name)}`}
                  onClick={() => setSelectedOrganism(null)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
                >
                  Browse {getPathogenShortCode(selectedOrganism.pathogen_name)} reference sequences
                  <ArrowRight size={14} />
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
