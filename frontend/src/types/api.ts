export interface Species {
  species_id: number;
  scientific_name: string;
  common_name: string | null;
  category: 'livestock' | 'plant' | 'other';
  ncbi_taxon_id: number | null;
  created_at?: string;
}

export interface Pathogen {
  pathogen_id: number;
  scientific_name: string;
  common_name: string | null;
  pathogen_type: 'virus' | 'bacteria' | 'fungus' | 'parasite' | 'protozoa' | 'other';
  ncbi_taxon_id: number | null;
  created_at?: string;
}

export interface Organism {
  organism_id: number;
  species_name: string;
  species_common_name?: string | null;
  species_category?: 'livestock' | 'plant' | 'other' | null;
  pathogen_name: string | null;
  pathogen_common_name?: string | null;
  pathogen_type?: string | null;
  site_id?: number | null;
  site_name?: string | null;
  province?: string | null;
  district?: string | null;
  site_type?: string | null;
  collection_date: string | null;
  specimen_type: string | null;
  host_status: 'healthy' | 'infected' | 'suspected' | 'unknown' | null;
  notes: string | null;
}

export interface SequenceSummary {
  sequence_id: number;
  organism_id: number;
  ncbi_accession: string;
  sequence_type: string | null;
  sequence_length: number | null;
  gc_content: number | string | null;
  retrieved_at: string | null;
  pathogen_id?: number | null;
  pathogen_name?: string | null;
  pathogen_common_name?: string | null;
  pathogen_type?: string | null;
  species_id?: number | null;
  species_name?: string | null;
  species_common_name?: string | null;
  species_category?: 'livestock' | 'plant' | 'other' | null;
  qc_status?: 'pass' | 'fail' | 'pending' | null;
  qc_coverage?: number | string | null;
  contamination_flag?: boolean | null;
  description?: string | null;
}

export interface GenBankFeature {
  type: string;
  location: string;
  qualifiers?: Record<string, string[] | string>;
}

export interface GenBankAnnotations {
  description?: string;
  features?: GenBankFeature[];
}

export interface SequenceDetail extends SequenceSummary {
  raw_sequence: string | null;
  annotations: GenBankAnnotations | null;
  created_at?: string;
  qc_notes?: string | null;
}

export interface CollectionSite {
  site_id: number;
  site_name: string | null;
  province: string | null;
  district: string | null;
  latitude: number | string | null;
  longitude: number | string | null;
  site_type: string | null;
  created_at?: string;
}

export interface QcRecord {
  qc_id: number;
  sequence_id: number;
  reviewed_by: number | null;
  coverage: number | string | null;
  contamination_flag: boolean | null;
  qc_status: 'pass' | 'fail' | 'pending' | null;
  qc_notes: string | null;
  reviewed_at: string | null;
}

export type SequenceScale = 'genome' | 'fragment' | 'unknown';

export interface EnrichedSequence {
  sequence_id: number;
  organism_id: number;
  ncbi_accession: string;
  sequence_type: string;
  sequence_length: number;
  gc_content: number | null;
  retrieved_at: string | null;
  scale: SequenceScale;
  pathogen_id: number | null;
  pathogen_name: string | null;
  pathogen_common_name: string | null;
  pathogen_type: string | null;
  species_id: number | null;
  species_name: string | null;
  species_common_name: string | null;
  species_category: 'livestock' | 'plant' | 'other' | null;
  qc_status: 'pass' | 'fail' | 'pending' | 'unreviewed';
  qc_coverage: number | null;
  contamination_flag: boolean | null;
  qc_notes: string | null;
  description: string | null;
}

export interface EnrichedOrganism {
  organism_id: number;
  species_name: string;
  species_common_name: string | null;
  species_category: 'livestock' | 'plant' | 'other';
  pathogen_name: string | null;
  pathogen_common_name: string | null;
  pathogen_type: string | null;
  site_id: number | null;
  site_name: string | null;
  province: string | null;
  district: string | null;
  site_type: string | null;
  collection_date: string | null;
  specimen_type: string | null;
  host_status: 'healthy' | 'infected' | 'suspected' | 'unknown';
  notes: string | null;
}

export interface EnrichedQcRecord {
  qc_id: number;
  sequence_id: number;
  ncbi_accession: string;
  pathogen_name: string | null;
  species_name: string | null;
  sequence_length: number | null;
  reviewed_by: number | null;
  coverage: number | null;
  contamination_flag: boolean;
  qc_status: 'pass' | 'fail' | 'pending';
  qc_notes: string | null;
  reviewed_at: string | null;
}

export interface PathogenSummaryStat {
  pathogen_name: string;
  common_name: string | null;
  short_code: string;
  count: number;
  genome_count: number;
  fragment_count: number;
  min_gc: number | null;
  median_gc: number | null;
  max_gc: number | null;
  min_length: number | null;
  max_length: number | null;
}

export interface DashboardStats {
  counts: {
    species: number;
    pathogens: number;
    organisms: number;
    sequences: number;
    collection_sites: number;
    qc: number;
  };
  genomeCount: number;
  fragmentCount: number;
  medianGc: number | null;
  qcPassRate: number | null;
  qcPassCount: number;
  sequencesByPathogen: PathogenSummaryStat[];
  organismsByStatus: Array<{ host_status: string; count: number }>;
  speciesByCategory: Array<{ category: string; count: number }>;
  qcByStatus: Array<{ qc_status: string; count: number }>;
}
