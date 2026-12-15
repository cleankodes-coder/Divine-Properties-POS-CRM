import React, { useMemo, useState } from 'react';
import { Maximize2, Minimize2, RotateCcw, Sparkles, ZoomIn, ZoomOut } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { Property } from '../../types/crm';
import { formatPKR } from '../../utils/currency';
import { matchPropertiesForLead } from '../../utils/matching';

export function InteractivePlotExplorer() {
  const { db, setSelectedPropertyId } = useCRM();
  const [zoom, setZoom] = useState(1);
  const [phaseFilter, setPhaseFilter] = useState('DHA Phase 3');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sizeFilter, setSizeFilter] = useState('All');
  const [matchBuyerId, setMatchBuyerId] = useState<string>('');
  const [hoveredPlot, setHoveredPlot] = useState<Property | null>(null);
  const [searchPlot, setSearchPlot] = useState('');

  const plots = useMemo(() => {
    return db.properties
      .filter((p) => {
        if (p.archived) return false;
        if (phaseFilter !== 'All' && p.phase !== phaseFilter) return false;
        if (statusFilter !== 'All' && p.status !== statusFilter) return false;
        if (sizeFilter !== 'All') {
          if (sizeFilter === '5' && p.areaMarla !== 5) return false;
          if (sizeFilter === '10' && p.areaMarla !== 10) return false;
          if (sizeFilter === '20' && p.areaMarla !== 20) return false;
        }
        if (searchPlot.trim()) {
          const q = searchPlot.toLowerCase();
          if (!p.plotNumber.toLowerCase().includes(q) && !p.sector.toLowerCase().includes(q) && !p.id.toLowerCase().includes(q)) {
            return false;
          }
        }
        return true;
      })
      .slice(0, 120);
  }, [db.properties, phaseFilter, statusFilter, sizeFilter, searchPlot]);

  const matchedIds = useMemo(() => {
    if (!matchBuyerId) return new Set<string>();
    const buyer = db.leads.find((l) => l.id === matchBuyerId);
    if (!buyer) return new Set<string>();
    return new Set(
      matchPropertiesForLead(buyer, db.properties, 15)
        .filter((m) => m.score >= 70)
        .map((m) => m.property.id)
    );
  }, [matchBuyerId, db.leads, db.properties]);

  const statusColor = (status: Property['status']) => {
    if (status === 'Available') return '#16A34A';
    if (status === 'Reserved' || status === 'On Hold') return '#CAA733';
    if (status === 'Under Negotiation') return '#D97706';
    if (status === 'Sold') return '#DC2626';
    return '#787570';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Interactive Plot Explorer</h1>
          <p className="text-xs text-[#787570] mt-0.5">
            Illustrative Demo Map — synced live with Property Inventory. Not official DHA geographical boundaries or land verification.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <button
            onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))}
            className="p-2 rounded-xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 cursor-pointer"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))))}
            className="p-2 rounded-xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 cursor-pointer"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={() => setZoom(1)}
            className="px-3 py-2 rounded-xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Filters & Buyer Matching Overlay */}
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-4 flex flex-wrap items-center gap-3 text-xs">
        <input
          value={searchPlot}
          onChange={(e) => setSearchPlot(e.target.value)}
          placeholder="Search plot # or sector..."
          className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
        />

        <select
          value={phaseFilter}
          onChange={(e) => setPhaseFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
        >
          <option value="All">All Markets</option>
          {['DHA Phase 3', 'DHA Phase 2', 'DHA Valley', 'AGOCHS Phase 1', 'CBR Phase 1', 'Soan Garden'].map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>

        <select
          value={sizeFilter}
          onChange={(e) => setSizeFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
        >
          <option value="All">All Sizes</option>
          <option value="5">5 Marla</option>
          <option value="10">10 Marla</option>
          <option value="20">1 Kanal</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
        >
          <option value="All">All Statuses</option>
          <option value="Available">Available</option>
          <option value="Reserved">Reserved</option>
          <option value="Under Negotiation">Under Negotiation</option>
          <option value="Sold">Sold</option>
        </select>

        <div className="flex items-center gap-2 ml-auto">
          <Sparkles className="w-3.5 h-3.5 text-[#CAA733]" />
          <select
            value={matchBuyerId}
            onChange={(e) => setMatchBuyerId(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#111111] text-[#F2E7C2] border border-[#CAA733]/40 text-xs font-medium"
          >
            <option value="">Buyer Match Overlay: Off</option>
            {db.leads
              .filter((l) => !l.archived && (l.category === 'Buyer' || l.category === 'Investor'))
              .slice(0, 20)
              .map((l) => (
                <option key={l.id} value={l.id}>
                  Highlight Matches: {l.fullName}
                </option>
              ))}
          </select>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-5 text-xs px-1">
        {[
          { label: 'Available', color: '#16A34A' },
          { label: 'Reserved / Hold', color: '#CAA733' },
          { label: 'Under Negotiation', color: '#D97706' },
          { label: 'Sold', color: '#DC2626' },
        ].map((item) => (
          <div key={item.label} className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: item.color }} />
            <span className="text-[#787570]">{item.label}</span>
          </div>
        ))}
        <span className="ml-auto text-[11px] text-[#787570]">
          Illustrative Demo Map · Showing {plots.length} parcels
        </span>
      </div>

      {/* SVG Map Canvas */}
      <div className="relative bg-[#141416] border border-[#CAA733]/30 rounded-2xl overflow-hidden h-[540px]">
        <div className="w-full h-full overflow-auto p-4">
          <svg
            viewBox="0 0 1060 660"
            style={{ transform: `scale(${zoom})`, transformOrigin: 'top left' }}
            className="w-full min-w-[900px] h-auto transition-transform duration-200"
          >
            {/* Background & Roads */}
            <rect width="1060" height="660" fill="#18181B" rx="16" />
            {/* Main Boulevard */}
            <rect x="0" y="300" width="1060" height="44" fill="#27272A" />
            <line x1="0" y1="322" x2="1060" y2="322" stroke="#CAA733" strokeOpacity="0.45" strokeDasharray="10 8" strokeWidth="1.5" />
            <text x="24" y="316" fill="#CAA733" fontSize="10" fontWeight="700" letterSpacing="2">
              MAIN BOULEVARD CORRIDOR (ILLUSTRATIVE DEMO MAP)
            </text>

            {/* Vertical Avenue */}
            <rect x="510" y="0" width="34" height="660" fill="#27272A" />

            {/* Green Parks & Commercial Zones */}
            <rect x="30" y="36" width="120" height="72" rx="10" fill="#14532D" fillOpacity="0.45" stroke="#22C55E" strokeOpacity="0.4" />
            <text x="90" y="76" textAnchor="middle" fill="#86EFAC" fontSize="10" fontWeight="600">CENTRAL PARK</text>

            <rect x="890" y="36" width="140" height="72" rx="10" fill="#78350F" fillOpacity="0.35" stroke="#CAA733" strokeOpacity="0.5" />
            <text x="960" y="76" textAnchor="middle" fill="#F2E7C2" fontSize="10" fontWeight="600">COMMERCIAL HUB</text>

            {/* Sector Labels */}
            <text x="240" y="28" fill="#A8A29E" fontSize="11" fontWeight="700">SECTOR L / F / K ZONE</text>
            <text x="640" y="28" fill="#A8A29E" fontSize="11" fontWeight="700">SECTOR B / D / M ZONE</text>

            {/* Plot Parcels Grid */}
            {plots.map((p, index) => {
              const cols = 12;
              const col = index % cols;
              const row = Math.floor(index / cols);
              const x = 36 + col * 84 + (col >= 6 ? 38 : 0);
              const y = 128 + row * 46 + (row >= 3 ? 64 : 0);
              const width = p.areaMarla >= 20 ? 74 : 64;
              const height = 34;
              const isHighlighted = matchedIds.has(p.id);
              const dimmed = matchBuyerId && !isHighlighted;
              const fill = statusColor(p.status);

              return (
                <g
                  key={p.id}
                  onMouseEnter={() => setHoveredPlot(p)}
                  onMouseLeave={() => setHoveredPlot(null)}
                  onClick={() => setSelectedPropertyId(p.id)}
                  className="cursor-pointer"
                  opacity={dimmed ? 0.25 : 1}
                >
                  <rect
                    x={x}
                    y={y}
                    width={width}
                    height={height}
                    rx="5"
                    fill={fill}
                    fillOpacity={isHighlighted ? 0.92 : 0.28}
                    stroke={isHighlighted ? '#F2E7C2' : fill}
                    strokeWidth={isHighlighted ? 2.2 : 1.2}
                  />
                  <text
                    x={x + width / 2}
                    y={y + 15}
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="9.5"
                    fontWeight="700"
                  >
                    #{p.plotNumber}
                  </text>
                  <text
                    x={x + width / 2}
                    y={y + 27}
                    textAnchor="middle"
                    fill="#E4E4E7"
                    fontSize="8"
                  >
                    {p.areaMarla}M · {p.sector}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Hover Floating Info Panel */}
        {hoveredPlot && (
          <div className="absolute bottom-4 left-4 z-20 bg-[#111111]/95 text-white border border-[#CAA733]/60 rounded-2xl p-4 shadow-2xl max-w-xs pointer-events-none">
            <div className="text-[11px] text-[#CAA733] font-semibold">
              {hoveredPlot.id} · Plot #{hoveredPlot.plotNumber} · {hoveredPlot.status}
            </div>
            <div className="text-xs font-bold mt-1">{hoveredPlot.title}</div>
            <div className="text-[11px] text-[#D6D2C9] mt-0.5">
              {hoveredPlot.phase}, Sector {hoveredPlot.sector} · {hoveredPlot.dimensions || `${hoveredPlot.areaMarla} Marla`}
            </div>
            <div className="text-sm font-extrabold font-mono-num text-[#F2E7C2] mt-1.5">
              {formatPKR(hoveredPlot.askingPrice)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
