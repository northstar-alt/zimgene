import { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { API_DOCS_URL, API_URL } from '../../lib/api';

const SCHEMA_GROUPS = [
  {
    layer: 'Reference Taxa',
    tables: [
      {
        name: 'species',
        role: 'Tracked host organisms (livestock, crop plants) with NCBI Taxonomy IDs.',
      },
      {
        name: 'pathogen',
        role: 'Priority viral, bacterial, fungal, and parasitic disease agents.',
      },
      {
        name: 'collection_site',
        role: 'Zimbabwe provinces, districts, site types, and geographic coordinates.',
      },
    ],
  },
  {
    layer: 'Surveillance & Genomics',
    tables: [
      {
        name: 'organism',
        role: 'Specimen records linking host species, pathogen, site, date, and health status.',
      },
      {
        name: 'sequence',
        role: 'NCBI accessions, nucleotide sequences, GC%, length, and JSONB feature annotations.',
      },
      {
        name: 'qc',
        role: 'Quality-control review status, coverage metrics, contamination flags, and notes.',
      },
    ],
  },
  {
    layer: 'Governance & Curation',
    tables: [
      {
        name: 'contributor',
        role: 'Researchers and students who curate or submit records.',
      },
      {
        name: 'submission',
        role: 'Tracks draft, submitted, published, and rejected sequence curation states.',
      },
      {
        name: 'audit_log',
        role: 'Immutable JSONB diff log of inserts, updates, and deletes.',
      },
    ],
  },
];

const CURL_SNIPPET = `curl "${API_URL}/sequences?limit=5&offset=0"`;

const PYTHON_SNIPPET = `import requests

base_url = "${API_URL}"
sequences = requests.get(f"{base_url}/sequences", params={"limit": 10}).json()
for seq in sequences:
    print(seq["ncbi_accession"], seq["sequence_length"], seq["gc_content"])`;

export function AboutPage() {
  const [copiedKey, setCopiedKey] = useState<'curl' | 'python' | null>(null);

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
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 space-y-12">
      <header className="space-y-3">
        <p className="font-mono text-xs font-medium uppercase tracking-widest text-[var(--accent)]">
          Methodology &amp; Architecture
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          How ZimGENE curates and serves genomic data
        </h1>
        <p className="text-base leading-relaxed text-[var(--text-secondary)]">
          ZimGENE is an independent student bioinformatics prototype combining automated NCBI GenBank ingestion, a normalized PostgreSQL 18 schema, R-based statistical plotting, and a read-only FastAPI service.
        </p>
      </header>

      {/* Schema Overview */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-[var(--text-primary)]">
          Relational Database Schema (9 Tables)
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {SCHEMA_GROUPS.map((group) => (
            <div
              key={group.layer}
              className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-5 space-y-4"
            >
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                {group.layer}
              </h3>
              <dl className="space-y-3">
                {group.tables.map((t) => (
                  <div key={t.name} className="space-y-1">
                    <dt className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                      {t.name}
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

      {/* Data Sourcing & Limitations */}
      <section className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-6 space-y-3">
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">
          Data Sourcing &amp; Known Limitations
        </h2>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-[var(--text-secondary)]">
          <li>
            <strong className="font-medium text-[var(--text-primary)]">Reference Sequences:</strong>{' '}
            The Python/BioPython ingestion pipeline queries NCBI Entrez for pathogen sequences between 100 bp and 250,000 bp, excluding PDB structures and patent filings. Queries are not filtered by country, so records represent global reference accessions for pathogens affecting Zimbabwe rather than isolates sequenced from local specimens.
          </li>
          <li>
            <strong className="font-medium text-[var(--text-primary)]">Specimen Separation:</strong>{' '}
            Local host-pathogen specimen rows in <code className="font-mono text-xs">organism</code> are displayed in their own dedicated Specimens view inside the explorer and are clearly separated from GenBank reference metadata.
          </li>
          <li>
            <strong className="font-medium text-[var(--text-primary)]">Quality Control:</strong>{' '}
            QC entries mark ingested GenBank accessions as pre-validated; no independent assembly coverage or read-level contamination pipeline is run at this prototype stage.
          </li>
          <li>
            <strong className="font-medium text-[var(--text-primary)]">Hosting Cold Starts:</strong>{' '}
            The public API runs on Render&apos;s free tier and sleeps after periods of inactivity, which can cause an initial 15–60 second wake-up delay.
          </li>
        </ul>
      </section>

      {/* API Quickstart */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold text-[var(--text-primary)]">
            REST API Quickstart
          </h2>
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

        <div className="space-y-4">
          <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--bg-subtle)] px-4 py-2">
              <span className="font-mono text-xs text-[var(--text-muted)]">cURL</span>
              <button
                type="button"
                onClick={() => handleCopy('curl', CURL_SNIPPET)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                {copiedKey === 'curl' ? <Check size={13} /> : <Copy size={13} />}
                {copiedKey === 'curl' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="overflow-x-auto p-4 font-mono text-xs text-[var(--text-primary)]">
              <code>{CURL_SNIPPET}</code>
            </pre>
          </div>

          <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--bg-subtle)] px-4 py-2">
              <span className="font-mono text-xs text-[var(--text-muted)]">Python (requests)</span>
              <button
                type="button"
                onClick={() => handleCopy('python', PYTHON_SNIPPET)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                {copiedKey === 'python' ? <Check size={13} /> : <Copy size={13} />}
                {copiedKey === 'python' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-[var(--text-primary)]">
              <code>{PYTHON_SNIPPET}</code>
            </pre>
          </div>
        </div>

        <div className="pt-2">
          <Link
            to="/app"
            className="inline-flex items-center rounded-md bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
          >
            Launch Database Explorer
          </Link>
        </div>
      </section>
    </div>
  );
}
