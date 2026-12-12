import type { Theme } from '../context/ThemeContext';

export interface PathogenVisualMeta {
  shortCode: string;
  lightColor: string;
  darkColor: string;
  hostLabel: string;
}

const PATHOGEN_META_MAP: Record<string, PathogenVisualMeta> = {
  'Foot-and-mouth disease virus': {
    shortCode: 'FMDV',
    lightColor: '#0F766E',
    darkColor: '#2DD4BF',
    hostLabel: 'Cattle (Bos taurus)',
  },
  'African swine fever virus': {
    shortCode: 'ASFV',
    lightColor: '#B45309',
    darkColor: '#F59E0B',
    hostLabel: 'Domestic Pig (Sus scrofa)',
  },
  'Maize streak virus': {
    shortCode: 'MSV',
    lightColor: '#2563EB',
    darkColor: '#60A5FA',
    hostLabel: 'Maize (Zea mays)',
  },
  'Tobacco mosaic virus': {
    shortCode: 'TMV',
    lightColor: '#475569',
    darkColor: '#94A3B8',
    hostLabel: 'Tobacco (Nicotiana tabacum)',
  },
};

const FALLBACK_COLORS_LIGHT = ['#0F766E', '#B45309', '#2563EB', '#475569', '#0E7490'];
const FALLBACK_COLORS_DARK = ['#2DD4BF', '#F59E0B', '#60A5FA', '#94A3B8', '#22D3EE'];

export function getPathogenShortCode(scientificName: string | null | undefined): string {
  if (!scientificName) return 'UNSPEC';
  const entry = PATHOGEN_META_MAP[scientificName];
  if (entry) return entry.shortCode;
  const words = scientificName.trim().split(/\s+/);
  if (words.length >= 2) {
    return words
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('')
      .slice(0, 5);
  }
  return scientificName.slice(0, 6).toUpperCase();
}

export function getPathogenChartColor(
  scientificName: string | null | undefined,
  theme: Theme,
  index = 0
): string {
  if (scientificName && PATHOGEN_META_MAP[scientificName]) {
    const meta = PATHOGEN_META_MAP[scientificName];
    return theme === 'dark' ? meta.darkColor : meta.lightColor;
  }
  const list = theme === 'dark' ? FALLBACK_COLORS_DARK : FALLBACK_COLORS_LIGHT;
  return list[index % list.length];
}

export function getPathogenHostHint(scientificName: string | null | undefined): string | null {
  if (!scientificName) return null;
  return PATHOGEN_META_MAP[scientificName]?.hostLabel ?? null;
}
