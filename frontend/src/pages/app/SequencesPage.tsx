import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Download, ExternalLink, RotateCcw, Search, X } from 'lucide-react';
import { useParams, useSearchParams } from 'react-router-dom';
import { StatusBadge } from '../../components/StatusBadge';
import { useDatabase } from '../../context/DatabaseContext';
import { useAppExplorerContext } from '../../layouts/AppLayout';
import { exportRowsToCsv } from '../../lib/genbank';
import { getPathogenShortCode } from '../../lib/pathogenTheme';
import type { EnrichedSequence } from '../../types/api';

type SortKey = 'ncbi_accession' | 'pathogen_name' | 'sequence_length' | 'gc_content' | 'retrieved_at';

export function SequencesPage() {
  const { id: routeIdParam } = useParams<{ id?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { status, sequences, pathogens } = useDatabase();
  const { openSequenceDrawer } = useAppExplorerContext();

  // Read filters from URL
  const q = searchParams.get('q') ?? '';
  const pathogenFilter = searchParams.get('pathogen') ?? '';
  const categoryFilter = searchParams.get('category') ?? '';
  const scaleFilter = searchParams.get('scale') ?? 'all';
  const typeFilter = searchParams.get('type') ?? '';
  const qcFilter = searchParams.get('qc') ?? '';
  const minLen = searchParams.get('minLen') ?? '';
  const maxLen = searchParams.get('maxLen') ?? '';
  const minGc = searchParams.get('minGc') ?? '';
  const maxGc = searchParams.get('maxGc') ?? '';
  const sortBy = (searchParams.get('sort') as SortKey) || 'sequence_length';
  const sortDir = searchParams.get('dir') === 'asc' ? 'asc' : 'desc';
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);
  const pageSize = Number(searchParams.get('pageSize') ?? '15') || 15;

  const [showRanges, setShowRanges] = useState(
    Boolean(minLen || maxLen || minGc || maxGc)
  );

  // Automatically open detail drawer if /app/sequences/:id is visited directly
  useEffect(() => {
    if (!routeIdParam) return;
    const numericId = Number(routeIdParam);
    if (Number.isInteger(numericId) && numericId > 0) {
      openSequenceDrawer(numericId);
    }
  }, [routeIdParam, openSequenceDrawer]);

  const updateParam = (key: string, value: string, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    if (resetPage && key !== 'page') {
      next.delete('page');
    }
    setSearchParams(next, { replace: true });
  };

  const resetAllFilters = () => {
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const sequenceTypes = useMemo(() => {
    const set = new Set<string>();
    sequences.forEach((s) => {
      if (s.sequence_type) set.add(s.sequence_type);
    });
    return Array.from(set).sort();
  }, [sequences]);

  const filtered = useMemo(() => {
    const queryLower = q.trim().toLowerCase();
    const minLenNum = minLen !== '' ? Number(minLen) : null;
    const maxLenNum = maxLen !== '' ? Number(maxLen) : null;
    const minGcNum = minGc !== '' ? Number(minGc) : null;
    const maxGcNum = maxGc !== '' ? Number(maxGc) : null;

    return sequences.filter((seq) => {
      if (pathogenFilter && seq.pathogen_name !== pathogenFilter) return false;
      if (categoryFilter && seq.species_category !== categoryFilter) return false;
      if (scaleFilter === 'genome' && seq.scale !== 'genome') return false;
      if (scaleFilter === 'fragment' && seq.scale !== 'fragment') return false;
      if (typeFilter && seq.sequence_type !== typeFilter) return false;
      if (qcFilter && seq.qc_status !== qcFilter) return false;
      if (minLenNum !== null && Number.isFinite(minLenNum) && seq.sequence_length < minLenNum) {
        return false;
      }
      if (maxLenNum !== null && Number.isFinite(maxLenNum) && seq.sequence_length > maxLenNum) {
        return false;
      }
      if (
        minGcNum !== null &&
        Number.isFinite(minGcNum) &&
        (seq.gc_content === null || seq.gc_content < minGcNum)
      ) {
        return false;
      }
      if (
        maxGcNum !== null &&
        Number.isFinite(maxGcNum) &&
        (seq.gc_content === null || seq.gc_content > maxGcNum)
      ) {
        return false;
      }

      if (queryLower) {
        const haystack = [
          seq.ncbi_accession,
          seq.pathogen_name,
          seq.pathogen_common_name,
          getPathogenShortCode(seq.pathogen_name),
          seq.species_name,
          seq.species_common_name,
          seq.sequence_type,
          seq.description,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(queryLower)) return false;
      }
      return true;
    });
  }, [
    sequences,
    q,
    pathogenFilter,
    categoryFilter,
    scaleFilter,
    typeFilter,
    qcFilter,
    minLen,
    maxLen,
    minGc,
    maxGc,
  ]);

  const sorted = useMemo(() => {
    const copy = [...filtered];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'sequence_length') {
        cmp = a.sequence_length - b.sequence_length;
      } else if (sortBy === 'gc_content') {
        cmp = (a.gc_content ?? -1) - (b.gc_content ?? -1);
      } else if (sortBy === 'pathogen_name') {
        cmp = (a.pathogen_name ?? '').localeCompare(b.pathogen_name ?? '');
      } else if (sortBy === 'retrieved_at') {
        cmp = (a.retrieved_at ?? '').localeCompare(b.retrieved_at ?? '');
      } else {
        cmp = a.ncbi_accession.localeCompare(b.ncbi_accession);
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [filtered, sortBy, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return sorted.slice(start, start + pageSize);
  }, [sorted, safePage, pageSize]);

  const toggleSort = (col: SortKey) => {
    const next = new URLSearchParams(searchParams);
    if (sortBy === col) {
      next.set('dir', sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      next.set('sort', col);
      next.set('dir', col === 'sequence_length' || col === 'gc_content' ? 'desc' : 'asc');
    }
    next.delete('page');
    setSearchParams(next, { replace: true });
  };

  const activeChips: Array<{ key: string; label: string }> = [];
  if (q) activeChips.push({ key: 'q', label: `Search: "${q}"` });
  if (pathogenFilter) activeChips.push({ key: 'pathogen', label: `Pathogen: ${getPathogenShortCode(pathogenFilter)}` });
  if (categoryFilter) activeChips.push({ key: 'category', label: `Host: ${categoryFilter}` });
  if (scaleFilter !== 'all') activeChips.push({ key: 'scale', label: `Scale: ${scaleFilter}` });
  if (typeFilter) activeChips.push({ key: 'type', label: `Molecule: ${typeFilter}` });
  if (qcFilter) activeChips.push({ key: 'qc', label: `QC: ${qcFilter}` });
  if (minLen) activeChips.push({ key: 'minLen', label: `Min length: ${Number(minLen).toLocaleString()} bp` });
  if (maxLen) activeChips.push({ key: 'maxLen', label: `Max length: ${Number(maxLen).toLocaleString()} bp` });
  if (minGc) activeChips.push({ key: 'minGc', label: `Min GC: ${minGc}%` });
  if (maxGc) activeChips.push({ key: 'maxGc', label: `Max GC: ${maxGc}%` });

  const handleExportCsv = () => {
    exportRowsToCsv(
      'zimgene-sequences.csv',
      [
        { header: 'sequence_id', accessor: (r: EnrichedSequence) => r.sequence_id },
        { header: 'ncbi_accession', accessor: (r: EnrichedSequence) => r.ncbi_accession },
        { header: 'pathogen', accessor: (r: EnrichedSequence) => r.pathogen_name ?? '' },
        { header: 'host_species', accessor: (r: EnrichedSequence) => r.species_name ?? '' },
        { header: 'host_category', accessor: (r: EnrichedSequence) => r.species_category ?? '' },
        { header: 'scale', accessor: (r: EnrichedSequence) => r.scale },
        { header: 'molecule_type', accessor: (r: EnrichedSequence) => r.sequence_type },
        { header: 'sequence_length_bp', accessor: (r: EnrichedSequence) => r.sequence_length },
        { header: 'gc_content_pct', accessor: (r: EnrichedSequence) => r.gc_content ?? '' },
        { header: 'qc_status', accessor: (r: EnrichedSequence) => r.qc_status },
        { header: 'retrieved_at', accessor: (r: EnrichedSequence) => r.retrieved_at ?? '' },
      ],
      sorted
    );
  };

  const renderSortIcon = (col: SortKey) => {
    if (sortBy !== col) return null;
    return sortDir === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />;
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Reference Sequences
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            NCBI GenBank nucleotide reference records for Zimbabwe&apos;s tracked livestock and crop pathogens. Click any row to inspect annotations and FASTA sequence.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          disabled={sorted.length === 0}
          className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40"
        >
          <Download size={14} />
          Export CSV ({sorted.length})
        </button>
      </div>

      {/* Filter Card */}
      <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-4 space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {/* Search */}
          <div className="relative lg:col-span-2">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              type="search"
              value={q}
              onChange={(e) => updateParam('q', e.target.value)}
              placeholder="Filter accession, pathogen, host..."
              aria-label="Filter sequences"
              className="h-9 w-full rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          {/* Pathogen */}
          <select
            value={pathogenFilter}
            onChange={(e) => updateParam('pathogen', e.target.value)}
            aria-label="Filter by pathogen"
            className="h-9 w-full min-w-0 truncate rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="">All pathogens</option>
            {pathogens.map((p) => (
              <option key={p.pathogen_id} value={p.scientific_name}>
                {p.scientific_name} ({getPathogenShortCode(p.scientific_name)})
              </option>
            ))}
          </select>

          {/* Host Category */}
          <select
            value={categoryFilter}
            onChange={(e) => updateParam('category', e.target.value)}
            aria-label="Filter by host category"
            className="h-9 w-full min-w-0 truncate rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="">All host categories</option>
            <option value="livestock">Livestock</option>
            <option value="plant">Plant / Crop</option>
          </select>

          {/* Molecule Type */}
          <select
            value={typeFilter}
            onChange={(e) => updateParam('type', e.target.value)}
            aria-label="Filter by molecule type"
            className="h-9 w-full min-w-0 truncate rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="">All molecule types</option>
            {sequenceTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          {/* QC Status */}
          <select
            value={qcFilter}
            onChange={(e) => updateParam('qc', e.target.value)}
            aria-label="Filter by QC status"
            className="h-9 w-full min-w-0 truncate rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="">All QC statuses</option>
            <option value="pass">Pass</option>
            <option value="pending">Pending</option>
            <option value="fail">Fail</option>
          </select>
        </div>

        {/* Scale segmented pills & range toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[var(--text-muted)]">Scale:</span>
            {[
              { id: 'all', label: 'All' },
              { id: 'genome', label: 'Genome-scale (>= 1 kb)' },
              { id: 'fragment', label: 'Fragment (< 1 kb)' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateParam('scale', opt.id)}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                  scaleFilter === opt.id
                    ? 'border-[var(--accent)] bg-[var(--bg-subtle)] text-[var(--accent)]'
                    : 'border-[var(--border)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowRanges((v) => !v)}
            className="text-xs font-medium text-[var(--accent)] hover:underline"
          >
            {showRanges ? 'Hide length & GC% ranges' : 'Length & GC% ranges'}
          </button>
        </div>

        {showRanges ? (
          <div className="grid grid-cols-2 gap-3 border-t border-[var(--border)] pt-3 sm:grid-cols-4">
            <label className="space-y-1 text-xs">
              <span className="text-[var(--text-muted)]">Min Length (bp)</span>
              <input
                type="number"
                min={0}
                value={minLen}
                onChange={(e) => updateParam('minLen', e.target.value)}
                placeholder="e.g. 1000"
                className="h-8 w-full rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] px-2.5 font-mono text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-[var(--text-muted)]">Max Length (bp)</span>
              <input
                type="number"
                min={0}
                value={maxLen}
                onChange={(e) => updateParam('maxLen', e.target.value)}
                placeholder="e.g. 250000"
                className="h-8 w-full rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] px-2.5 font-mono text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-[var(--text-muted)]">Min GC (%)</span>
              <input
                type="number"
                min={0}
                max={100}
                step="0.1"
                value={minGc}
                onChange={(e) => updateParam('minGc', e.target.value)}
                placeholder="0"
                className="h-8 w-full rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] px-2.5 font-mono text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-[var(--text-muted)]">Max GC (%)</span>
              <input
                type="number"
                min={0}
                max={100}
                step="0.1"
                value={maxGc}
                onChange={(e) => updateParam('maxGc', e.target.value)}
                placeholder="100"
                className="h-8 w-full rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] px-2.5 font-mono text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </label>
          </div>
        ) : null}

        {/* Active filter chips */}
        {activeChips.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-3">
            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => updateParam(chip.key, '')}
                className="inline-flex items-center gap-1 rounded border border-[var(--border)] bg-[var(--bg-subtle)] px-2 py-0.5 text-xs text-[var(--text-primary)] hover:border-[var(--border-strong)]"
              >
                <span>{chip.label}</span>
                <X size={12} className="text-[var(--text-muted)]" />
              </button>
            ))}
            <button
              type="button"
              onClick={resetAllFilters}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
            >
              <RotateCcw size={12} />
              Reset all
            </button>
          </div>
        ) : null}
      </div>

      {/* Results count & page size */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
        <div className="tabular-nums">
          {status === 'ready' ? (
            sorted.length === 0 ? (
              '0 matching sequences'
            ) : (
              <>
                Showing{' '}
                <span className="font-mono font-medium text-[var(--text-primary)]">
                  {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, sorted.length)}
                </span>{' '}
                of{' '}
                <span className="font-mono font-medium text-[var(--text-primary)]">
                  {sorted.length}
                </span>{' '}
                filtered sequences ({sequences.length} total)
              </>
            )
          ) : (
            'Loading sequences...'
          )}
        </div>
        <label className="flex items-center gap-2">
          <span>Rows:</span>
          <select
            value={pageSize}
            onChange={(e) => updateParam('pageSize', e.target.value)}
            aria-label="Rows per page"
            className="h-7 rounded border border-[var(--border)] bg-[var(--bg-surface)] px-2 font-mono text-xs text-[var(--text-primary)]"
          >
            <option value="10">10</option>
            <option value="15">15</option>
            <option value="25">25</option>
            <option value="50">50</option>
          </select>
        </label>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--bg-surface)]">
        <table className="w-full min-w-[780px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text-muted)]">
              <th className="px-4 py-2.5 font-medium">
                <button
                  type="button"
                  onClick={() => toggleSort('ncbi_accession')}
                  className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                >
                  Accession {renderSortIcon('ncbi_accession')}
                </button>
              </th>
              <th className="px-4 py-2.5 font-medium">
                <button
                  type="button"
                  onClick={() => toggleSort('pathogen_name')}
                  className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                >
                  Pathogen {renderSortIcon('pathogen_name')}
                </button>
              </th>
              <th className="px-4 py-2.5 font-medium">Host Species</th>
              <th className="px-4 py-2.5 font-medium">Type / Scale</th>
              <th className="px-4 py-2.5 text-right font-medium">
                <button
                  type="button"
                  onClick={() => toggleSort('sequence_length')}
                  className="inline-flex items-center justify-end gap-1 hover:text-[var(--text-primary)]"
                >
                  Length (bp) {renderSortIcon('sequence_length')}
                </button>
              </th>
              <th className="px-4 py-2.5 text-right font-medium">
                <button
                  type="button"
                  onClick={() => toggleSort('gc_content')}
                  className="inline-flex items-center justify-end gap-1 hover:text-[var(--text-primary)]"
                >
                  GC % {renderSortIcon('gc_content')}
                </button>
              </th>
              <th className="px-4 py-2.5 font-medium">QC</th>
              <th className="px-4 py-2.5 text-right font-medium">Record</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {status === 'loading' ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-[var(--text-muted)]">
                  Fetching sequence records from API...
                </td>
              </tr>
            ) : paginated.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center">
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    No sequences match these filters
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    Try clearing one or more filter constraints to broaden results.
                  </p>
                  {activeChips.length > 0 ? (
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="mt-3 rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                    >
                      Reset all filters
                    </button>
                  ) : null}
                </td>
              </tr>
            ) : (
              paginated.map((seq) => (
                <tr
                  key={seq.sequence_id}
                  onClick={() => openSequenceDrawer(seq.sequence_id)}
                  className="cursor-pointer transition-colors hover:bg-[var(--bg-subtle)]"
                >
                  <td className="px-4 py-3 font-mono font-semibold text-[var(--accent)] whitespace-nowrap">
                    {seq.ncbi_accession}
                  </td>
                  <td className="px-4 py-3">
                    <div className="italic text-[var(--text-primary)]">
                      {seq.pathogen_name ?? 'Unspecified'}
                    </div>
                    <div className="font-mono text-[11px] text-[var(--text-muted)]">
                      {getPathogenShortCode(seq.pathogen_name)}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="italic text-[var(--text-primary)]">
                      {seq.species_name ?? '—'}
                    </div>
                    <div className="text-[11px] capitalize text-[var(--text-muted)]">
                      {seq.species_common_name ?? seq.species_category ?? ''}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[var(--text-secondary)]">
                    <div className="font-mono">{seq.sequence_type}</div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {seq.scale === 'genome' ? 'Genome-scale' : 'Fragment'}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[var(--text-primary)]">
                    {seq.sequence_length.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {seq.gc_content !== null ? (
                      <div className="inline-flex items-center gap-2">
                        <div className="hidden h-1.5 w-14 overflow-hidden rounded-full bg-[var(--bg-subtle)] sm:block">
                          <div
                            className="h-full bg-[var(--accent)]"
                            style={{ width: `${Math.min(100, Math.max(0, seq.gc_content))}%` }}
                          />
                        </div>
                        <span className="font-mono tabular-nums text-[var(--text-primary)]">
                          {seq.gc_content.toFixed(2)}%
                        </span>
                      </div>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge value={seq.qc_status} variant="qc" />
                  </td>
                  <td
                    className="px-4 py-3 text-right whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openSequenceDrawer(seq.sequence_id)}
                        className="rounded border border-[var(--border)] px-2 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                      >
                        Inspect
                      </button>
                      <a
                        href={`https://www.ncbi.nlm.nih.gov/nuccore/${encodeURIComponent(
                          seq.ncbi_accession
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${seq.ncbi_accession} on NCBI`}
                        title="Open on NCBI GenBank"
                        className="inline-flex h-6 w-6 items-center justify-center rounded border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--accent)]"
                      >
                        <ExternalLink size={12} />
                      </a>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 ? (
        <div className="flex items-center justify-between text-xs">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => updateParam('page', String(safePage - 1), false)}
            className="rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-1.5 font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40"
          >
            Previous
          </button>
          <span className="font-mono tabular-nums text-[var(--text-secondary)]">
            Page {safePage} of {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => updateParam('page', String(safePage + 1), false)}
            className="rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-1.5 font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40"
          >
            Next
          </button>
        </div>
      ) : null}
    </div>
  );
}
