import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, ExternalLink, X } from 'lucide-react';
import { useDatabase } from '../context/DatabaseContext';
import {
  computeNucleotideComposition,
  downloadTextFile,
  formatFasta,
  formatQualifierValue,
  parseSourceMetadata,
} from '../lib/genbank';
import { getPathogenShortCode } from '../lib/pathogenTheme';
import type { SequenceDetail } from '../types/api';
import { StatusBadge } from './StatusBadge';

interface SequenceDetailDrawerProps {
  sequenceId: number | null;
  onClose: () => void;
}

type DrawerTab = 'annotations' | 'fasta' | 'qc';

export function SequenceDetailDrawer({ sequenceId, onClose }: SequenceDetailDrawerProps) {
  const { sequences, qcRecords, getSequenceDetail, sequenceDetailCache } = useDatabase();
  const [detail, setDetail] = useState<SequenceDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<DrawerTab>('annotations');
  const [featureTypeFilter, setFeatureTypeFilter] = useState<string>('all');
  const [showFullFasta, setShowFullFasta] = useState(false);
  const [copiedFasta, setCopiedFasta] = useState(false);

  const summary = useMemo(
    () => sequences.find((s) => s.sequence_id === sequenceId) ?? null,
    [sequences, sequenceId]
  );

  const linkedQc = useMemo(
    () => qcRecords.filter((q) => q.sequence_id === sequenceId),
    [qcRecords, sequenceId]
  );

  useEffect(() => {
    if (sequenceId === null) {
      setDetail(null);
      setError(null);
      return;
    }

    setActiveTab('annotations');
    setFeatureTypeFilter('all');
    setShowFullFasta(false);
    setCopiedFasta(false);

    const cached = sequenceDetailCache[sequenceId];
    if (cached) {
      setDetail(cached);
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setDetail(null);

    getSequenceDetail(sequenceId)
      .then((res) => {
        if (!cancelled) {
          setDetail(res);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load sequence detail');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [sequenceId, getSequenceDetail, sequenceDetailCache]);

  useEffect(() => {
    if (sequenceId === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sequenceId, onClose]);

  const sourceMeta = useMemo(
    () => parseSourceMetadata(detail?.annotations),
    [detail?.annotations]
  );

  const composition = useMemo(
    () => computeNucleotideComposition(detail?.raw_sequence),
    [detail?.raw_sequence]
  );

  const features = useMemo(() => detail?.annotations?.features ?? [], [detail?.annotations]);

  const featureTypes = useMemo(() => {
    const types = new Set<string>();
    features.forEach((f) => {
      if (f.type) types.add(f.type);
    });
    return Array.from(types);
  }, [features]);

  const filteredFeatures = useMemo(() => {
    if (featureTypeFilter === 'all') return features;
    return features.filter((f) => f.type === featureTypeFilter);
  }, [features, featureTypeFilter]);

  const accession = detail?.ncbi_accession ?? summary?.ncbi_accession ?? '';
  const description =
    detail?.annotations?.description ?? detail?.description ?? summary?.description ?? null;

  const fullFasta = useMemo(() => {
    if (!detail?.raw_sequence || !accession) return '';
    return formatFasta(accession, description, detail.raw_sequence);
  }, [detail?.raw_sequence, accession, description]);

  const fastaLines = useMemo(() => {
    if (!fullFasta) return [];
    return fullFasta.split('\n');
  }, [fullFasta]);

  const displayedFastaLines = useMemo(() => {
    if (showFullFasta || fastaLines.length <= 120) return fastaLines;
    return fastaLines.slice(0, 120);
  }, [fastaLines, showFullFasta]);

  if (sequenceId === null) return null;

  const handleCopyFasta = async () => {
    if (!fullFasta) return;
    try {
      await navigator.clipboard.writeText(fullFasta);
      setCopiedFasta(true);
      window.setTimeout(() => setCopiedFasta(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleDownloadFasta = () => {
    if (!fullFasta || !accession) return;
    downloadTextFile(`${accession}.fasta`, fullFasta);
  };

  const pathogenName = detail?.pathogen_name ?? summary?.pathogen_name ?? null;
  const speciesName = detail?.species_name ?? summary?.species_name ?? null;
  const lengthVal = detail?.sequence_length ?? summary?.sequence_length ?? 0;
  const gcVal =
    detail?.gc_content !== undefined && detail?.gc_content !== null
      ? Number(detail.gc_content)
      : summary?.gc_content ?? null;
  const qcStatus = detail?.qc_status ?? summary?.qc_status ?? 'unreviewed';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-accession-title"
    >
      <div
        className="flex h-full w-full max-w-2xl flex-col border-l border-[var(--border)] bg-[var(--bg-surface)] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="drawer-accession-title"
                className="font-mono text-lg font-semibold text-[var(--text-primary)]"
              >
                {accession || `Sequence #${sequenceId}`}
              </h2>
              <StatusBadge value={qcStatus} variant="qc" />
              <span className="rounded border border-[var(--border)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                {lengthVal >= 1000 ? 'Genome-scale' : 'Fragment'}
              </span>
            </div>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {pathogenName ? (
                <>
                  <span className="italic">{pathogenName}</span>
                  <span className="mx-1.5 text-[var(--text-muted)]">({getPathogenShortCode(pathogenName)})</span>
                </>
              ) : (
                'Unspecified pathogen'
              )}
              {speciesName ? (
                <>
                  <span className="mx-1.5 text-[var(--text-muted)]">/</span>
                  <span>Host: </span>
                  <span className="italic">{speciesName}</span>
                </>
              ) : null}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sequence inspector"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <X size={16} />
          </button>
        </div>

        {/* Action toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--bg-subtle)] px-5 py-2.5">
          <span className="text-xs text-[var(--text-muted)]">
            NCBI GenBank reference sequence
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {fullFasta ? (
              <>
                <button
                  type="button"
                  onClick={handleCopyFasta}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                >
                  {copiedFasta ? <Check size={13} /> : <Copy size={13} />}
                  {copiedFasta ? 'Copied' : 'Copy FASTA'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadFasta}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                >
                  <Download size={13} />
                  Download .fasta
                </button>
              </>
            ) : null}
            {accession ? (
              <a
                href={`https://www.ncbi.nlm.nih.gov/nuccore/${encodeURIComponent(accession)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--accent)] hover:border-[var(--border-strong)]"
              >
                NCBI GenBank
                <ExternalLink size={12} />
              </a>
            ) : null}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {description ? (
            <p className="text-sm leading-relaxed text-[var(--text-primary)]">
              {description}
            </p>
          ) : null}

          {/* Metrics Grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-3">
              <div className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                Length
              </div>
              <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                {lengthVal.toLocaleString()} bp
              </div>
            </div>
            <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-3">
              <div className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                GC Content
              </div>
              <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                {gcVal !== null ? `${gcVal.toFixed(2)}%` : '—'}
              </div>
            </div>
            <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-3">
              <div className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                Molecule
              </div>
              <div className="mt-1 font-mono text-sm font-semibold text-[var(--text-primary)]">
                {detail?.sequence_type ?? summary?.sequence_type ?? '—'}
              </div>
            </div>
            <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-3">
              <div className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                Retrieved
              </div>
              <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                {(detail?.retrieved_at ?? summary?.retrieved_at)?.slice(0, 10) ?? '—'}
              </div>
            </div>
          </div>

          {loading ? (
            <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-6 text-center text-sm text-[var(--text-secondary)]">
              Loading full GenBank record and raw sequence...
            </div>
          ) : error ? (
            <div className="rounded-lg border border-rose-300 dark:border-rose-800 bg-[var(--bg-surface)] p-4 text-sm text-rose-700 dark:text-rose-400">
              {error}
            </div>
          ) : detail ? (
            <>
              {/* Source provenance metadata */}
              <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    GenBank Source Metadata
                  </h3>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    Parsed from GenBank source qualifiers
                  </span>
                </div>
                <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 text-xs sm:grid-cols-2">
                  <div className="flex justify-between gap-2 border-b border-[var(--border)] pb-1.5">
                    <dt className="text-[var(--text-muted)]">Origin / Country</dt>
                    <dd className="font-medium text-[var(--text-primary)] text-right">
                      {sourceMeta.origin ?? 'Unspecified in GenBank'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2 border-b border-[var(--border)] pb-1.5">
                    <dt className="text-[var(--text-muted)]">Isolate / Strain</dt>
                    <dd className="font-mono text-[var(--text-primary)] text-right">
                      {sourceMeta.isolate ?? sourceMeta.strain ?? '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2 border-b border-[var(--border)] pb-1.5">
                    <dt className="text-[var(--text-muted)]">GenBank Host</dt>
                    <dd className="text-[var(--text-primary)] text-right">
                      {sourceMeta.host ?? '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2 border-b border-[var(--border)] pb-1.5">
                    <dt className="text-[var(--text-muted)]">Collection Date</dt>
                    <dd className="font-mono text-[var(--text-primary)] text-right">
                      {sourceMeta.collectionDate ?? '—'}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Nucleotide composition */}
              {composition.total > 0 ? (
                <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Nucleotide Composition
                    </h3>
                    <span className="font-mono text-xs tabular-nums text-[var(--text-secondary)]">
                      {composition.total.toLocaleString()} nt
                    </span>
                  </div>
                  <div className="mt-2.5 flex h-2.5 w-full overflow-hidden rounded-full border border-[var(--border)] bg-[var(--bg-subtle)]">
                    <div
                      style={{ width: `${(composition.a / composition.total) * 100}%` }}
                      className="bg-slate-400 dark:bg-slate-500"
                      title={`A: ${composition.a.toLocaleString()}`}
                    />
                    <div
                      style={{ width: `${(composition.t / composition.total) * 100}%` }}
                      className="bg-slate-300 dark:bg-slate-600"
                      title={`T/U: ${composition.t.toLocaleString()}`}
                    />
                    <div
                      style={{ width: `${(composition.g / composition.total) * 100}%` }}
                      className="bg-teal-700 dark:bg-teal-400"
                      title={`G: ${composition.g.toLocaleString()}`}
                    />
                    <div
                      style={{ width: `${(composition.c / composition.total) * 100}%` }}
                      className="bg-teal-500 dark:bg-teal-600"
                      title={`C: ${composition.c.toLocaleString()}`}
                    />
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs font-mono tabular-nums sm:grid-cols-5">
                    <div className="text-[var(--text-secondary)]">
                      A {((composition.a / composition.total) * 100).toFixed(1)}%
                    </div>
                    <div className="text-[var(--text-secondary)]">
                      T {((composition.t / composition.total) * 100).toFixed(1)}%
                    </div>
                    <div className="text-[var(--text-primary)] font-medium">
                      G {((composition.g / composition.total) * 100).toFixed(1)}%
                    </div>
                    <div className="text-[var(--text-primary)] font-medium">
                      C {((composition.c / composition.total) * 100).toFixed(1)}%
                    </div>
                    <div className="text-[var(--text-muted)]">
                      N/Other {((composition.other / composition.total) * 100).toFixed(1)}%
                    </div>
                  </div>
                </div>
              ) : null}

              {/* Tabs */}
              <div>
                <div className="flex gap-1 border-b border-[var(--border)]">
                  <button
                    type="button"
                    onClick={() => setActiveTab('annotations')}
                    className={`border-b-2 px-3 py-2 text-xs font-medium transition-colors ${
                      activeTab === 'annotations'
                        ? 'border-[var(--accent)] text-[var(--text-primary)]'
                        : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Annotations ({features.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('fasta')}
                    className={`border-b-2 px-3 py-2 text-xs font-medium transition-colors ${
                      activeTab === 'fasta'
                        ? 'border-[var(--accent)] text-[var(--text-primary)]'
                        : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    FASTA Sequence
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('qc')}
                    className={`border-b-2 px-3 py-2 text-xs font-medium transition-colors ${
                      activeTab === 'qc'
                        ? 'border-[var(--accent)] text-[var(--text-primary)]'
                        : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    QC & Context ({linkedQc.length})
                  </button>
                </div>

                {activeTab === 'annotations' ? (
                  <div className="mt-3 space-y-3">
                    {featureTypes.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setFeatureTypeFilter('all')}
                          className={`rounded border px-2 py-0.5 text-xs ${
                            featureTypeFilter === 'all'
                              ? 'border-[var(--accent)] text-[var(--accent)]'
                              : 'border-[var(--border)] text-[var(--text-secondary)]'
                          }`}
                        >
                          All ({features.length})
                        </button>
                        {featureTypes.map((type) => (
                          <button
                            key={type}
                            type="button"
                            onClick={() => setFeatureTypeFilter(type)}
                            className={`rounded border px-2 py-0.5 font-mono text-xs ${
                              featureTypeFilter === type
                                ? 'border-[var(--accent)] text-[var(--accent)]'
                                : 'border-[var(--border)] text-[var(--text-secondary)]'
                            }`}
                          >
                            {type}
                          </button>
                        ))}
                      </div>
                    ) : null}

                    {filteredFeatures.length === 0 ? (
                      <div className="rounded-lg border border-[var(--border)] p-4 text-xs text-[var(--text-muted)]">
                        No feature annotations recorded for this sequence.
                      </div>
                    ) : (
                      <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
                        <table className="w-full border-collapse text-left text-xs">
                          <thead>
                            <tr className="border-b border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text-muted)]">
                              <th className="px-3 py-2 font-medium">Type</th>
                              <th className="px-3 py-2 font-medium">Location</th>
                              <th className="px-3 py-2 font-medium">Qualifiers</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--border)]">
                            {filteredFeatures.map((feat, idx) => {
                              const entries = Object.entries(feat.qualifiers ?? {}).filter(
                                ([k]) => k !== 'translation'
                              );
                              return (
                                <tr key={`${feat.type}-${idx}`} className="align-top">
                                  <td className="px-3 py-2 font-mono font-medium text-[var(--text-primary)] whitespace-nowrap">
                                    {feat.type}
                                  </td>
                                  <td className="px-3 py-2 font-mono text-[var(--text-secondary)] whitespace-nowrap">
                                    {feat.location}
                                  </td>
                                  <td className="px-3 py-2 text-[var(--text-secondary)] space-y-1">
                                    {entries.length === 0 ? (
                                      <span className="text-[var(--text-muted)]">—</span>
                                    ) : (
                                      entries.slice(0, 6).map(([key, val]) => (
                                        <div key={key} className="break-words">
                                          <span className="font-mono text-[11px] text-[var(--text-muted)]">
                                            /{key}=
                                          </span>
                                          <span>{formatQualifierValue(val)}</span>
                                        </div>
                                      ))
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                ) : null}

                {activeTab === 'fasta' ? (
                  <div className="mt-3 space-y-2">
                    {!fullFasta ? (
                      <div className="rounded-lg border border-[var(--border)] p-4 text-xs text-[var(--text-muted)]">
                        No raw nucleotide sequence available for this record.
                      </div>
                    ) : (
                      <>
                        <div className="overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-3 font-mono text-xs leading-relaxed text-[var(--text-primary)]">
                          {displayedFastaLines.map((line, i) => (
                            <div key={i} className="whitespace-pre">
                              {i === 0 ? (
                                <span className="font-semibold text-[var(--accent)]">{line}</span>
                              ) : (
                                <>
                                  <span className="mr-3 inline-block w-12 select-none text-right tabular-nums text-[var(--text-muted)]">
                                    {((i - 1) * 60 + 1).toLocaleString()}
                                  </span>
                                  <span>{line}</span>
                                </>
                              )}
                            </div>
                          ))}
                        </div>
                        {fastaLines.length > 120 ? (
                          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                            <span>
                              Showing {displayedFastaLines.length.toLocaleString()} of{' '}
                              {fastaLines.length.toLocaleString()} FASTA lines. Copy or Download exports the complete record.
                            </span>
                            <button
                              type="button"
                              onClick={() => setShowFullFasta((v) => !v)}
                              className="font-medium text-[var(--accent)] hover:underline"
                            >
                              {showFullFasta ? 'Collapse preview' : 'Show all lines'}
                            </button>
                          </div>
                        ) : null}
                      </>
                    )}
                  </div>
                ) : null}

                {activeTab === 'qc' ? (
                  <div className="mt-3 space-y-3">
                    {linkedQc.length === 0 ? (
                      <div className="rounded-lg border border-[var(--border)] p-4 text-xs text-[var(--text-muted)]">
                        No quality control records linked to this sequence yet.
                      </div>
                    ) : (
                      linkedQc.map((q) => (
                        <div
                          key={q.qc_id}
                          className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-4 text-xs space-y-2"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-medium text-[var(--text-primary)]">
                              QC #{q.qc_id}
                            </span>
                            <StatusBadge value={q.qc_status} variant="qc" />
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-[var(--text-secondary)]">
                            <div>
                              Coverage:{' '}
                              <span className="font-mono text-[var(--text-primary)]">
                                {q.coverage !== null ? `${q.coverage}%` : '—'}
                              </span>
                            </div>
                            <div>
                              Contamination:{' '}
                              <span className="font-mono text-[var(--text-primary)]">
                                {q.contamination_flag ? 'Flagged' : 'Clean'}
                              </span>
                            </div>
                            <div>
                              Reviewed:{' '}
                              <span className="font-mono text-[var(--text-primary)]">
                                {q.reviewed_at ? q.reviewed_at.slice(0, 10) : '—'}
                              </span>
                            </div>
                          </div>
                          {q.qc_notes ? (
                            <p className="text-[var(--text-secondary)]">{q.qc_notes}</p>
                          ) : null}
                        </div>
                      ))
                    )}
                    <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-3 text-xs text-[var(--text-secondary)]">
                      Linked organism record ID: <span className="font-mono">#{detail.organism_id}</span>. In the current prototype pipeline, reference sequences from NCBI are attached to a representative host-pathogen pair rather than sequenced directly from field specimens.
                    </div>
                  </div>
                ) : null}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
