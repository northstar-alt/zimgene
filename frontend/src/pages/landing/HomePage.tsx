import { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { ConnectionBanner } from '../../components/ConnectionBanner';
import { ZimbabweSitesMap } from '../../components/ZimbabweSitesMap';
import { useDatabase } from '../../context/DatabaseContext';
import { useTheme } from '../../context/ThemeContext';
import { getPathogenChartColor, getPathogenShortCode } from '../../lib/pathogenTheme';

interface PriorityPathogenItem {
  scientificName: string;
  shortCode: string;
  genomeClass: string;
  hostCommon: string;
  hostScientific: string;
  category: 'Livestock' | 'Crop';
  summary: string;
}

const PRIORITY_PATHOGENS: PriorityPathogenItem[] = [
  {
    scientificName: 'Foot-and-mouth disease virus',
    shortCode: 'FMDV',
    genomeClass: 'ssRNA · ~8.2 kb',
    hostCommon: 'Cattle',
    hostScientific: 'Bos taurus',
    category: 'Livestock',
    summary:
      'Picornavirus causing vesicular disease in cloven-hoofed livestock, affecting herd productivity and regional trade.',
  },
  {
    scientificName: 'African swine fever virus',
    shortCode: 'ASFV',
    genomeClass: 'dsDNA · ~185 kb',
    hostCommon: 'Domestic pig',
    hostScientific: 'Sus scrofa',
    category: 'Livestock',
    summary:
      'Large double-stranded DNA virus responsible for severe hemorrhagic fever in domestic and wild pigs.',
  },
  {
    scientificName: 'Maize streak virus',
    shortCode: 'MSV',
    genomeClass: 'ssDNA · ~2.7 kb',
    hostCommon: 'Maize',
    hostScientific: 'Zea mays',
    category: 'Crop',
    summary:
      'Mastrevirus transmitted by leafhoppers, causing chlorotic streaking and yield loss across sub-Saharan maize fields.',
  },
  {
    scientificName: 'Tobacco mosaic virus',
    shortCode: 'TMV',
    genomeClass: 'ssRNA · ~6.4 kb',
    hostCommon: 'Tobacco',
    hostScientific: 'Nicotiana tabacum',
    category: 'Crop',
    summary:
      'Tobamovirus infecting solanaceous crops, characterized by leaf mottling and high environmental stability.',
  },
];

const PIPELINE_STEPS = [
  {
    step: '1',
    title: 'NCBI Entrez Ingestion',
    detail:
      'BioPython queries GenBank nucleotide records for priority pathogens (100–250,000 bp, excluding PDB and patent records) and extracts sequences and feature tables.',
  },
  {
    step: '2',
    title: 'PostgreSQL Normalization',
    detail:
      'Records are stored across a 9-table schema separating hosts, pathogens, collection sites, specimen metadata, sequences, JSONB annotations, QC, and audit logs.',
  },
  {
    step: '3',
    title: 'Read-Only FastAPI Service',
    detail:
      'A public HTTPS REST API exposes paginated endpoints with filtering and full sequence detail retrieval for downstream analysis and R scripts.',
  },
  {
    step: '4',
    title: 'Interactive Sequence Explorer',
    detail:
      'Researchers filter reference sequences by scale, GC content, and QC status, inspect GenBank qualifiers, and export FASTA or CSV datasets.',
  },
];

export function HomePage() {
  const { status, stats, sites } = useDatabase();
  const { theme } = useTheme();
  const navigate = useNavigate();

  const isReady = status === 'ready';

  const pathogenStatsByName = useMemo(
    () => new Map(stats.sequencesByPathogen.map((item) => [item.pathogen_name, item])),
    [stats.sequencesByPathogen]
  );

  return (
    <div className="mx-auto max-w-6xl space-y-20 px-4 pb-20 pt-10 sm:px-6 sm:pt-16">
      <ConnectionBanner />

      {/* Calm Luma Split Hero */}
      <section className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <h1 className="text-4xl font-semibold tracking-[-0.03em] text-[var(--text-primary)] sm:text-5xl sm:leading-[1.08]">
            Curated reference genomes for Zimbabwe&apos;s livestock and crop pathogens.
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
            ZimGENE brings together NCBI GenBank nucleotide records, parsed feature annotations, GC metrics, and prototype surveillance metadata in a calm, filterable workbench.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to="/app"
              className="luma-btn-primary inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold"
            >
              Open Database Explorer
              <ArrowRight size={15} />
            </Link>
            <Link
              to="/about"
              className="luma-btn-secondary inline-flex items-center gap-2 px-6 py-3 text-sm font-medium"
            >
              Methodology &amp; API
            </Link>
          </div>
        </div>

        {/* Floating Luma Surveillance Map Island */}
        <div className="lg:col-span-5">
          <div className="luma-card p-5 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--text-primary)]">
                Zimbabwe Collection Sites
              </span>
              <Link
                to="/app/sites"
                className="font-mono text-[11px] tabular-nums text-[var(--accent)] hover:underline"
              >
                {isReady ? `${sites.length} sites` : 'View map'}
              </Link>
            </div>
            <ZimbabweSitesMap
              compact
              sites={sites}
              selectedSiteId={null}
              onSelectSite={() => navigate('/app/sites')}
            />
          </div>
        </div>
      </section>

      {/* Open Typographic Counts Row (Zero Boxes) */}
      <section aria-label="Database summary metrics" className="border-y border-[var(--divider)] py-8">
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-5">
          {[
            { label: 'Reference Sequences', value: stats.counts.sequences },
            { label: 'Priority Pathogens', value: stats.counts.pathogens },
            { label: 'Host Species', value: stats.counts.species },
            { label: 'Specimen Records', value: stats.counts.organisms },
            { label: 'Collection Sites', value: stats.counts.collection_sites },
          ].map((metric) => (
            <div key={metric.label}>
              <div className="font-mono text-3xl font-semibold tabular-nums text-[var(--text-primary)]">
                {isReady ? metric.value.toLocaleString() : '—'}
              </div>
              <div className="mt-1 text-xs text-[var(--text-secondary)]">{metric.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Priority Pathogens */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
              Priority Pathogens &amp; Hosts
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Select any tracked agent to open filtered reference sequences.
            </p>
          </div>
          <Link
            to="/app/sequences"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent)] hover:underline"
          >
            Browse all sequences
            <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {PRIORITY_PATHOGENS.map((card, idx) => {
            const liveStat = pathogenStatsByName.get(card.scientificName);
            const code = getPathogenShortCode(card.scientificName);
            const color = getPathogenChartColor(card.scientificName, theme, idx);
            const medianGc = liveStat?.median_gc ?? null;

            return (
              <Link
                key={card.scientificName}
                to={`/app/sequences?pathogen=${encodeURIComponent(card.scientificName)}`}
                className="luma-card-interactive group flex flex-col justify-between p-6 space-y-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold" style={{ color }}>
                      {code} · {card.genomeClass}
                    </span>
                    <span className="text-[var(--text-muted)]">
                      {card.category} · {card.hostCommon}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold italic text-[var(--text-primary)]">
                      {card.scientificName}
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                      Host: <span className="italic">{card.hostScientific}</span>
                    </p>
                  </div>

                  <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                    {card.summary}
                  </p>
                </div>

                <div className="space-y-2.5 pt-1">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-fill)]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${medianGc !== null ? Math.min(100, Math.max(8, medianGc)) : 0}%`,
                        backgroundColor: color,
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono tabular-nums text-[var(--text-muted)]">
                      {isReady && liveStat
                        ? `${liveStat.count} sequences${
                            medianGc !== null ? ` · ${medianGc.toFixed(1)}% median GC` : ''
                          }`
                        : 'Reference dataset'}
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-[var(--accent)] group-hover:underline">
                      Filter
                      <ArrowRight size={13} />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Open-Air Pipeline */}
      <section className="space-y-8">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            How ZimGENE Works
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            From public GenBank retrieval to relational curation and interactive inspection.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {PIPELINE_STEPS.map((item) => (
            <div key={item.step} className="space-y-2 border-t border-[var(--divider)] pt-4">
              <div className="font-mono text-xs font-medium text-[var(--accent)]">
                Step {item.step}
              </div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">{item.title}</h3>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Provenance & Scope Notice */}
      <section className="luma-card p-6 sm:p-8 space-y-3">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">
          Data Provenance &amp; Scope Notice
        </h2>
        <p className="max-w-4xl text-sm leading-relaxed text-[var(--text-secondary)]">
          Sequence records in ZimGENE are pulled from NCBI GenBank as reference genomes and fragments for pathogens of agricultural importance to Zimbabwe. In this prototype, sequences are linked to representative local host-pathogen pairs in the schema rather than isolated from the listed field specimens; actual GenBank country/origin qualifiers are surfaced inside the Sequence Inspector. Quality control records mark NCBI accessions as pre-validated without independent read-coverage analysis.
        </p>
        <div className="pt-1">
          <Link
            to="/about"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] hover:underline"
          >
            Read full methodology &amp; schema documentation
            <ArrowRight size={13} />
          </Link>
        </div>
      </section>
    </div>
  );
}
