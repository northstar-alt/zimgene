import { useMemo, useState } from 'react';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDatabase } from '../../context/DatabaseContext';
import { getPathogenShortCode } from '../../lib/pathogenTheme';

type CatalogTab = 'all' | 'pathogens' | 'species';

export function CatalogPage() {
  const { status, pathogens, species, sequences, organisms, stats } = useDatabase();
  const [tab, setTab] = useState<CatalogTab>('all');

  const pathogenStatsMap = useMemo(
    () => new Map(stats.sequencesByPathogen.map((p) => [p.pathogen_name, p])),
    [stats.sequencesByPathogen]
  );

  const speciesCounts = useMemo(() => {
    const map = new Map<string, { sequences: number; organisms: number }>();
    for (const sp of species) {
      map.set(sp.scientific_name, { sequences: 0, organisms: 0 });
    }
    for (const o of organisms) {
      const entry = map.get(o.species_name) ?? { sequences: 0, organisms: 0 };
      entry.organisms += 1;
      map.set(o.species_name, entry);
    }
    for (const seq of sequences) {
      if (!seq.species_name) continue;
      const entry = map.get(seq.species_name) ?? { sequences: 0, organisms: 0 };
      entry.sequences += 1;
      map.set(seq.species_name, entry);
    }
    return map;
  }, [species, organisms, sequences]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Taxa Catalog
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Reference directory of tracked pathogens and agricultural host species with NCBI Taxonomy identifiers.
          </p>
        </div>

        <div className="inline-flex rounded-md border border-[var(--border)] bg-[var(--bg-surface)] p-0.5 text-xs">
          {[
            { id: 'all', label: 'All Taxa' },
            { id: 'pathogens', label: `Pathogens (${pathogens.length})` },
            { id: 'species', label: `Host Species (${species.length})` },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setTab(opt.id as CatalogTab)}
              className={`rounded px-3 py-1.5 font-medium transition-colors ${
                tab === opt.id
                  ? 'bg-[var(--bg-subtle)] text-[var(--accent)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Pathogens section */}
      {(tab === 'all' || tab === 'pathogens') && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Pathogens ({pathogens.length})
          </h2>
          {status === 'loading' ? (
            <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-6 text-xs text-[var(--text-muted)]">
              Loading pathogen catalog...
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {pathogens.map((p) => {
                const stat = pathogenStatsMap.get(p.scientific_name);
                return (
                  <div
                    key={p.pathogen_id}
                    className="flex flex-col justify-between rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-5 space-y-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-[var(--accent)]">
                          {getPathogenShortCode(p.scientific_name)}
                        </span>
                        <span className="rounded border border-[var(--border)] px-2 py-0.5 text-[11px] capitalize text-[var(--text-secondary)]">
                          {p.pathogen_type}
                        </span>
                      </div>
                      <div>
                        <h3 className="text-base font-semibold italic text-[var(--text-primary)]">
                          {p.scientific_name}
                        </h3>
                        {p.common_name ? (
                          <p className="text-xs text-[var(--text-secondary)]">{p.common_name}</p>
                        ) : null}
                      </div>
                      <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                        <div className="rounded border border-[var(--border)] bg-[var(--bg-subtle)] p-2">
                          <div className="text-[10px] text-[var(--text-muted)]">Sequences</div>
                          <div className="font-mono font-semibold tabular-nums text-[var(--text-primary)]">
                            {stat?.count ?? 0}
                          </div>
                        </div>
                        <div className="rounded border border-[var(--border)] bg-[var(--bg-subtle)] p-2">
                          <div className="text-[10px] text-[var(--text-muted)]">Median GC%</div>
                          <div className="font-mono font-semibold tabular-nums text-[var(--text-primary)]">
                            {stat?.median_gc !== null && stat?.median_gc !== undefined
                              ? `${stat.median_gc.toFixed(1)}%`
                              : '—'}
                          </div>
                        </div>
                        <div className="rounded border border-[var(--border)] bg-[var(--bg-subtle)] p-2">
                          <div className="text-[10px] text-[var(--text-muted)]">Max bp</div>
                          <div className="font-mono font-semibold tabular-nums text-[var(--text-primary)]">
                            {stat?.max_length ? stat.max_length.toLocaleString() : '—'}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-[var(--border)] pt-3 text-xs">
                      {p.ncbi_taxon_id ? (
                        <a
                          href={`https://www.ncbi.nlm.nih.gov/Taxonomy/Browser/wwwtax.cgi?id=${p.ncbi_taxon_id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-[var(--text-secondary)] hover:text-[var(--accent)]"
                        >
                          TaxID {p.ncbi_taxon_id}
                          <ExternalLink size={11} />
                        </a>
                      ) : (
                        <span className="text-[var(--text-muted)]">No TaxID</span>
                      )}

                      <Link
                        to={`/app/sequences?pathogen=${encodeURIComponent(p.scientific_name)}`}
                        className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline"
                      >
                        View sequences
                        <ArrowRight size={13} />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Host species section */}
      {(tab === 'all' || tab === 'species') && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Host Species ({species.length})
          </h2>
          <div className="overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--bg-surface)]">
            <table className="w-full min-w-[600px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text-muted)]">
                  <th className="px-4 py-2.5 font-medium">Scientific Name</th>
                  <th className="px-4 py-2.5 font-medium">Common Name</th>
                  <th className="px-4 py-2.5 font-medium">Category</th>
                  <th className="px-4 py-2.5 text-right font-medium">Specimens</th>
                  <th className="px-4 py-2.5 text-right font-medium">Ref. Sequences</th>
                  <th className="px-4 py-2.5 text-right font-medium">NCBI Taxon</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {species.map((s) => {
                  const counts = speciesCounts.get(s.scientific_name) ?? {
                    sequences: 0,
                    organisms: 0,
                  };
                  return (
                    <tr key={s.species_id} className="hover:bg-[var(--bg-subtle)]">
                      <td className="px-4 py-3 font-medium italic text-[var(--text-primary)]">
                        {s.scientific_name}
                      </td>
                      <td className="px-4 py-3 text-[var(--text-secondary)]">
                        {s.common_name ?? '—'}
                      </td>
                      <td className="px-4 py-3 capitalize text-[var(--text-secondary)]">
                        {s.category}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[var(--text-primary)]">
                        {counts.organisms}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[var(--text-primary)]">
                        {counts.sequences}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {s.ncbi_taxon_id ? (
                          <a
                            href={`https://www.ncbi.nlm.nih.gov/Taxonomy/Browser/wwwtax.cgi?id=${s.ncbi_taxon_id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-[var(--accent)] hover:underline"
                          >
                            {s.ncbi_taxon_id}
                            <ExternalLink size={11} />
                          </a>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
