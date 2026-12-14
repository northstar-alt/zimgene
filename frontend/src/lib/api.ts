import type {
  CollectionSite,
  Organism,
  Pathogen,
  QcRecord,
  SequenceDetail,
  SequenceSummary,
  Species,
} from '../types/api';

export const API_URL = (
  import.meta.env.VITE_API_URL || 'https://zimgene.onrender.com'
).replace(/\/+$/, '');

export const API_DOCS_URL = `${API_URL}/docs`;

async function fetchJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, { signal });
  if (!response.ok) {
    throw new Error(`Request to ${path} failed (${response.status})`);
  }
  return response.json() as Promise<T>;
}

async function fetchAllPaginated<T>(
  endpoint: string,
  signal?: AbortSignal,
  pageSize = 500
): Promise<T[]> {
  const all: T[] = [];
  let offset = 0;

  while (true) {
    const separator = endpoint.includes('?') ? '&' : '?';
    const page = await fetchJson<T[]>(
      `${endpoint}${separator}limit=${pageSize}&offset=${offset}`,
      signal
    );
    all.push(...page);
    if (page.length < pageSize) {
      break;
    }
    offset += pageSize;
  }

  return all;
}

export interface RawDatabaseSnapshot {
  species: Species[];
  pathogens: Pathogen[];
  organisms: Organism[];
  sequences: SequenceSummary[];
  sites: CollectionSite[];
  qc: QcRecord[];
}

export async function fetchDatabaseSnapshot(
  signal?: AbortSignal
): Promise<RawDatabaseSnapshot> {
  const [species, pathogens, organisms, sequences, sites, qc] = await Promise.all([
    fetchAllPaginated<Species>('/species', signal),
    fetchAllPaginated<Pathogen>('/pathogens', signal),
    fetchAllPaginated<Organism>('/organisms', signal),
    fetchAllPaginated<SequenceSummary>('/sequences', signal),
    fetchAllPaginated<CollectionSite>('/collection_site', signal),
    fetchAllPaginated<QcRecord>('/qc', signal),
  ]);

  return { species, pathogens, organisms, sequences, sites, qc };
}

export async function fetchSequenceById(
  sequenceId: number,
  signal?: AbortSignal
): Promise<SequenceDetail> {
  return fetchJson<SequenceDetail>(`/sequences/${sequenceId}`, signal);
}
