import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ConnectionBanner } from '../../components/ConnectionBanner';
import { useDatabase } from '../../context/DatabaseContext';
import { getPathogenShortCode } from '../../lib/pathogenTheme';

interface PriorityPathogenCard {
  scientificName: string;
  shortCode: string;
  hostCommon: string;
  hostScientific: string;
  category: 'Livestock' | 'Crop';
  summary: string;
}

const PRIORITY_PATHOGENS: PriorityPathogenCard[] = [
  {
    scientificName: 'Foot-and-mouth disease virus',
    shortCode: 'FMDV',
    hostCommon: 'Cattle',
    hostScientific: 'Bos taurus',
    category: 'Livestock',
    summary:
      'Picornavirus causing vesicular disease in cloven-hoofed livestock, affecting herd productivity and regional trade.',
  },
  {
    scientificName: 'African swine fever virus',
    shortCode: 'ASFV',
    hostCommon: 'Domestic pig',
    hostScientific: 'Sus scrofa',
    category: 'Livestock',
    summary:
      'Large double-stranded DNA virus (~170–190 kb) responsible for severe hemorrhagic fever in domestic and wild pigs.',
  },
  {
    scientificName: 'Maize streak virus',
    shortCode: 'MSV',
    hostCommon: 'Maize',
    hostScientific: 'Zea mays',
    category: 'Crop',
    summary:
      'Mastrevirus transmitted by leafhoppers, causing chlorotic streaking and yield loss across sub-Saharan maize fields.',
  },
  {
    scientificName: 'Tobacco mosaic virus',
    shortCode: 'TMV',
    hostCommon: 'Tobacco',
    hostScientific: 'Nicotiana tabacum',
    category: 'Crop',
    summary:
      'Tobamovirus infecting solanaceous crops, characterized by leaf mottling and high environmental stability.',
  },
];

const PIPELINE_STEPS = [
  {
    step: '01',
    title: 'NCBI Entrez Ingestion',
    detail:
      'BioPython queries GenBank nucleotide records for priority pathogens (100–250,000 bp, excluding PDB and patent records) and extracts raw sequences and feature tables.',
  },
  {
    step: '02',
    title: 'PostgreSQL Normalization',
    detail:
      'Records are stored across a 9-table relational schema separating hosts, pathogens, collection sites, specimen metadata, sequences, JSONB annotations, QC, and audit logs.',
  },
  {
    step: '03',
    title: 'Read-Only FastAPI Service',
    detail:
      'A public HTTPS REST API exposes paginated endpoints with filtering and full sequence detail retrieval for downstream analysis and R scripts.',
  },
  {
    step: '04',
    title: 'Interactive Explorer',
    detail:
      'Researchers filter reference sequences by scale, GC content, and QC status, inspect GenBank feature annotations, and export FASTA or CSV datasets.',
  },
];

export function HomePage() {
  const { status, stats } = useDatabase();
  const isReady = status === 'ready';

  const pathogenStatsByName = new Map(
    stats.sequencesByPathogen.map((item) => [item.pathogen_name, item])
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 space-y-16">
      <ConnectionBanner />

      {/* Hero */}
      <section className="max-w-3xl space-y-6">
        <p className="font-mono text-xs font-medium uppercase tracking-widest text-[var(--accent)]">
          Agricultural Pathogen Genomics Reference
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl sm:leading-[1.12]">
          Curated reference genomes for Zimbabwe&apos;s livestock and crop pathogens.
        </h1>
        <p className="text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
          ZimGENE brings together NCBI GenBank nucleotide records, feature annotations, GC metrics, and prototype surveillance metadata into an open, filterable explorer and REST API.
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Link
            to="/app"
            className="inline-flex items-center gap-2 rounded-md bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)]"
          >
            Open Database Explorer
            <ArrowRight size={15} />
          </Link>
          <Link
            to="/about"
            className="inline-flex items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
          >
            Methodology &amp; API
          </Link>
        </div>
      </section>

      {/* Live Metrics Strip */}
      <section aria-label="Database summary metrics">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {[
            { label: 'Reference Sequences', value: stats.counts.sequences },
            { label: 'Priority Pathogens', value: stats.counts.pathogens },
            { label: 'Host Species', value: stats.counts.species },
            { label: 'Specimen Records', value: stats.counts.organisms },
            { label: 'Collection Sites', value: stats.counts.collection_sites },
          ].map((metric) => (
            <div
              key={metric.label}
              className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-4"
            >
              <div className="text-xs text-[var(--text-muted)]">{metric.label}</div>
              <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
                {isReady ? metric.value.toLocaleString() : '—'}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Priority Pathogens */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
              Priority Pathogens &amp; Hosts
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Jump directly into filtered reference sequences for each tracked agricultural pathogen.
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
          {PRIORITY_PATHOGENS.map((card) => {
            const liveStat = pathogenStatsByName.get(card.scientificName);
            const code = getPathogenShortCode(card.scientificName);
            return (
              <div
                key={card.scientificName}
                className="flex flex-col justify-between rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold tracking-wider text-[var(--accent)]">
                      {code}
                    </span>
                    <span className="rounded border border-[var(--border)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                      {card.category} · {card.hostCommon}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-base font-semibold italic text-[var(--text-primary)]">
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

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-3.5 text-xs">
                  <div className="font-mono tabular-nums text-[var(--text-muted)]">
                    {isReady && liveStat ? (
                      <>
                        {liveStat.count} sequences
                        {liveStat.median_gc !== null ? ` · ${liveStat.median_gc.toFixed(1)}% median GC` : ''}
                      </>
                    ) : (
                      'Reference dataset'
                    )}
                  </div>
                  <Link
                    to={`/app/sequences?pathogen=${encodeURIComponent(card.scientificName)}`}
                    className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline"
                  >
                    Filter sequences
                    <ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Pipeline */}
      <section className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            How ZimGENE Works
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            From public GenBank retrieval to relational curation and interactive sequence inspection.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PIPELINE_STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-5 space-y-2.5"
            >
              <div className="font-mono text-xs font-semibold text-[var(--accent)]">
                {item.step}
              </div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                {item.title}
              </h3>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Transparency & Data Scope */}
      <section className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-6 space-y-3">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">
          Data Provenance &amp; Scope Notice
        </h2>
        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
          Sequence records in ZimGENE are pulled from NCBI GenBank as reference genomes and fragments for pathogens of agricultural importance to Zimbabwe. In this prototype, sequences are linked to representative local host-pathogen pairs in the schema rather than isolated from the listed field specimens; actual GenBank country/origin qualifiers are surfaced inside the Sequence Inspector. Quality control records mark NCBI accessions as pre-validated without independent read-coverage analysis.
        </p>
        <div>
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
