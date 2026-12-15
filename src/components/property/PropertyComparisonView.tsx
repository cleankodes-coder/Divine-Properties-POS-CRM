import React from 'react';
import { GitCompare, Printer, X } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { formatPKR } from '../../utils/currency';

export function PropertyComparisonView() {
  const { db, comparePropertyIds, setComparePropertyIds, toggleCompareProperty, setSelectedPropertyId, setActiveNav } = useCRM();

  const selectedProps = comparePropertyIds
    .map((id) => db.properties.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const addCandidate = (id: string) => {
    if (!id || comparePropertyIds.includes(id)) return;
    if (comparePropertyIds.length >= 4) return;
    setComparePropertyIds([...comparePropertyIds, id]);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <GitCompare className="w-5 h-5 text-[#CAA733]" /> Side-by-Side Property Comparison
          </h1>
          <p className="text-xs text-[#787570] mt-0.5">
            Compare up to 4 properties on price, sector, possession, dimensions, and investment positioning
          </p>
        </div>

        <div className="flex items-center gap-2 no-print">
          <select
            value=""
            onChange={(e) => addCandidate(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 text-xs"
          >
            <option value="">+ Add Property to Compare</option>
            {db.properties.slice(0, 30).map((p) => (
              <option key={p.id} value={p.id}>
                {p.id} · {p.title} ({formatPKR(p.askingPrice)})
              </option>
            ))}
          </select>

          <button
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl bg-[#CAA733] text-[#111111] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Print Customer Proposal
          </button>
        </div>
      </div>

      {selectedProps.length === 0 ? (
        <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-10 text-center space-y-3">
          <div className="text-sm font-semibold">No properties selected for comparison</div>
          <button
            onClick={() => setActiveNav('inventory')}
            className="px-4 py-2 rounded-xl bg-[#CAA733] text-[#111111] text-xs font-semibold cursor-pointer"
          >
            Browse Property Inventory
          </button>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E8E4DA] dark:border-white/10 bg-[#111111] text-white">
                  <th className="py-4 px-4 w-44 text-[11px] tracking-wider uppercase text-[#CAA733]">Specification</th>
                  {selectedProps.map((p, idx) => (
                    <th key={p.id} className="py-4 px-4 min-w-[220px] align-top">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[10px] text-[#CAA733]">
                            {idx === 0 ? 'PRIMARY RECOMMENDATION' : `ALTERNATIVE ${idx}`} · {p.id}
                          </div>
                          <button
                            onClick={() => setSelectedPropertyId(p.id)}
                            className="text-sm font-bold text-white hover:text-[#CAA733] text-left mt-0.5 cursor-pointer"
                          >
                            {p.title}
                          </button>
                        </div>
                        <button
                          onClick={() => toggleCompareProperty(p.id)}
                          className="p-1 text-[#787570] hover:text-white cursor-pointer no-print"
                          title="Remove"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E4DA] dark:divide-white/10">
                {[
                  ['Asking Price', (p: typeof selectedProps[0]) => <span className="text-sm font-extrabold font-mono-num text-[#A88624] dark:text-[#CAA733]">{formatPKR(p.askingPrice)}</span>],
                  ['Society / Phase', (p: typeof selectedProps[0]) => `${p.society} · ${p.phase}`],
                  ['Sector & Plot #', (p: typeof selectedProps[0]) => `Sector ${p.sector} · St ${p.streetNumber} · Plot #${p.plotNumber}`],
                  ['Area & Dimensions', (p: typeof selectedProps[0]) => `${p.areaMarla} Marla (${p.dimensions || `${p.sqYards} sq yds`})`],
                  ['Price per Marla', (p: typeof selectedProps[0]) => <span className="font-mono-num">{formatPKR(p.askingPrice / p.areaMarla)}</span>],
                  ['Availability', (p: typeof selectedProps[0]) => <span className="font-semibold">{p.status}</span>],
                  ['Possession Status', (p: typeof selectedProps[0]) => p.possessionStatus],
                  ['Development', (p: typeof selectedProps[0]) => p.developmentStatus],
                  ['Special Attributes', (p: typeof selectedProps[0]) => [p.corner && 'Corner', p.parkFacing && 'Park-Facing', p.mainBoulevard && 'Main Blvd', p.heighted && 'Heighted'].filter(Boolean).join(', ') || 'Standard Plot'],
                  ['Nearby Landmarks', (p: typeof selectedProps[0]) => p.landmarks],
                ].map(([label, renderFn]) => (
                  <tr key={String(label)}>
                    <td className="py-3 px-4 font-semibold text-[#787570] bg-[#F8F7F4]/60 dark:bg-white/[0.02]">
                      {String(label)}
                    </td>
                    {selectedProps.map((p) => (
                      <td key={p.id} className="py-3 px-4">
                        {(renderFn as (prop: typeof p) => React.ReactNode)(p)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
