import React, { useMemo, useState } from 'react';
import { Building2, GitCompare, LayoutGrid, List, MapPin, Plus, Search } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { PropertyCategory, PropertyStatus } from '../../types/crm';
import { formatPKR, getISODateOffset } from '../../utils/currency';

export function PropertyInventory() {
  const {
    db,
    navFilterHint,
    setSelectedPropertyId,
    comparePropertyIds,
    toggleCompareProperty,
    setActiveNav,
    addProperty,
    pushToast,
  } = useCRM();

  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [search, setSearch] = useState('');
  const [phaseFilter, setPhaseFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState(
    navFilterHint === 'Reserved' || navFilterHint === 'Verification Required' ? navFilterHint : 'All'
  );
  const [maxPriceCr, setMaxPriceCr] = useState<number>(40);
  const [showArchived, setShowArchived] = useState(false);
  const [page, setPage] = useState(1);
  const [showAddModal, setShowAddModal] = useState(false);

  const [form, setForm] = useState({
    title: '',
    category: 'Residential Plot' as PropertyCategory,
    society: 'DHA Islamabad',
    phase: 'DHA Phase 3',
    sector: 'L',
    streetNumber: '15',
    plotNumber: '',
    areaMarla: 10,
    askingPrice: 9_400_000,
    possessionStatus: 'Developing' as 'Possession Ready' | 'Developing' | 'Non-Possession',
    ownerName: '',
    ownerPhone: '+92 300 ',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.properties.filter((p) => {
      if (p.archived !== showArchived) return false;
      if (phaseFilter !== 'All' && p.phase !== phaseFilter) return false;
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (statusFilter !== 'All' && p.status !== statusFilter) return false;
      if (p.askingPrice > maxPriceCr * 10_000_000) return false;
      if (q) {
        const hit =
          p.title.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q) ||
          p.phase.toLowerCase().includes(q) ||
          p.sector.toLowerCase().includes(q) ||
          p.plotNumber.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [db.properties, showArchived, phaseFilter, categoryFilter, statusFilter, maxPriceCr, search]);

  const pageSize = 18;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const handleAddProperty = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addProperty({
      title: form.title || `${form.areaMarla} Marla ${form.category} — Sector ${form.sector}`,
      category: form.category,
      purpose: 'Sale',
      description: `${form.areaMarla} Marla ${form.category} in ${form.phase}, Sector ${form.sector}.`,
      listingDate: getISODateOffset(0),
      assignedAgentId: 'EMP-03',
      status: 'Available',
      city: 'Islamabad',
      society: form.society,
      phase: form.phase,
      sector: form.sector,
      block: 'Block A',
      streetNumber: form.streetNumber,
      plotNumber: form.plotNumber || String(Math.floor(700 + Math.random() * 200)),
      mapCoords: { x: 300, y: 260 },
      landmarks: `Near Sector ${form.sector} Boulevard`,
      areaMarla: Number(form.areaMarla),
      areaKanal: Number((form.areaMarla / 20).toFixed(2)),
      sqYards: Number(form.areaMarla) * 25,
      streetWidth: '40 ft',
      corner: false,
      parkFacing: false,
      mainBoulevard: false,
      heighted: false,
      possessionStatus: form.possessionStatus,
      developmentStatus: 'Developed',
      ballotingStatus: 'Balloted',
      transferAvailable: true,
      outstandingDues: 0,
      askingPrice: Number(form.askingPrice),
      ownerExpectedPrice: Number(form.askingPrice),
      minAcceptablePrice: Math.round(Number(form.askingPrice) * 0.95),
      negotiableAmount: Math.round(Number(form.askingPrice) * 0.05),
      priceHistory: [
        { date: getISODateOffset(0), price: Number(form.askingPrice), note: 'New listing', changedBy: 'User' },
      ],
      commissionArrangement: '1% Standard Agency Commission',
      paymentTerms: 'Token + 30 Days Transfer',
      ownerId: 'OWN-NEW',
      ownerName: form.ownerName || 'Verified Demo Owner',
      ownerPhone: form.ownerPhone,
      ownershipNotes: 'Demo listing verification pending.',
      verificationStatus: 'Verified',
      documents: ['Sample Allotment Letter'],
      hasVideoWalkthrough: false,
      hasDroneFootage: false,
      archived: false,
    });
    if (!res.ok && res.error) {
      pushToast({ type: 'error', title: 'Duplicate Property Detected', description: res.error });
      return;
    }
    setShowAddModal(false);
    if (res.property) setSelectedPropertyId(res.property.id);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Property Inventory</h1>
          <p className="text-xs text-[#787570] mt-0.5">
            {filtered.length} properties across DHA Phases 2 &amp; 3, DHA Valley, AGOCHS, CBR Town &amp; Soan Garden
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {comparePropertyIds.length > 0 && (
            <button
              onClick={() => setActiveNav('comparisons')}
              className="px-3.5 py-2 rounded-xl bg-[#111111] text-[#CAA733] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <GitCompare className="w-3.5 h-3.5" /> Compare ({comparePropertyIds.length})
            </button>
          )}
          <button
            onClick={() => setActiveNav('plot-explorer')}
            className="px-3.5 py-2 rounded-xl border border-[#E8E4DA] dark:border-white/10 bg-white dark:bg-[#161618] text-xs font-medium cursor-pointer"
          >
            Plot Explorer Map
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 rounded-xl bg-[#CAA733] text-[#111111] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Property
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-4 flex flex-wrap items-center gap-3 text-xs">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[#787570] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search title, plot #, sector, phase, or ID..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
          />
        </div>

        <select
          value={phaseFilter}
          onChange={(e) => {
            setPhaseFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
        >
          <option value="All">All Societies / Phases</option>
          {['DHA Phase 3', 'DHA Phase 2', 'DHA Valley', 'AGOCHS Phase 1', 'CBR Phase 1', 'Soan Garden'].map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
        >
          <option value="All">All Categories</option>
          {['Residential Plot', 'Commercial Plot', 'House', 'Apartment', 'Shop', 'Office', 'Plot File', 'Farmhouse'].map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
        >
          <option value="All">All Statuses</option>
          {(['Available', 'Reserved', 'On Hold', 'Under Negotiation', 'Sold', 'Verification Required'] as PropertyStatus[]).map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <div className="flex items-center gap-2">
          <span className="text-[#787570]">Max: {maxPriceCr} Cr</span>
          <input
            type="range"
            min={1}
            max={40}
            value={maxPriceCr}
            onChange={(e) => setMaxPriceCr(Number(e.target.value))}
            className="w-24 accent-[#CAA733]"
          />
        </div>

        <button
          onClick={() => setShowArchived(!showArchived)}
          className={`px-3 py-2 rounded-xl border cursor-pointer ${
            showArchived ? 'bg-[#111111] text-[#CAA733] border-[#111111]' : 'border-[#E8E4DA] dark:border-white/10 text-[#787570]'
          }`}
        >
          Archived
        </button>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F8F7F4] dark:bg-white/5 border border-[#E8E4DA] dark:border-white/10">
          <button
            onClick={() => setViewMode('grid')}
            className={`p-1.5 rounded-lg cursor-pointer ${viewMode === 'grid' ? 'bg-white dark:bg-[#1E1E22] shadow-sm' : ''}`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setViewMode('table')}
            className={`p-1.5 rounded-lg cursor-pointer ${viewMode === 'table' ? 'bg-white dark:bg-[#1E1E22] shadow-sm' : ''}`}
          >
            <List className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Grid or Table */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {paged.map((p) => {
            const compared = comparePropertyIds.includes(p.id);
            return (
              <div
                key={p.id}
                onClick={() => setSelectedPropertyId(p.id)}
                className="group p-4 rounded-2xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 hover:border-[#CAA733] transition-all cursor-pointer flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between text-[11px] text-[#787570]">
                    <span className="font-mono-num">{p.id} · Plot #{p.plotNumber}</span>
                    <span
                      className={`font-semibold ${
                        p.status === 'Available'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : p.status === 'Sold'
                          ? 'text-rose-600'
                          : 'text-[#A88624] dark:text-[#CAA733]'
                      }`}
                    >
                      {p.status}
                    </span>
                  </div>
                  <div className="text-sm font-bold mt-1 group-hover:text-[#A88624] dark:group-hover:text-[#CAA733]">
                    {p.title}
                  </div>
                  <div className="text-xs text-[#787570] mt-1 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-[#CAA733]" />
                    {p.phase} · Sector {p.sector} · St {p.streetNumber}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E8E4DA] dark:border-white/5 flex items-center justify-between">
                  <div>
                    <div className="text-base font-extrabold font-mono-num">{formatPKR(p.askingPrice)}</div>
                    <div className="text-[11px] text-[#787570]">
                      {p.areaMarla} Marla · {p.possessionStatus}
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleCompareProperty(p.id);
                    }}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-medium border cursor-pointer ${
                      compared
                        ? 'bg-[#111111] text-[#CAA733] border-[#111111]'
                        : 'border-[#E8E4DA] dark:border-white/10'
                    }`}
                  >
                    {compared ? 'Comparing' : 'Compare'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E8E4DA] dark:border-white/10 text-[11px] text-[#787570] uppercase bg-[#F8F7F4]/60 dark:bg-white/[0.02]">
                  <th className="py-3 px-4">Property</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Size</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Asking Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E4DA] dark:divide-white/5">
                {paged.map((p) => (
                  <tr
                    key={p.id}
                    onClick={() => setSelectedPropertyId(p.id)}
                    className="hover:bg-[#F8F7F4] dark:hover:bg-white/[0.03] cursor-pointer"
                  >
                    <td className="py-3 px-4">
                      <div className="font-semibold">{p.title}</div>
                      <div className="text-[11px] text-[#787570] font-mono-num">{p.id} · Plot #{p.plotNumber}</div>
                    </td>
                    <td className="py-3 px-4">{p.phase} · Sector {p.sector}</td>
                    <td className="py-3 px-4">{p.areaMarla} Marla</td>
                    <td className="py-3 px-4 font-semibold">{p.status}</td>
                    <td className="py-3 px-4 text-right font-mono-num font-bold">{formatPKR(p.askingPrice)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination */}
      <div className="flex items-center justify-between text-xs text-[#787570]">
        <span>
          Page <strong className="text-[#111111] dark:text-white">{page}</strong> of <strong>{totalPages}</strong> ({filtered.length} properties)
        </span>
        <div className="flex items-center gap-2">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="px-3 py-1.5 rounded-xl border border-[#E8E4DA] dark:border-white/10 disabled:opacity-40 cursor-pointer"
          >
            Previous
          </button>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="px-3 py-1.5 rounded-xl border border-[#E8E4DA] dark:border-white/10 disabled:opacity-40 cursor-pointer"
          >
            Next
          </button>
        </div>
      </div>

      {/* Add Property Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55">
          <form
            onSubmit={handleAddProperty}
            className="w-full max-w-lg bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-6 space-y-4"
          >
            <h2 className="text-base font-bold flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#CAA733]" /> Add Property Listing
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <input
                placeholder="Property Title (optional auto-generated)"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="sm:col-span-2 px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              />
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as PropertyCategory })}
                className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              >
                {['Residential Plot', 'Commercial Plot', 'House', 'Apartment', 'Shop', 'Office', 'Plot File', 'Farmhouse'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select
                value={form.phase}
                onChange={(e) => setForm({ ...form, phase: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              >
                {['DHA Phase 3', 'DHA Phase 2', 'DHA Valley', 'AGOCHS Phase 1', 'CBR Phase 1', 'Soan Garden'].map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
              <input
                required
                placeholder="Sector (e.g. L)"
                value={form.sector}
                onChange={(e) => setForm({ ...form, sector: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              />
              <input
                required
                placeholder="Street Number"
                value={form.streetNumber}
                onChange={(e) => setForm({ ...form, streetNumber: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              />
              <input
                required
                placeholder="Plot Number *"
                value={form.plotNumber}
                onChange={(e) => setForm({ ...form, plotNumber: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              />
              <input
                type="number"
                placeholder="Area (Marla)"
                value={form.areaMarla}
                onChange={(e) => setForm({ ...form, areaMarla: Number(e.target.value) })}
                className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              />
              <input
                type="number"
                placeholder="Asking Price (PKR)"
                value={form.askingPrice}
                onChange={(e) => setForm({ ...form, askingPrice: Number(e.target.value) })}
                className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              />
              <input
                placeholder="Owner Name"
                value={form.ownerName}
                onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 text-xs rounded-xl border border-[#E8E4DA] dark:border-white/10 cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 text-xs font-semibold rounded-xl bg-[#CAA733] text-[#111111] cursor-pointer">
                Add &amp; Run Buyer Match
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
