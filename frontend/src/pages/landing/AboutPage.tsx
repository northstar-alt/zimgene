import { useState } from 'react';
import { ArrowRight, Check, Copy, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDatabase } from '../../context/DatabaseContext';
import { API_DOCS_URL, API_URL } from '../../lib/api';

const CURL_SNIPPET = `curl "${API_URL}/sequences?limit=5&offset=0"`;

const PYTHON_SNIPPET = `import requests

base_url = "${API_URL}"
sequences = requests.get(f"{base_url}/sequences", params={"limit": 10}).json()
for seq in sequences:
    print(seq["ncbi_accession"], seq["sequence_length"], seq["gc_content"])`;

const API_ENDPOINTS = [
  { method: 'GET', path: '/sequences', summary: 'Paginated nucleotide records with length, GC%, and scale.' },
  { method: 'GET', path: '/sequences/{id}', summary: 'Full sequence detail including raw sequence and JSONB features.' },
  { method: 'GET', path: '/pathogens', summary: 'Priority livestock and crop disease agents with NCBI TaxID.' },
  { method: 'GET', path: '/species', summary: 'Agricultural host species directory and category metadata.' },
  { method: 'GET', path: '/organisms', summary: 'Surveillance specimen records linked to hosts and sites.' },
  { method: 'GET', path: '/collection_sites', summary: 'Zimbabwe sampling sites with province, district, and coordinates.' },
  { method: 'GET', path: '/qc', summary: 'Quality control status, coverage metrics, and contamination flags.' },
];

export function AboutPage() {
  const { status, stats } = useDatabase();
  const [copiedKey, setCopiedKey] = useState<'curl' | 'python' | null>(null);
  const [workbenchTab, setWorkbenchTab] = useState<'curl' | 'python' | 'endpoints'>('curl');

  const isReady = status === 'ready';

  const schemaGroups = [
    {
      layer: 'Reference Taxa',
      tables: [
        {
          name: 'species',
          count: isReady ? stats.counts.species : null,
          role: 'Tracked host organisms (livestock, crop plants) with NCBI Taxonomy IDs.',
        },
        {
          name: 'pathogen',
          count: isReady ? stats.counts.pathogens : null,
          role: 'Priority viral, bacterial, fungal, and parasitic disease agents.',
        },
        {
          name: 'collection_site',
          count: isReady ? stats.counts.collection_sites : null,
          role: 'Zimbabwe provinces, districts, site types, and geographic coordinates.',
        },
      ],
    },
    {
      layer: 'Surveillance & Genomics',
      tables: [
        {
          name: 'organism',
          count: isReady ? stats.counts.organisms : null,
          role: 'Specimen records linking host species, pathogen, site, date, and health status.',
        },
        {
          name: 'sequence',
          count: isReady ? stats.counts.sequences : null,
          role: 'NCBI accessions, nucleotide sequences, GC%, length, and JSONB feature annotations.',
        },
        {
          name: 'qc',
          count: isReady ? stats.counts.qc : null,
          role: 'Quality-control review status, coverage metrics, contamination flags, and notes.',
        },
      ],
    },
    {
      layer: 'Governance & Curation',
      tables: [
        {
          name: 'contributor',
          count: null,
          role: 'Researchers and students who curate or submit records.',
        },
        {
          name: 'submission',
          count: null,
          role: 'Tracks draft, submitted, published, and rejected sequence curation states.',
        },
        {
          name: 'audit_log',
          count: null,
          role: 'Immutable JSONB diff log of inserts, updates, and deletes.',
        },
      ],
    },
  ];

  const handleCopy = async (key: 'curl' | 'python', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-16 px-4 pb-20 pt-10 sm:px-6 sm:pt-16">
      <header className="space-y-4">
        <h1 className="text-3xl font-semibold tracking-[-0.03em] text-[var(--text-primary)] sm:text-4xl">
          How ZimGENE curates and serves genomic data
        </h1>
        <p className="max-w-3xl text-base leading-relaxed text-[var(--text-secondary)]">
          ZimGENE is an independent student bioinformatics prototype combining automated NCBI GenBank ingestion, a normalized PostgreSQL 18 schema, R-based statistical plotting, and a read-only FastAPI service.
        </p>
      </header>

      {/* Schema Overview inside one spacious Luma card */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold text-[var(--text-primary)]">
            Relational Database Schema (9 Tables)
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Normalized into reference taxa, surveillance genomics, and curation governance layers.
          </p>
        </div>

        <div className="luma-card grid grid-cols-1 gap-8 p-6 sm:p-8 md:grid-cols-3">
          {schemaGroups.map((group) => (
            <div key={group.layer} className="space-y-4">
              <h3 className="text-xs font-semibold text-[var(--accent)]">
                {group.layer}
              </h3>
              <dl className="space-y-4">
                {group.tables.map((t) => (
                  <div key={t.name} className="space-y-1">
                    <dt className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                        {t.name}
                      </span>
                      {t.count !== null ? (
                        <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                          {t.count}
                        </span>
                      ) : null}
                    </dt>
                    <dd className="text-xs leading-relaxed text-[var(--text-secondary)]">
                      {t.role}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </section>

      {/* Data Sourcing & Known Limitations */}
      <section className="space-y-5">
        <h2 className="text-xl font-semibold text-[var(--text-primary)]">
          Data Sourcing &amp; Known Limitations
        </h2>
        <div className="grid grid-cols-1 gap-8 border-t border-[var(--divider)] pt-6 sm:grid-cols-2">
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Reference Sequences
            </h3>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              The Python/BioPython ingestion pipeline queries NCBI Entrez for pathogen sequences between 100 bp and 250,000 bp, excluding PDB structures and patent filings. Queries are not filtered by country, so records represent global reference accessions rather than isolates sequenced from local specimens.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Specimen Separation
            </h3>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              Local host-pathogen specimen rows in <code className="font-mono text-xs">organism</code> are displayed in their own dedicated Specimens view inside the explorer and are clearly separated from GenBank reference metadata.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Quality Control
            </h3>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              QC entries mark ingested GenBank accessions as pre-validated; no independent assembly coverage or read-level contamination pipeline is run at this prototype stage.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Hosting Cold Starts
            </h3>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              The public API runs on Render&apos;s free tier and sleeps after periods of inactivity, which can cause an initial 15–60 second wake-up delay.
            </p>
          </div>
        </div>
      </section>

      {/* REST API Quickstart */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-[var(--text-primary)]">
              REST API Quickstart
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Read-only public JSON endpoints backed by FastAPI.
            </p>
          </div>
          <a
            href={API_DOCS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent)] hover:underline"
          >
            Interactive Swagger Docs
            <ExternalLink size={14} />
          </a>
        </div>

        <div className="luma-card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--divider)] px-5 py-3">
            <div className="luma-segmented inline-flex gap-0.5 text-xs">
              {[
                { id: 'curl', label: 'cURL' },
                { id: 'python', label: 'Python' },
                { id: 'endpoints', label: 'Endpoints' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setWorkbenchTab(tab.id as 'curl' | 'python' | 'endpoints')}
                  className={`rounded-lg px-3 py-1 font-mono text-[11px] font-medium transition-colors ${
                    workbenchTab === tab.id
                      ? 'luma-segment-active'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {workbenchTab !== 'endpoints' ? (
              <button
                type="button"
                onClick={() =>
                  handleCopy(
                    workbenchTab,
                    workbenchTab === 'curl' ? CURL_SNIPPET : PYTHON_SNIPPET
                  )
                }
                className="luma-btn-secondary inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium"
              >
                {copiedKey === workbenchTab ? (
                  <Check size={13} className="text-[var(--accent)]" />
                ) : (
                  <Copy size={13} />
                )}
                {copiedKey === workbenchTab ? 'Copied' : 'Copy'}
              </button>
            ) : null}
          </div>

          {workbenchTab === 'endpoints' ? (
            <div className="divide-y divide-[var(--divider)]">
              {API_ENDPOINTS.map((ep) => (
                <div
                  key={ep.path}
                  className="flex flex-col gap-1 px-5 py-3.5 text-xs sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-[11px] font-semibold text-[var(--accent)]">
                      {ep.method}
                    </span>
                    <code className="font-mono font-medium text-[var(--text-primary)]">
                      {ep.path}
                    </code>
                  </div>
                  <span className="text-[var(--text-secondary)]">{ep.summary}</span>
                </div>
              ))}
            </div>
          ) : (
            <pre className="overflow-x-auto bg-[var(--bg-fill)] p-5 font-mono text-xs leading-relaxed text-[var(--text-primary)]">
              <code>{workbenchTab === 'curl' ? CURL_SNIPPET : PYTHON_SNIPPET}</code>
            </pre>
          )}
        </div>

        <div className="pt-2">
          <Link
            to="/app"
            className="luma-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold"
          >
            Launch Database Explorer
            <ArrowRight size={14} />
          </Link>
        </div>
      </section>
    </div>
  );
}
