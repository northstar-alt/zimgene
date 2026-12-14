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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Taxa Catalog
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Reference directory of tracked pathogens and agricultural host species with NCBI Taxonomy identifiers.
          </p>
        </div>

        <div className="luma-segmented inline-flex gap-0.5 text-xs">
          {[
            { id: 'all', label: 'All Taxa' },
            { id: 'pathogens', label: `Pathogens (${pathogens.length})` },
            { id: 'species', label: `Host Species (${species.length})` },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setTab(opt.id as CatalogTab)}
              className={`rounded-lg px-3 py-1.5 font-medium transition-colors ${
                tab === opt.id
                  ? 'luma-segment-active'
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
        <section className="space-y-3.5">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Pathogens ({pathogens.length})
          </h2>
          {status === 'loading' ? (
            <div className="luma-card p-6 text-xs text-[var(--text-muted)]">
              Loading pathogen catalog...
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {pathogens.map((p) => {
                const stat = pathogenStatsMap.get(p.scientific_name);
                return (
                  <div
                    key={p.pathogen_id}
                    className="luma-card-interactive flex flex-col justify-between p-6 space-y-5"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-semibold text-[var(--accent)]">
                          {getPathogenShortCode(p.scientific_name)}
                        </span>
                        <span className="capitalize text-[var(--text-muted)]">
                          {p.pathogen_type}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-base font-semibold italic text-[var(--text-primary)]">
                          {p.scientific_name}
                        </h3>
                        {p.common_name ? (
                          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{p.common_name}</p>
                        ) : null}
                      </div>

                      <div className="grid grid-cols-3 gap-4 pt-1 text-xs">
                        <div>
                          <div className="text-[11px] text-[var(--text-muted)]">Sequences</div>
                          <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                            {stat?.count ?? 0}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-[var(--text-muted)]">Median GC%</div>
                          <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                            {stat?.median_gc !== null && stat?.median_gc !== undefined
                              ? `${stat.median_gc.toFixed(1)}%`
                              : '—'}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-[var(--text-muted)]">Max bp</div>
                          <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                            {stat?.max_length ? stat.max_length.toLocaleString() : '—'}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-[var(--divider)] pt-3.5 text-xs">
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
        <section className="space-y-3.5">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Host Species ({species.length})
          </h2>
          <div className="luma-card overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--divider)] text-[var(--text-muted)]">
                  <th className="px-5 py-3.5 font-medium">Scientific Name</th>
                  <th className="px-4 py-3.5 font-medium">Common Name</th>
                  <th className="px-4 py-3.5 font-medium">Category</th>
                  <th className="px-4 py-3.5 text-right font-medium">Specimens</th>
                  <th className="px-4 py-3.5 text-right font-medium">Ref. Sequences</th>
                  <th className="px-5 py-3.5 text-right font-medium">NCBI Taxon</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--divider)]">
                {species.map((s) => {
                  const counts = speciesCounts.get(s.scientific_name) ?? {
                    sequences: 0,
                    organisms: 0,
                  };
                  return (
                    <tr key={s.species_id} className="transition-colors hover:bg-[var(--bg-fill)]">
                      <td className="px-5 py-3.5 font-medium italic text-[var(--text-primary)]">
                        {s.scientific_name}
                      </td>
                      <td className="px-4 py-3.5 text-[var(--text-secondary)]">
                        {s.common_name ?? '—'}
                      </td>
                      <td className="px-4 py-3.5 capitalize text-[var(--text-secondary)]">
                        {s.category}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[var(--text-primary)]">
                        {counts.organisms}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[var(--text-primary)]">
                        {counts.sequences}
                      </td>
                      <td className="px-5 py-3.5 text-right">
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
