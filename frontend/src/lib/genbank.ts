import type { GenBankAnnotations, GenBankFeature } from '../types/api';

export interface ParsedSourceMetadata {
  origin: string | null;
  isolate: string | null;
  strain: string | null;
  host: string | null;
  collectionDate: string | null;
  molType: string | null;
  organism: string | null;
}

export interface NucleotideComposition {
  a: number;
  t: number;
  g: number;
  c: number;
  other: number;
  total: number;
  gcPercent: number | null;
}

function firstQualifier(
  qualifiers: Record<string, string[] | string> | undefined,
  key: string
): string | null {
  if (!qualifiers) return null;
  const raw = qualifiers[key];
  if (!raw) return null;
  if (Array.isArray(raw)) {
    return raw.length > 0 ? String(raw[0]) : null;
  }
  return String(raw);
}

export function formatQualifierValue(value: string[] | string | undefined): string {
  if (value === undefined || value === null) return '';
  if (Array.isArray(value)) return value.join('; ');
  return String(value);
}

export function parseSourceMetadata(
  annotations: GenBankAnnotations | null | undefined
): ParsedSourceMetadata {
  const empty: ParsedSourceMetadata = {
    origin: null,
    isolate: null,
    strain: null,
    host: null,
    collectionDate: null,
    molType: null,
    organism: null,
  };
  if (!annotations?.features || !Array.isArray(annotations.features)) {
    return empty;
  }

  const sourceFeature: GenBankFeature | undefined = annotations.features.find(
    (f) => f.type?.toLowerCase() === 'source'
  );
  if (!sourceFeature?.qualifiers) return empty;

  const q = sourceFeature.qualifiers;
  return {
    origin: firstQualifier(q, 'geo_loc_name') ?? firstQualifier(q, 'country'),
    isolate: firstQualifier(q, 'isolate'),
    strain: firstQualifier(q, 'strain'),
    host: firstQualifier(q, 'host'),
    collectionDate: firstQualifier(q, 'collection_date'),
    molType: firstQualifier(q, 'mol_type'),
    organism: firstQualifier(q, 'organism'),
  };
}

export function computeNucleotideComposition(
  rawSequence: string | null | undefined
): NucleotideComposition {
  if (!rawSequence) {
    return { a: 0, t: 0, g: 0, c: 0, other: 0, total: 0, gcPercent: null };
  }

  let a = 0;
  let t = 0;
  let g = 0;
  let c = 0;
  let other = 0;

  const upper = rawSequence.toUpperCase();
  for (let i = 0; i < upper.length; i += 1) {
    const ch = upper.charCodeAt(i);
    if (ch === 65) a += 1; // A
    else if (ch === 84 || ch === 85) t += 1; // T or U
    else if (ch === 71) g += 1; // G
    else if (ch === 67) c += 1; // C
    else if (ch > 32) other += 1; // ignore whitespace
  }

  const total = a + t + g + c + other;
  const gcPercent = total > 0 ? Math.round(((g + c) / total) * 10000) / 100 : null;

  return { a, t, g, c, other, total, gcPercent };
}

export function formatFasta(
  accession: string,
  description: string | null | undefined,
  rawSequence: string,
  lineWidth = 60
): string {
  const header = description ? `>${accession} ${description}` : `>${accession}`;
  const clean = rawSequence.replace(/\s+/g, '');
  const lines: string[] = [header];
  for (let i = 0; i < clean.length; i += lineWidth) {
    lines.push(clean.slice(i, i + lineWidth));
  }
  return lines.join('\n');
}

export function downloadTextFile(filename: string, content: string, mimeType = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportRowsToCsv(
  filename: string,
  columns: Array<{ header: string; accessor: (row: never) => unknown }>,
  rows: unknown[]
): void {
  const headerLine = columns.map((c) => escapeCsvCell(c.header)).join(',');
  const dataLines = rows.map((row) =>
    columns.map((c) => escapeCsvCell(c.accessor(row as never))).join(',')
  );
  const csv = [headerLine, ...dataLines].join('\r\n');
  downloadTextFile(filename, csv, 'text/csv;charset=utf-8');
}
