import { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { useDatabase } from '../../context/DatabaseContext';
import { useTheme } from '../../context/ThemeContext';
import { useAppExplorerContext } from '../../layouts/AppLayout';
import { getPathogenChartColor, getPathogenShortCode } from '../../lib/pathogenTheme';
import type { EnrichedSequence } from '../../types/api';

interface ScatterPoint {
  sequence_id: number;
  ncbi_accession: string;
  pathogen_name: string;
  short_code: string;
  sequence_length: number;
  gc_content: number;
  scale: string;
}

export function DashboardPage() {
  const { status, stats, sequences } = useDatabase();
  const { theme } = useTheme();
  const { openSequenceDrawer } = useAppExplorerContext();
  const navigate = useNavigate();

  const isDark = theme === 'dark';
  const gridColor = isDark ? '#263044' : '#E2E8F0';
  const axisTickColor = isDark ? '#94A3B8' : '#475569';
  const tooltipBg = isDark ? '#111827' : '#FFFFFF';
  const tooltipBorder = isDark ? '#37455F' : '#CBD5E1';
  const tooltipText = isDark ? '#F1F5F9' : '#0F172A';

  const barData = useMemo(
    () =>
      stats.sequencesByPathogen.map((item, idx) => ({
        ...item,
        color: getPathogenChartColor(item.pathogen_name, theme, idx),
      })),
    [stats.sequencesByPathogen, theme]
  );

  const scatterGroups = useMemo(() => {
    const grouped = new Map<string, ScatterPoint[]>();
    for (const seq of sequences as EnrichedSequence[]) {
      if (seq.gc_content === null || seq.sequence_length <= 0) continue;
      const key = seq.pathogen_name ?? 'Unspecified';
      const arr = grouped.get(key) ?? [];
      arr.push({
        sequence_id: seq.sequence_id,
        ncbi_accession: seq.ncbi_accession,
        pathogen_name: key,
        short_code: getPathogenShortCode(key),
        sequence_length: seq.sequence_length,
        gc_content: seq.gc_content,
        scale: seq.scale === 'genome' ? 'Genome-scale (>= 1 kb)' : 'Fragment (< 1 kb)',
      });
      grouped.set(key, arr);
    }
    return Array.from(grouped.entries()).map(([pathogenName, points], idx) => ({
      pathogenName,
      shortCode: getPathogenShortCode(pathogenName),
      color: getPathogenChartColor(pathogenName, theme, idx),
      points,
    }));
  }, [sequences, theme]);

  const livestockCount =
    stats.speciesByCategory.find((c) => c.category === 'livestock')?.count ?? 0;
  const plantCount =
    stats.speciesByCategory.find((c) => c.category === 'plant')?.count ?? 0;

  const isReady = status === 'ready';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Database Dashboard
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Aggregated metrics across reference sequences, host taxa, surveillance specimens, and quality control.
          </p>
        </div>
        <Link
          to="/app/sequences"
          className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
        >
          Explore Sequences
          <ArrowRight size={14} />
        </Link>
      </div>

      {/* 6 KPI Cards */}
      <section aria-label="Key metrics" className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-4">
          <div className="text-xs text-[var(--text-muted)]">Reference Sequences</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
            {isReady ? stats.counts.sequences.toLocaleString() : '—'}
          </div>
          <div className="mt-1 text-[11px] tabular-nums text-[var(--text-secondary)]">
            {isReady
              ? `${stats.genomeCount} genome · ${stats.fragmentCount} fragment`
              : 'Loading'}
          </div>
        </div>

        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-4">
          <div className="text-xs text-[var(--text-muted)]">Priority Pathogens</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
            {isReady ? stats.counts.pathogens : '—'}
          </div>
          <div className="mt-1 text-[11px] text-[var(--text-secondary)]">
            Tracked viral &amp; microbial agents
          </div>
        </div>

        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-4">
          <div className="text-xs text-[var(--text-muted)]">Host Species</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
            {isReady ? stats.counts.species : '—'}
          </div>
          <div className="mt-1 text-[11px] tabular-nums text-[var(--text-secondary)]">
            {isReady ? `${livestockCount} livestock · ${plantCount} plant` : 'Loading'}
          </div>
        </div>

        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-4">
          <div className="text-xs text-[var(--text-muted)]">Specimen Records</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
            {isReady ? stats.counts.organisms : '—'}
          </div>
          <div className="mt-1 text-[11px] text-[var(--text-secondary)]">
            Surveillance organism entries
          </div>
        </div>

        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-4">
          <div className="text-xs text-[var(--text-muted)]">Collection Sites</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
            {isReady ? stats.counts.collection_sites : '—'}
          </div>
          <div className="mt-1 text-[11px] text-[var(--text-secondary)]">
            Sites across Zimbabwe
          </div>
        </div>

        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-4">
          <div className="text-xs text-[var(--text-muted)]">QC Pass Rate</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
            {isReady && stats.qcPassRate !== null ? `${stats.qcPassRate}%` : '—'}
          </div>
          <div className="mt-1 text-[11px] tabular-nums text-[var(--text-secondary)]">
            {isReady && stats.medianGc !== null
              ? `Median GC ${stats.medianGc.toFixed(1)}%`
              : 'Loading'}
          </div>
        </div>
      </section>

      {/* Primary Charts */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Bar chart: Sequences per Pathogen */}
        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-5">
          <div className="mb-4 flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Sequences per Pathogen
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Click any bar to filter the sequence explorer by that pathogen.
              </p>
            </div>
          </div>
          <div className="h-72 w-full">
            {isReady && barData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis
                    dataKey="short_code"
                    tick={{ fill: axisTickColor, fontSize: 12 }}
                    axisLine={{ stroke: gridColor }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: axisTickColor, fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)' }}
                    contentStyle={{
                      backgroundColor: tooltipBg,
                      borderColor: tooltipBorder,
                      color: tooltipText,
                      borderRadius: '6px',
                      fontSize: '12px',
                    }}
                    formatter={(value) => [`${value} sequences`, 'Count']}
                    labelFormatter={(_, payload) => {
                      const row = payload?.[0]?.payload as { pathogen_name?: string } | undefined;
                      return row?.pathogen_name ?? '';
                    }}
                  />
                  <Bar
                    dataKey="count"
                    radius={[4, 4, 0, 0]}
                    cursor="pointer"
                    onClick={(data) => {
                      const pName = (data as { pathogen_name?: string })?.pathogen_name;
                      if (pName) {
                        navigate(`/app/sequences?pathogen=${encodeURIComponent(pName)}`);
                      }
                    }}
                  >
                    {barData.map((entry) => (
                      <Cell key={entry.pathogen_name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-[var(--text-muted)]">
                {status === 'loading' ? 'Loading chart data...' : 'No sequence data available.'}
              </div>
            )}
          </div>
        </div>

        {/* Scatter chart: GC Content vs Sequence Length (log10) */}
        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-5">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                GC Content vs. Sequence Length
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Log-scale nucleotide length (bp) vs. GC%. Click any point to inspect the record.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 text-[11px] text-[var(--text-secondary)]">
              {scatterGroups.map((g) => (
                <span key={g.pathogenName} className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: g.color }}
                  />
                  <span className="font-mono">{g.shortCode}</span>
                </span>
              ))}
            </div>
          </div>
          <div className="h-72 w-full">
            {isReady && scatterGroups.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 8, right: 16, left: -10, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis
                    type="number"
                    dataKey="sequence_length"
                    name="Length"
                    scale="log"
                    domain={['auto', 'auto']}
                    tickFormatter={(v) =>
                      Number(v) >= 1000 ? `${Math.round(Number(v) / 1000)}k` : String(v)
                    }
                    tick={{ fill: axisTickColor, fontSize: 11 }}
                    axisLine={{ stroke: gridColor }}
                    tickLine={false}
                  />
                  <YAxis
                    type="number"
                    dataKey="gc_content"
                    name="GC %"
                    domain={['auto', 'auto']}
                    unit="%"
                    tick={{ fill: axisTickColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <ZAxis range={[48, 48]} />
                  <Tooltip
                    cursor={{ strokeDasharray: '3 3', stroke: axisTickColor }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const pt = payload[0].payload as ScatterPoint;
                      return (
                        <div className="rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-2 text-xs shadow-sm">
                          <div className="font-mono font-semibold text-[var(--text-primary)]">
                            {pt.ncbi_accession}
                          </div>
                          <div className="italic text-[var(--text-secondary)]">
                            {pt.pathogen_name}
                          </div>
                          <div className="mt-1 font-mono tabular-nums text-[var(--text-muted)]">
                            {pt.sequence_length.toLocaleString()} bp · {pt.gc_content.toFixed(2)}% GC
                          </div>
                          <div className="text-[11px] text-[var(--text-muted)]">{pt.scale}</div>
                        </div>
                      );
                    }}
                  />
                  {scatterGroups.map((group) => (
                    <Scatter
                      key={group.pathogenName}
                      name={group.shortCode}
                      data={group.points}
                      fill={group.color}
                      cursor="pointer"
                      onClick={(point) => {
                        const seqId = (point as unknown as ScatterPoint)?.sequence_id;
                        if (seqId) openSequenceDrawer(seqId);
                      }}
                    />
                  ))}
                </ScatterChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-[var(--text-muted)]">
                {status === 'loading' ? 'Loading scatter plot...' : 'No sequence data available.'}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Secondary Panels: Pathogen Summary Table & Specimen Breakdown */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Pathogen Genomic Summary
            </h2>
            <Link
              to="/app/catalog"
              className="text-xs font-medium text-[var(--accent)] hover:underline"
            >
              View taxa catalog
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border)] text-[var(--text-muted)]">
                  <th className="py-2 pr-3 font-medium">Pathogen</th>
                  <th className="px-3 py-2 text-right font-medium">Sequences</th>
                  <th className="px-3 py-2 text-right font-medium">Genomes / Frag</th>
                  <th className="px-3 py-2 text-right font-medium">Median GC%</th>
                  <th className="pl-3 py-2 text-right font-medium">Length Range (bp)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {stats.sequencesByPathogen.map((row) => (
                  <tr
                    key={row.pathogen_name}
                    className="transition-colors hover:bg-[var(--bg-subtle)]"
                  >
                    <td className="py-2.5 pr-3">
                      <Link
                        to={`/app/sequences?pathogen=${encodeURIComponent(row.pathogen_name)}`}
                        className="font-medium italic text-[var(--text-primary)] hover:text-[var(--accent)]"
                      >
                        {row.pathogen_name}
                      </Link>
                      <div className="font-mono text-[11px] text-[var(--text-muted)]">
                        {row.short_code}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[var(--text-primary)]">
                      {row.count}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[var(--text-secondary)]">
                      {row.genome_count} / {row.fragment_count}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[var(--text-primary)]">
                      {row.median_gc !== null ? `${row.median_gc.toFixed(1)}%` : '—'}
                    </td>
                    <td className="pl-3 py-2.5 text-right font-mono tabular-nums text-[var(--text-secondary)]">
                      {row.min_length !== null && row.max_length !== null
                        ? `${row.min_length.toLocaleString()}–${row.max_length.toLocaleString()}`
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-5 space-y-5">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Specimen Host Status
              </h2>
              <Link
                to="/app/organisms"
                className="text-xs font-medium text-[var(--accent)] hover:underline"
              >
                Specimens
              </Link>
            </div>
            <div className="mt-3 space-y-2.5">
              {stats.organismsByStatus.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">No specimen records loaded.</p>
              ) : (
                stats.organismsByStatus.map((item) => {
                  const pct =
                    stats.counts.organisms > 0
                      ? Math.round((item.count / stats.counts.organisms) * 100)
                      : 0;
                  return (
                    <div key={item.host_status} className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="capitalize text-[var(--text-secondary)]">
                          {item.host_status}
                        </span>
                        <span className="font-mono tabular-nums text-[var(--text-primary)]">
                          {item.count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                        <div
                          className="h-full bg-[var(--accent)]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="border-t border-[var(--border)] pt-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                QC Status Summary
              </h2>
              <Link
                to="/app/qc"
                className="text-xs font-medium text-[var(--accent)] hover:underline"
              >
                QC Ledger
              </Link>
            </div>
            <div className="mt-3 space-y-2">
              {stats.qcByStatus.map((item) => (
                <div
                  key={item.qc_status}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="capitalize text-[var(--text-secondary)]">
                    {item.qc_status}
                  </span>
                  <span className="font-mono tabular-nums text-[var(--text-primary)]">
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
