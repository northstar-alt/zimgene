import { useMemo, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { ZimbabweSitesMap } from '../../components/ZimbabweSitesMap';
import { useDatabase } from '../../context/DatabaseContext';

export function SitesPage() {
  const { status, sites } = useDatabase();
  const [search, setSearch] = useState('');
  const [provinceFilter, setProvinceFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [selectedSiteId, setSelectedSiteId] = useState<number | null>(null);

  const provinces = useMemo(() => {
    const set = new Set<string>();
    sites.forEach((s) => {
      if (s.province) set.add(s.province);
    });
    return Array.from(set).sort();
  }, [sites]);

  const siteTypes = useMemo(() => {
    const set = new Set<string>();
    sites.forEach((s) => {
      if (s.site_type) set.add(s.site_type);
    });
    return Array.from(set).sort();
  }, [sites]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sites.filter((s) => {
      if (provinceFilter && s.province !== provinceFilter) return false;
      if (typeFilter && s.site_type !== typeFilter) return false;
      if (q) {
        const hay = [s.site_name, s.province, s.district, s.site_type]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sites, search, provinceFilter, typeFilter]);

  const unmappedCount = useMemo(
    () =>
      filtered.filter(
        (s) =>
          s.latitude === null ||
          s.longitude === null ||
          !Number.isFinite(Number(s.latitude)) ||
          !Number.isFinite(Number(s.longitude))
      ).length,
    [filtered]
  );

  const hasFilters = Boolean(search || provinceFilter || typeFilter);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Collection Sites
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Geographic sampling locations across Zimbabwe&apos;s provinces and agricultural zones.
        </p>
      </div>

      {/* Filters */}
      <div className="luma-card p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search site name or district..."
              aria-label="Search collection sites"
              className="luma-input h-9 w-full pl-8 pr-3 text-xs placeholder:text-[var(--text-muted)]"
            />
          </div>

          <select
            value={provinceFilter}
            onChange={(e) => setProvinceFilter(e.target.value)}
            aria-label="Filter by province"
            className="luma-input h-9 px-3 text-xs"
          >
            <option value="">All provinces</option>
            {provinces.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter by site type"
            className="luma-input h-9 px-3 text-xs"
          >
            <option value="">All site types</option>
            {siteTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        {hasFilters ? (
          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="text-[var(--text-secondary)]">
              Showing {filtered.length} of {sites.length} sites
            </span>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setProvinceFilter('');
                setTypeFilter('');
              }}
              className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline"
            >
              <RotateCcw size={12} />
              Reset filters
            </button>
          </div>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <ZimbabweSitesMap
            sites={filtered}
            selectedSiteId={selectedSiteId}
            onSelectSite={(id) => setSelectedSiteId(id)}
          />
          {unmappedCount > 0 ? (
            <p className="mt-2.5 px-1 text-xs text-[var(--text-muted)]">
              {unmappedCount} site{unmappedCount === 1 ? '' : 's'} without latitude/longitude coordinates omitted from the map and listed in the table.
            </p>
          ) : null}
        </div>

        <div className="luma-card lg:col-span-3 overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--divider)] text-[var(--text-muted)]">
                <th className="px-5 py-3.5 font-medium">Site Name</th>
                <th className="px-4 py-3.5 font-medium">Province</th>
                <th className="px-4 py-3.5 font-medium">District</th>
                <th className="px-4 py-3.5 font-medium">Type</th>
                <th className="px-5 py-3.5 text-right font-medium">Coordinates</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--divider)]">
              {status === 'loading' ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-[var(--text-muted)]">
                    Loading collection sites...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-[var(--text-muted)]">
                    No collection sites match the current filters.
                  </td>
                </tr>
              ) : (
                filtered.map((site) => {
                  const isSelected = site.site_id === selectedSiteId;
                  return (
                    <tr
                      key={site.site_id}
                      onClick={() => setSelectedSiteId(site.site_id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-[var(--bg-fill-active)]'
                          : 'hover:bg-[var(--bg-fill)]'
                      }`}
                    >
                      <td className="px-5 py-3.5 font-medium text-[var(--text-primary)]">
                        {site.site_name ?? `Site #${site.site_id}`}
                      </td>
                      <td className="px-4 py-3.5 text-[var(--text-secondary)]">
                        {site.province ?? '—'}
                      </td>
                      <td className="px-4 py-3.5 text-[var(--text-secondary)]">
                        {site.district ?? '—'}
                      </td>
                      <td className="px-4 py-3.5 capitalize text-[var(--text-secondary)]">
                        {site.site_type ?? '—'}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono tabular-nums text-[var(--text-muted)]">
                        {site.latitude !== null && site.longitude !== null
                          ? `${Number(site.latitude).toFixed(4)}, ${Number(site.longitude).toFixed(4)}`
                          : '—'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
