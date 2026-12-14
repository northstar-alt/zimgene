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
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-accession-title"
    >
      <div
        className="flex h-full w-full max-w-2xl flex-col bg-[var(--bg-elevated)] sm:rounded-l-3xl"
        style={{ boxShadow: 'var(--shadow-luma-lg)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--divider)] px-6 py-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2
                id="drawer-accession-title"
                className="font-mono text-lg font-semibold text-[var(--text-primary)]"
              >
                {accession || `Sequence #${sequenceId}`}
              </h2>
              <StatusBadge value={qcStatus} variant="qc" />
              <span className="text-xs text-[var(--text-muted)]">
                {lengthVal >= 1000 ? 'Genome-scale' : 'Fragment'}
              </span>
            </div>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {pathogenName ? (
                <>
                  <span className="italic">{pathogenName}</span>
                  <span className="mx-1.5 font-mono text-[var(--text-muted)]">
                    ({getPathogenShortCode(pathogenName)})
                  </span>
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
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--bg-fill)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-fill-hover)] hover:text-[var(--text-primary)]"
          >
            <X size={16} />
          </button>
        </div>

        {/* Action toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--divider)] px-6 py-3">
          <span className="text-xs text-[var(--text-muted)]">
            NCBI GenBank reference sequence
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {fullFasta ? (
              <>
                <button
                  type="button"
                  onClick={handleCopyFasta}
                  className="luma-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium"
                >
                  {copiedFasta ? <Check size={13} className="text-[var(--accent)]" /> : <Copy size={13} />}
                  {copiedFasta ? 'Copied' : 'Copy FASTA'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadFasta}
                  className="luma-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium"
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
                className="luma-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[var(--accent)]"
              >
                NCBI GenBank
                <ExternalLink size={12} />
              </a>
            ) : null}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {description ? (
            <p className="text-sm leading-relaxed text-[var(--text-primary)]">
              {description}
            </p>
          ) : null}

          {/* Clean Borderless Metrics Strip */}
          <div className="grid grid-cols-2 gap-4 rounded-2xl bg-[var(--bg-fill)] p-4 sm:grid-cols-4">
            <div>
              <div className="text-[11px] font-medium text-[var(--text-muted)]">Length</div>
              <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                {lengthVal.toLocaleString()} bp
              </div>
            </div>
            <div>
              <div className="text-[11px] font-medium text-[var(--text-muted)]">GC Content</div>
              <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                {gcVal !== null ? `${gcVal.toFixed(2)}%` : '—'}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-medium text-[var(--text-muted)]">Molecule</div>
              <div className="mt-1 font-mono text-sm font-semibold text-[var(--text-primary)]">
                {detail?.sequence_type ?? summary?.sequence_type ?? '—'}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-medium text-[var(--text-muted)]">Retrieved</div>
              <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                {(detail?.retrieved_at ?? summary?.retrieved_at)?.slice(0, 10) ?? '—'}
              </div>
            </div>
          </div>

          {loading ? (
            <div className="rounded-2xl bg-[var(--bg-fill)] p-6 text-center text-sm text-[var(--text-secondary)]">
              Loading full GenBank record and raw sequence...
            </div>
          ) : error ? (
            <div className="rounded-2xl bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300">
              {error}
            </div>
          ) : detail ? (
            <>
              {/* Source provenance metadata */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                    GenBank Source Metadata
                  </h3>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    Parsed from GenBank source qualifiers
                  </span>
                </div>
                <dl className="grid grid-cols-1 gap-x-8 gap-y-2.5 text-xs sm:grid-cols-2">
                  <div className="flex justify-between gap-3 border-b border-[var(--divider)] pb-2">
                    <dt className="shrink-0 text-[var(--text-muted)]">Origin / Country</dt>
                    <dd className="min-w-0 break-words text-right font-medium text-[var(--text-primary)]">
                      {sourceMeta.origin ?? 'Unspecified in GenBank'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 border-b border-[var(--divider)] pb-2">
                    <dt className="shrink-0 text-[var(--text-muted)]">Isolate / Strain</dt>
                    <dd className="min-w-0 break-all text-right font-mono text-[var(--text-primary)]">
                      {sourceMeta.isolate ?? sourceMeta.strain ?? '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 border-b border-[var(--divider)] pb-2">
                    <dt className="shrink-0 text-[var(--text-muted)]">GenBank Host</dt>
                    <dd className="min-w-0 break-words text-right text-[var(--text-primary)]">
                      {sourceMeta.host ?? '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 border-b border-[var(--divider)] pb-2">
                    <dt className="shrink-0 text-[var(--text-muted)]">Collection Date</dt>
                    <dd className="min-w-0 break-words text-right font-mono text-[var(--text-primary)]">
                      {sourceMeta.collectionDate ?? '—'}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Nucleotide composition */}
              {composition.total > 0 ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                      Nucleotide Composition
                    </h3>
                    <span className="font-mono text-xs tabular-nums text-[var(--text-secondary)]">
                      {composition.total.toLocaleString()} nt
                    </span>
                  </div>
                  <div className="flex h-2 w-full overflow-hidden rounded-full bg-[var(--bg-fill)]">
                    <div
                      style={{ width: `${(composition.a / composition.total) * 100}%` }}
                      className="bg-zinc-400 dark:bg-zinc-500"
                      title={`A: ${composition.a.toLocaleString()}`}
                    />
                    <div
                      style={{ width: `${(composition.t / composition.total) * 100}%` }}
                      className="bg-zinc-300 dark:bg-zinc-600"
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
                  <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums sm:grid-cols-5">
                    <div className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                      <span className="h-2 w-2 rounded-full bg-zinc-400 dark:bg-zinc-500" />
                      A {((composition.a / composition.total) * 100).toFixed(1)}%
                    </div>
                    <div className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                      <span className="h-2 w-2 rounded-full bg-zinc-300 dark:bg-zinc-600" />
                      T {((composition.t / composition.total) * 100).toFixed(1)}%
                    </div>
                    <div className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                      <span className="h-2 w-2 rounded-full bg-teal-700 dark:bg-teal-400" />
                      G {((composition.g / composition.total) * 100).toFixed(1)}%
                    </div>
                    <div className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                      <span className="h-2 w-2 rounded-full bg-teal-500 dark:bg-teal-600" />
                      C {((composition.c / composition.total) * 100).toFixed(1)}%
                    </div>
                    <div className="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
                      <span className="h-2 w-2 rounded-full bg-[var(--text-muted)] opacity-50" />
                      N {((composition.other / composition.total) * 100).toFixed(1)}%
                    </div>
                  </div>
                </div>
              ) : null}

              {/* Tabs */}
              <div>
                <div className="luma-segmented inline-flex gap-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab('annotations')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                      activeTab === 'annotations'
                        ? 'luma-segment-active'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Annotations ({features.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('fasta')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                      activeTab === 'fasta'
                        ? 'luma-segment-active'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    FASTA Sequence
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('qc')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                      activeTab === 'qc'
                        ? 'luma-segment-active'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    QC &amp; Context ({linkedQc.length})
                  </button>
                </div>

                {activeTab === 'annotations' ? (
                  <div className="mt-4 space-y-3">
                    {featureTypes.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setFeatureTypeFilter('all')}
                          className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                            featureTypeFilter === 'all'
                              ? 'bg-[var(--bg-fill-active)] text-[var(--text-primary)]'
                              : 'bg-[var(--bg-fill)] text-[var(--text-secondary)] hover:bg-[var(--bg-fill-hover)]'
                          }`}
                        >
                          All ({features.length})
                        </button>
                        {featureTypes.map((type) => (
                          <button
                            key={type}
                            type="button"
                            onClick={() => setFeatureTypeFilter(type)}
                            className={`rounded-full px-3 py-1 font-mono text-xs transition-colors ${
                              featureTypeFilter === type
                                ? 'bg-[var(--bg-fill-active)] font-medium text-[var(--text-primary)]'
                                : 'bg-[var(--bg-fill)] text-[var(--text-secondary)] hover:bg-[var(--bg-fill-hover)]'
                            }`}
                          >
                            {type}
                          </button>
                        ))}
                      </div>
                    ) : null}

                    {filteredFeatures.length === 0 ? (
                      <div className="rounded-2xl bg-[var(--bg-fill)] p-4 text-xs text-[var(--text-muted)]">
                        No feature annotations recorded for this sequence.
                      </div>
                    ) : (
                      <div className="overflow-x-auto rounded-2xl bg-[var(--bg-surface)]">
                        <table className="w-full border-collapse text-left text-xs">
                          <thead>
                            <tr className="border-b border-[var(--divider)] text-[var(--text-muted)]">
                              <th className="px-3 py-2.5 font-medium">Type</th>
                              <th className="px-3 py-2.5 font-medium">Location</th>
                              <th className="px-3 py-2.5 font-medium">Qualifiers</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--divider)]">
                            {filteredFeatures.map((feat, idx) => {
                              const entries = Object.entries(feat.qualifiers ?? {}).filter(
                                ([k]) => k !== 'translation'
                              );
                              return (
                                <tr
                                  key={`${feat.type}-${idx}`}
                                  className="align-top transition-colors hover:bg-[var(--bg-fill)]"
                                >
                                  <td className="px-3 py-2.5 font-mono font-medium text-[var(--text-primary)] whitespace-nowrap">
                                    {feat.type}
                                  </td>
                                  <td className="px-3 py-2.5 font-mono text-[var(--text-secondary)] whitespace-nowrap">
                                    {feat.location}
                                  </td>
                                  <td className="px-3 py-2.5 text-[var(--text-secondary)] space-y-1">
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
                  <div className="mt-4 space-y-2.5">
                    {!fullFasta ? (
                      <div className="rounded-2xl bg-[var(--bg-fill)] p-4 text-xs text-[var(--text-muted)]">
                        No raw nucleotide sequence available for this record.
                      </div>
                    ) : (
                      <>
                        <div className="overflow-x-auto rounded-2xl bg-[var(--bg-fill)] p-4 font-mono text-xs leading-relaxed text-[var(--text-primary)]">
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
                              {fastaLines.length.toLocaleString()} FASTA lines.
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
                  <div className="mt-4 space-y-3">
                    {linkedQc.length === 0 ? (
                      <div className="rounded-2xl bg-[var(--bg-fill)] p-4 text-xs text-[var(--text-muted)]">
                        No quality control records linked to this sequence yet.
                      </div>
                    ) : (
                      linkedQc.map((q) => (
                        <div
                          key={q.qc_id}
                          className="rounded-2xl bg-[var(--bg-fill)] p-4 text-xs space-y-2.5"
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
                    <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                      Linked organism record #{detail.organism_id}. Reference sequences from NCBI are attached to a representative host-pathogen pair rather than sequenced directly from field specimens.
                    </p>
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
