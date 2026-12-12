import { useMemo, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { StatusBadge } from '../../components/StatusBadge';
import { useDatabase } from '../../context/DatabaseContext';
import { useAppExplorerContext } from '../../layouts/AppLayout';
import { getPathogenShortCode } from '../../lib/pathogenTheme';

export function QcPage() {
  const { status, qcRecords, pathogens } = useDatabase();
  const { openSequenceDrawer } = useAppExplorerContext();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [pathogenFilter, setPathogenFilter] = useState('');
  const [contaminationFilter, setContaminationFilter] = useState<'all' | 'clean' | 'flagged'>('all');

  const summary = useMemo(() => {
    const total = qcRecords.length;
    const pass = qcRecords.filter((q) => q.qc_status === 'pass').length;
    const pending = qcRecords.filter((q) => q.qc_status === 'pending').length;
    const fail = qcRecords.filter((q) => q.qc_status === 'fail').length;
    const flagged = qcRecords.filter((q) => q.contamination_flag).length;
    const coverages = qcRecords
      .map((q) => q.coverage)
      .filter((c): c is number => c !== null);
    const avgCoverage =
      coverages.length > 0
        ? Math.round((coverages.reduce((a, b) => a + b, 0) / coverages.length) * 10) / 10
        : null;

    return { total, pass, pending, fail, flagged, avgCoverage };
  }, [qcRecords]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return qcRecords.filter((row) => {
      if (statusFilter && row.qc_status !== statusFilter) return false;
      if (pathogenFilter && row.pathogen_name !== pathogenFilter) return false;
      if (contaminationFilter === 'clean' && row.contamination_flag) return false;
      if (contaminationFilter === 'flagged' && !row.contamination_flag) return false;
      if (q) {
        const hay = [
          row.ncbi_accession,
          row.pathogen_name,
          row.species_name,
          row.qc_notes,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [qcRecords, search, statusFilter, pathogenFilter, contaminationFilter]);

  const hasFilters = Boolean(
    search || statusFilter || pathogenFilter || contaminationFilter !== 'all'
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Quality Control Ledger
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Review records from the <code className="font-mono text-xs">qc</code> table joined to ingested sequences. Click any row to inspect the sequence.
        </p>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-3.5">
          <div className="text-[11px] text-[var(--text-muted)]">Total QC Records</div>
          <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-[var(--text-primary)]">
            {status === 'ready' ? summary.total : '—'}
          </div>
        </div>
        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-3.5">
          <div className="text-[11px] text-[var(--text-muted)]">Passed</div>
          <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-[var(--text-primary)]">
            {status === 'ready' ? summary.pass : '—'}
          </div>
        </div>
        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-3.5">
          <div className="text-[11px] text-[var(--text-muted)]">Pending</div>
          <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-[var(--text-primary)]">
            {status === 'ready' ? summary.pending : '—'}
          </div>
        </div>
        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-3.5">
          <div className="text-[11px] text-[var(--text-muted)]">Failed</div>
          <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-[var(--text-primary)]">
            {status === 'ready' ? summary.fail : '—'}
          </div>
        </div>
        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-3.5">
          <div className="text-[11px] text-[var(--text-muted)]">Contamination Flagged</div>
          <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-[var(--text-primary)]">
            {status === 'ready' ? summary.flagged : '—'}
          </div>
        </div>
        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-3.5">
          <div className="text-[11px] text-[var(--text-muted)]">Mean Coverage</div>
          <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-[var(--text-primary)]">
            {status === 'ready' && summary.avgCoverage !== null
              ? `${summary.avgCoverage}%`
              : '—'}
          </div>
        </div>
      </div>

      {/* Methodology note */}
      <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-3 text-xs text-[var(--text-secondary)]">
        <strong className="font-medium text-[var(--text-primary)]">QC note:</strong> Current QC records mark NCBI GenBank accessions as pre-validated; independent read-level coverage analysis is not performed in this prototype stage.
      </div>

      {/* Filters */}
      <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search accession, pathogen, notes..."
              aria-label="Search QC records"
              className="h-9 w-full rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by QC status"
            className="h-9 rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="">All QC statuses</option>
            <option value="pass">Pass</option>
            <option value="pending">Pending</option>
            <option value="fail">Fail</option>
          </select>

          <select
            value={pathogenFilter}
            onChange={(e) => setPathogenFilter(e.target.value)}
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

          <select
            value={contaminationFilter}
            onChange={(e) =>
              setContaminationFilter(e.target.value as 'all' | 'clean' | 'flagged')
            }
            aria-label="Filter by contamination flag"
            className="h-9 rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="all">All contamination states</option>
            <option value="clean">Clean only</option>
            <option value="flagged">Flagged only</option>
          </select>
        </div>

        {hasFilters ? (
          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="text-[var(--text-secondary)]">
              Showing {filtered.length} of {qcRecords.length} QC records
            </span>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('');
                setPathogenFilter('');
                setContaminationFilter('all');
              }}
              className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline"
            >
              <RotateCcw size={12} />
              Reset filters
            </button>
          </div>
        ) : null}
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--bg-surface)]">
        <table className="w-full min-w-[740px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text-muted)]">
              <th className="px-4 py-2.5 font-medium">Accession</th>
              <th className="px-4 py-2.5 font-medium">Pathogen</th>
              <th className="px-4 py-2.5 font-medium">Status</th>
              <th className="px-4 py-2.5 text-right font-medium">Coverage</th>
              <th className="px-4 py-2.5 font-medium">Contamination</th>
              <th className="px-4 py-2.5 font-medium">Reviewed</th>
              <th className="px-4 py-2.5 font-medium">Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {status === 'loading' ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-[var(--text-muted)]">
                  Loading QC records...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-[var(--text-muted)]">
                  No QC records match the current filters.
                </td>
              </tr>
            ) : (
              filtered.map((row) => (
                <tr
                  key={row.qc_id}
                  onClick={() => openSequenceDrawer(row.sequence_id)}
                  className="cursor-pointer transition-colors hover:bg-[var(--bg-subtle)]"
                >
                  <td className="px-4 py-3 font-mono font-semibold text-[var(--accent)] whitespace-nowrap">
                    {row.ncbi_accession}
                  </td>
                  <td className="px-4 py-3">
                    {row.pathogen_name ? (
                      <>
                        <div className="italic text-[var(--text-primary)]">
                          {row.pathogen_name}
                        </div>
                        <div className="font-mono text-[11px] text-[var(--text-muted)]">
                          {getPathogenShortCode(row.pathogen_name)}
                        </div>
                      </>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge value={row.qc_status} variant="qc" />
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[var(--text-primary)]">
                    {row.coverage !== null ? `${row.coverage}%` : '—'}
                  </td>
                  <td className="px-4 py-3 font-mono text-[var(--text-secondary)]">
                    {row.contamination_flag ? 'Flagged' : 'Clean'}
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-[var(--text-secondary)]">
                    {row.reviewed_at ? row.reviewed_at.slice(0, 10) : '—'}
                  </td>
                  <td className="max-w-xs truncate px-4 py-3 text-[var(--text-secondary)]">
                    {row.qc_notes ?? '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
