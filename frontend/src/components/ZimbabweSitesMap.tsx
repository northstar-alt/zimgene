import { useMemo, useState } from 'react';
import type { CollectionSite } from '../types/api';

interface ZimbabweSitesMapProps {
  sites: CollectionSite[];
  selectedSiteId: number | null;
  onSelectSite: (siteId: number) => void;
}

// Bounding box covering Zimbabwe: Lon 25.0..33.4 E, Lat -15.4..-22.6 S
const LON_MIN = 25.0;
const LON_MAX = 33.4;
const LAT_MAX = -15.4; // north
const LAT_MIN = -22.6; // south

const SVG_WIDTH = 520;
const SVG_HEIGHT = 440;
const PAD = 28;

function project(lat: number, lon: number): { x: number; y: number } {
  const x =
    PAD + ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * (SVG_WIDTH - PAD * 2);
  const y =
    PAD + ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * (SVG_HEIGHT - PAD * 2);
  return { x, y };
}

// Simplified accurate geographic outline of Zimbabwe (lat, lon pairs)
const ZIMBABWE_BORDER_COORDS: Array<[number, number]> = [
  [-17.85, 25.26], // Kazungula / Victoria Falls west
  [-17.92, 25.84], // Victoria Falls
  [-17.0, 27.6],   // Lake Kariba west
  [-16.52, 28.8],  // Kariba Dam
  [-15.63, 29.8],  // Chirundu / Mana Pools
  [-15.65, 30.42], // Kanyemba
  [-16.4, 31.6],   // Mukumbura
  [-16.72, 32.85], // Nyamapanda / NE corner
  [-17.6, 33.05],  // Nyanga north
  [-18.97, 32.68], // Mutare
  [-19.8, 32.85],  // Chimanimani
  [-21.3, 32.42],  // Mahenye / Save-Limpopo
  [-22.42, 31.3],  // Crooks' Corner
  [-22.22, 30.0],  // Beitbridge
  [-21.7, 29.35],  // Shashe-Limpopo
  [-20.5, 27.7],   // Plumtree
  [-19.6, 26.8],   // Hwange south
  [-18.6, 25.9],   // Pandamatenga
  [-17.85, 25.26],
];

const REFERENCE_CITIES: Array<{ name: string; lat: number; lon: number }> = [
  { name: 'Harare', lat: -17.8252, lon: 31.0335 },
  { name: 'Bulawayo', lat: -20.1325, lon: 28.6265 },
  { name: 'Mutare', lat: -18.9707, lon: 32.6709 },
  { name: 'Gweru', lat: -19.45, lon: 29.8167 },
  { name: 'Masvingo', lat: -20.0637, lon: 30.8277 },
];

export function ZimbabweSitesMap({
  sites,
  selectedSiteId,
  onSelectSite,
}: ZimbabweSitesMapProps) {
  const [hoveredSite, setHoveredSite] = useState<CollectionSite | null>(null);

  const borderPath = useMemo(() => {
    return ZIMBABWE_BORDER_COORDS.map(([lat, lon], idx) => {
      const { x, y } = project(lat, lon);
      return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    }).join(' ') + ' Z';
  }, []);

  const mappedSites = useMemo(() => {
    return sites
      .map((site) => {
        const lat = site.latitude !== null ? Number(site.latitude) : NaN;
        const lon = site.longitude !== null ? Number(site.longitude) : NaN;
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
        return {
          site,
          lat,
          lon,
          ...project(lat, lon),
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [sites]);

  return (
    <div className="relative rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Zimbabwe Collection Sites Map
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            {mappedSites.length} of {sites.length} sites plotted by latitude &amp; longitude. Click a marker to highlight its row.
          </p>
        </div>
        <div className="flex items-center gap-4 text-[11px] text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />
            Collection site
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--text-muted)]" />
            Reference city
          </span>
        </div>
      </div>

      <div className="relative flex justify-center overflow-hidden rounded-md border border-[var(--border)] bg-[var(--bg-canvas)]">
        <svg
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          className="h-auto w-full max-w-[540px]"
          role="img"
          aria-label="Map of Zimbabwe showing genomic collection sites"
        >
          {/* Coordinate graticule */}
          {[26, 28, 30, 32].map((lon) => {
            const { x } = project(-19, lon);
            return (
              <g key={`lon-${lon}`}>
                <line
                  x1={x}
                  y1={PAD}
                  x2={x}
                  y2={SVG_HEIGHT - PAD}
                  stroke="var(--border)"
                  strokeDasharray="2 3"
                  strokeWidth="1"
                />
                <text
                  x={x}
                  y={SVG_HEIGHT - 8}
                  textAnchor="middle"
                  fill="var(--text-muted)"
                  fontSize="9"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {lon}°E
                </text>
              </g>
            );
          })}
          {[-16, -18, -20, -22].map((lat) => {
            const { y } = project(lat, 29);
            return (
              <g key={`lat-${lat}`}>
                <line
                  x1={PAD}
                  y1={y}
                  x2={SVG_WIDTH - PAD}
                  y2={y}
                  stroke="var(--border)"
                  strokeDasharray="2 3"
                  strokeWidth="1"
                />
                <text
                  x={6}
                  y={y + 3}
                  fill="var(--text-muted)"
                  fontSize="9"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {Math.abs(lat)}°S
                </text>
              </g>
            );
          })}

          {/* Country outline */}
          <path
            d={borderPath}
            fill="var(--bg-surface)"
            stroke="var(--border-strong)"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />

          {/* Reference cities */}
          {REFERENCE_CITIES.map((city) => {
            const { x, y } = project(city.lat, city.lon);
            return (
              <g key={city.name} className="pointer-events-none">
                <circle cx={x} cy={y} r={2.2} fill="var(--text-muted)" />
                <text
                  x={x + 6}
                  y={y + 3}
                  fill="var(--text-muted)"
                  fontSize="10"
                >
                  {city.name}
                </text>
              </g>
            );
          })}

          {/* Collection sites */}
          {mappedSites.map(({ site, x, y }) => {
            const isSelected = site.site_id === selectedSiteId;
            return (
              <g
                key={site.site_id}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredSite(site)}
                onMouseLeave={() => setHoveredSite(null)}
                onClick={() => onSelectSite(site.site_id)}
              >
                {isSelected ? (
                  <circle
                    cx={x}
                    cy={y}
                    r={10}
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth="1.5"
                  />
                ) : null}
                <circle
                  cx={x}
                  cy={y}
                  r={isSelected ? 5.5 : 4.5}
                  fill="var(--accent)"
                  stroke="var(--bg-surface)"
                  strokeWidth="1.5"
                />
              </g>
            );
          })}
        </svg>

        {hoveredSite ? (
          <div className="pointer-events-none absolute right-3 top-3 max-w-xs rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-2 text-xs shadow-sm">
            <div className="font-semibold text-[var(--text-primary)]">
              {hoveredSite.site_name ?? `Site #${hoveredSite.site_id}`}
            </div>
            <div className="text-[var(--text-secondary)]">
              {[hoveredSite.district, hoveredSite.province].filter(Boolean).join(', ') || 'Zimbabwe'}
            </div>
            <div className="mt-1 font-mono text-[11px] text-[var(--text-muted)]">
              {hoveredSite.latitude}, {hoveredSite.longitude}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
