import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { fetchDatabaseSnapshot, fetchSequenceById } from '../lib/api';
import { getPathogenShortCode } from '../lib/pathogenTheme';
import type {
  CollectionSite,
  DashboardStats,
  EnrichedOrganism,
  EnrichedQcRecord,
  EnrichedSequence,
  Pathogen,
  PathogenSummaryStat,
  SequenceDetail,
  SequenceScale,
  Species,
} from '../types/api';

export type LoadStatus = 'idle' | 'loading' | 'ready' | 'error';

interface DatabaseContextValue {
  status: LoadStatus;
  elapsedSeconds: number;
  errorMessage: string | null;
  lastLoadedAt: Date | null;
  species: Species[];
  pathogens: Pathogen[];
  organisms: EnrichedOrganism[];
  sequences: EnrichedSequence[];
  sites: CollectionSite[];
  qcRecords: EnrichedQcRecord[];
  stats: DashboardStats;
  refresh: () => void;
  getSequenceDetail: (sequenceId: number) => Promise<SequenceDetail>;
  sequenceDetailCache: Record<number, SequenceDetail>;
}

const DatabaseContext = createContext<DatabaseContextValue | undefined>(undefined);

function toNumberOrNull(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function computeMedian(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid];
  return Math.round(((sorted[mid - 1] + sorted[mid]) / 2) * 100) / 100;
}

function getScale(length: number | null | undefined): SequenceScale {
  if (length === null || length === undefined || length <= 0) return 'unknown';
  return length >= 1000 ? 'genome' : 'fragment';
}

export function DatabaseProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastLoadedAt, setLastLoadedAt] = useState<Date | null>(null);

  const [species, setSpecies] = useState<Species[]>([]);
  const [pathogens, setPathogens] = useState<Pathogen[]>([]);
  const [organisms, setOrganisms] = useState<EnrichedOrganism[]>([]);
  const [sequences, setSequences] = useState<EnrichedSequence[]>([]);
  const [sites, setSites] = useState<CollectionSite[]>([]);
  const [qcRecords, setQcRecords] = useState<EnrichedQcRecord[]>([]);

  const [sequenceDetailCache, setSequenceDetailCache] = useState<Record<number, SequenceDetail>>({});
  const detailCacheRef = useRef<Record<number, SequenceDetail>>({});
  const abortRef = useRef<AbortController | null>(null);

  const loadAll = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setStatus('loading');
    setErrorMessage(null);
    setElapsedSeconds(0);

    const startTime = Date.now();
    const timer = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);

    try {
      const raw = await fetchDatabaseSnapshot(controller.signal);

      const speciesByName = new Map<string, Species>();
      raw.species.forEach((s) => speciesByName.set(s.scientific_name, s));

      const pathogenByName = new Map<string, Pathogen>();
      raw.pathogens.forEach((p) => pathogenByName.set(p.scientific_name, p));

      const siteById = new Map<number, CollectionSite>();
      raw.sites.forEach((site) => siteById.set(site.site_id, site));

      const enrichedOrganisms: EnrichedOrganism[] = raw.organisms.map((org) => {
        const sp = speciesByName.get(org.species_name);
        const path = org.pathogen_name ? pathogenByName.get(org.pathogen_name) : undefined;
        const site = org.site_id ? siteById.get(org.site_id) : undefined;

        return {
          organism_id: org.organism_id,
          species_name: org.species_name,
          species_common_name: org.species_common_name ?? sp?.common_name ?? null,
          species_category: org.species_category ?? sp?.category ?? 'other',
          pathogen_name: org.pathogen_name,
          pathogen_common_name: org.pathogen_common_name ?? path?.common_name ?? null,
          pathogen_type: org.pathogen_type ?? path?.pathogen_type ?? null,
          site_id: org.site_id ?? null,
          site_name: org.site_name ?? site?.site_name ?? null,
          province: org.province ?? site?.province ?? null,
          district: org.district ?? site?.district ?? null,
          site_type: org.site_type ?? site?.site_type ?? null,
          collection_date: org.collection_date,
          specimen_type: org.specimen_type,
          host_status: org.host_status ?? 'unknown',
          notes: org.notes,
        };
      });

      const orgById = new Map<number, EnrichedOrganism>();
      enrichedOrganisms.forEach((o) => orgById.set(o.organism_id, o));

      // Latest QC record per sequence_id
      const latestQcBySeqId = new Map<number, (typeof raw.qc)[number]>();
      for (const row of raw.qc) {
        const existing = latestQcBySeqId.get(row.sequence_id);
        if (!existing || row.qc_id > existing.qc_id) {
          latestQcBySeqId.set(row.sequence_id, row);
        }
      }

      const enrichedSequences: EnrichedSequence[] = raw.sequences.map((seq) => {
        const org = orgById.get(seq.organism_id);
        const pathName = seq.pathogen_name ?? org?.pathogen_name ?? null;
        const pathObj = pathName ? pathogenByName.get(pathName) : undefined;
        const specName = seq.species_name ?? org?.species_name ?? null;
        const specObj = specName ? speciesByName.get(specName) : undefined;
        const qc = latestQcBySeqId.get(seq.sequence_id);

        const length = seq.sequence_length ?? 0;
        const gc = toNumberOrNull(seq.gc_content);
        const qcStatus = seq.qc_status ?? qc?.qc_status ?? 'unreviewed';

        return {
          sequence_id: seq.sequence_id,
          organism_id: seq.organism_id,
          ncbi_accession: seq.ncbi_accession,
          sequence_type: seq.sequence_type ?? 'unknown',
          sequence_length: length,
          gc_content: gc,
          retrieved_at: seq.retrieved_at,
          scale: getScale(length),
          pathogen_id: seq.pathogen_id ?? pathObj?.pathogen_id ?? null,
          pathogen_name: pathName,
          pathogen_common_name: seq.pathogen_common_name ?? pathObj?.common_name ?? org?.pathogen_common_name ?? null,
          pathogen_type: seq.pathogen_type ?? pathObj?.pathogen_type ?? org?.pathogen_type ?? null,
          species_id: seq.species_id ?? specObj?.species_id ?? null,
          species_name: specName,
          species_common_name: seq.species_common_name ?? specObj?.common_name ?? org?.species_common_name ?? null,
          species_category: seq.species_category ?? specObj?.category ?? org?.species_category ?? null,
          qc_status: qcStatus,
          qc_coverage: toNumberOrNull(seq.qc_coverage ?? qc?.coverage),
          contamination_flag: seq.contamination_flag ?? qc?.contamination_flag ?? null,
          qc_notes: qc?.qc_notes ?? null,
          description: seq.description ?? null,
        };
      });

      const seqById = new Map<number, EnrichedSequence>();
      enrichedSequences.forEach((s) => seqById.set(s.sequence_id, s));

      const enrichedQc: EnrichedQcRecord[] = raw.qc.map((row) => {
        const seq = seqById.get(row.sequence_id);
        return {
          qc_id: row.qc_id,
          sequence_id: row.sequence_id,
          ncbi_accession: seq?.ncbi_accession ?? `SEQ-${row.sequence_id}`,
          pathogen_name: seq?.pathogen_name ?? null,
          species_name: seq?.species_name ?? null,
          sequence_length: seq?.sequence_length ?? null,
          reviewed_by: row.reviewed_by,
          coverage: toNumberOrNull(row.coverage),
          contamination_flag: Boolean(row.contamination_flag),
          qc_status: row.qc_status ?? 'pending',
          qc_notes: row.qc_notes,
          reviewed_at: row.reviewed_at,
        };
      });

      if (!controller.signal.aborted) {
        setSpecies(raw.species);
        setPathogens(raw.pathogens);
        setOrganisms(enrichedOrganisms);
        setSequences(enrichedSequences);
        setSites(raw.sites);
        setQcRecords(enrichedQc);
        setLastLoadedAt(new Date());
        setStatus('ready');
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      const message =
        err instanceof Error
          ? err.message
          : 'Failed to connect to the ZimGENE API.';
      setErrorMessage(message);
      setStatus('error');
    } finally {
      window.clearInterval(timer);
    }
  }, []);

  useEffect(() => {
    loadAll();
    return () => {
      abortRef.current?.abort();
    };
  }, [loadAll]);

  const getSequenceDetail = useCallback(async (sequenceId: number): Promise<SequenceDetail> => {
    const cached = detailCacheRef.current[sequenceId];
    if (cached) return cached;

    const detail = await fetchSequenceById(sequenceId);
    detailCacheRef.current[sequenceId] = detail;
    setSequenceDetailCache((prev) => ({ ...prev, [sequenceId]: detail }));
    return detail;
  }, []);

  const stats: DashboardStats = useMemo(() => {
    const genomeCount = sequences.filter((s) => s.scale === 'genome').length;
    const fragmentCount = sequences.filter((s) => s.scale === 'fragment').length;

    const allGc = sequences
      .map((s) => s.gc_content)
      .filter((gc): gc is number => gc !== null);
    const medianGc = computeMedian(allGc);

    const qcPassCount = qcRecords.filter((q) => q.qc_status === 'pass').length;
    const qcPassRate =
      qcRecords.length > 0
        ? Math.round((qcPassCount / qcRecords.length) * 1000) / 10
        : null;

    const byPathogenMap = new Map<string, EnrichedSequence[]>();
    for (const p of pathogens) {
      byPathogenMap.set(p.scientific_name, []);
    }
    for (const seq of sequences) {
      const key = seq.pathogen_name ?? 'Unspecified';
      const list = byPathogenMap.get(key) ?? [];
      list.push(seq);
      byPathogenMap.set(key, list);
    }

    const pathogenLookup = new Map<string, Pathogen>();
    pathogens.forEach((p) => pathogenLookup.set(p.scientific_name, p));

    const sequencesByPathogen: PathogenSummaryStat[] = Array.from(byPathogenMap.entries())
      .map(([pathogenName, list]) => {
        const gcs = list.map((s) => s.gc_content).filter((v): v is number => v !== null);
        const lengths = list.map((s) => s.sequence_length).filter((v) => v > 0);
        const pInfo = pathogenLookup.get(pathogenName);

        return {
          pathogen_name: pathogenName,
          common_name: pInfo?.common_name ?? list[0]?.pathogen_common_name ?? null,
          short_code: getPathogenShortCode(pathogenName),
          count: list.length,
          genome_count: list.filter((s) => s.scale === 'genome').length,
          fragment_count: list.filter((s) => s.scale === 'fragment').length,
          min_gc: gcs.length ? Math.min(...gcs) : null,
          median_gc: computeMedian(gcs),
          max_gc: gcs.length ? Math.max(...gcs) : null,
          min_length: lengths.length ? Math.min(...lengths) : null,
          max_length: lengths.length ? Math.max(...lengths) : null,
        };
      })
      .sort((a, b) => b.count - a.count || a.pathogen_name.localeCompare(b.pathogen_name));

    const statusCountMap = new Map<string, number>();
    for (const org of organisms) {
      const key = org.host_status || 'unknown';
      statusCountMap.set(key, (statusCountMap.get(key) ?? 0) + 1);
    }
    const organismsByStatus = Array.from(statusCountMap.entries())
      .map(([host_status, count]) => ({ host_status, count }))
      .sort((a, b) => b.count - a.count);

    const categoryCountMap = new Map<string, number>();
    for (const sp of species) {
      categoryCountMap.set(sp.category, (categoryCountMap.get(sp.category) ?? 0) + 1);
    }
    const speciesByCategory = Array.from(categoryCountMap.entries())
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count);

    const qcStatusMap = new Map<string, number>();
    for (const q of qcRecords) {
      qcStatusMap.set(q.qc_status, (qcStatusMap.get(q.qc_status) ?? 0) + 1);
    }
    const qcByStatus = Array.from(qcStatusMap.entries())
      .map(([qc_status, count]) => ({ qc_status, count }))
      .sort((a, b) => b.count - a.count);

    return {
      counts: {
        species: species.length,
        pathogens: pathogens.length,
        organisms: organisms.length,
        sequences: sequences.length,
        collection_sites: sites.length,
        qc: qcRecords.length,
      },
      genomeCount,
      fragmentCount,
      medianGc,
      qcPassRate,
      qcPassCount,
      sequencesByPathogen,
      organismsByStatus,
      speciesByCategory,
      qcByStatus,
    };
  }, [species, pathogens, organisms, sequences, sites, qcRecords]);

  return (
    <DatabaseContext.Provider
      value={{
        status,
        elapsedSeconds,
        errorMessage,
        lastLoadedAt,
        species,
        pathogens,
        organisms,
        sequences,
        sites,
        qcRecords,
        stats,
        refresh: loadAll,
        getSequenceDetail,
        sequenceDetailCache,
      }}
    >
      {children}
    </DatabaseContext.Provider>
  );
}

export function useDatabase(): DatabaseContextValue {
  const ctx = useContext(DatabaseContext);
  if (!ctx) {
    throw new Error('useDatabase must be used within a DatabaseProvider');
  }
  return ctx;
}
