import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Building2, CheckCircle2, FileText, GitCompare, MapPin, Printer, ShieldCheck, Video, X } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { PropertyStatus } from '../../types/crm';
import { formatPKR } from '../../utils/currency';
import { maskPhoneIfRestricted } from '../../utils/permissions';

export function PropertyDetailDrawer() {
  const {
    db,
    selectedPropertyId,
    setSelectedPropertyId,
    permissions,
    updateProperty,
    archiveProperty,
    comparePropertyIds,
    toggleCompareProperty,
    setActiveNav,
    pushToast,
  } = useCRM();

  const prop = useMemo(
    () => db.properties.find((p) => p.id === selectedPropertyId) || null,
    [db.properties, selectedPropertyId]
  );

  const [newPrice, setNewPrice] = useState<string>('');
  const [priceNote, setPriceNote] = useState('');

  if (!prop) return null;

  const isCompared = comparePropertyIds.includes(prop.id);
  const assignedAgent = db.employees.find((e) => e.id === prop.assignedAgentId);

  const handlePriceUpdate = () => {
    const val = Number(newPrice);
    if (!val || val <= 0) return;
    updateProperty(prop.id, { askingPrice: val }, priceNote || 'Updated asking price from property dossier');
    setNewPrice('');
    setPriceNote('');
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex justify-end">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setSelectedPropertyId(null)}
          className="fixed inset-0 bg-black/50"
        />
        <motion.aside
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 w-full max-w-2xl bg-white dark:bg-[#141416] border-l border-[#E8E4DA] dark:border-white/10 h-full flex flex-col shadow-2xl"
        >
          <div className="px-6 py-5 bg-[#111111] text-white border-b border-[#CAA733]/30 flex items-start justify-between gap-4">
            <div>
              <div className="text-[11px] text-[#CAA733] flex items-center gap-2">
                <span className="font-mono-num">{prop.id}</span>
                <span>·</span>
                <span>{prop.category}</span>
                <span>·</span>
                <span>{prop.status}</span>
              </div>
              <h2 className="mt-1 font-display text-xl font-bold text-white">{prop.title}</h2>
              <div className="mt-1 text-xs text-[#D6D2C9] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#CAA733]" />
                {prop.society}, {prop.phase}, Sector {prop.sector}, St {prop.streetNumber}, Plot #{prop.plotNumber}
              </div>
            </div>
            <button
              onClick={() => setSelectedPropertyId(null)}
              className="p-2 rounded-xl text-[#787570] hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="px-6 py-3 bg-[#F8F7F4] dark:bg-white/[0.03] border-b border-[#E8E4DA] dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-[#787570]">Status:</span>
              <select
                value={prop.status}
                onChange={(e) => updateProperty(prop.id, { status: e.target.value as PropertyStatus })}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 text-xs font-semibold"
              >
                {['Available', 'Reserved', 'On Hold', 'Under Negotiation', 'Sold', 'Rented', 'Withdrawn', 'Verification Required'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => toggleCompareProperty(prop.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium border flex items-center gap-1.5 cursor-pointer ${
                  isCompared
                    ? 'bg-[#111111] text-[#CAA733] border-[#111111]'
                    : 'bg-white dark:bg-[#1E1E22] border-[#E8E4DA] dark:border-white/10'
                }`}
              >
                <GitCompare className="w-3.5 h-3.5" /> {isCompared ? 'In Comparison' : 'Compare'}
              </button>
              <button
                onClick={() => window.print()}
                className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Print Summary
              </button>
              <button
                onClick={() => archiveProperty(prop.id, !prop.archived)}
                className="px-3 py-1.5 rounded-xl border border-[#E8E4DA] dark:border-white/10 text-xs cursor-pointer"
              >
                {prop.archived ? 'Restore' : 'Archive'}
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Financials */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-[#111111] text-white border border-[#CAA733]/40">
                <div className="text-[11px] text-[#CAA733]">Asking Price</div>
                <div className="text-lg font-bold font-mono-num mt-0.5">{formatPKR(prop.askingPrice)}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10">
                <div className="text-[11px] text-[#787570]">Minimum Acceptable</div>
                <div className="text-sm font-bold font-mono-num mt-1">
                  {permissions.viewMinPrices ? formatPKR(prop.minAcceptablePrice) : 'Restricted (Role)'}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10">
                <div className="text-[11px] text-[#787570]">Dimensions &amp; Area</div>
                <div className="text-sm font-semibold mt-1">
                  {prop.areaMarla} Marla ({prop.sqYards} sq yds)
                </div>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-[#787570]">{prop.description}</p>

            {/* Specifications Grid */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#787570] mb-2.5">Specifications &amp; Features</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                {[
                  ['Possession', prop.possessionStatus],
                  ['Development', prop.developmentStatus],
                  ['Balloting', prop.ballotingStatus],
                  ['Street Width', prop.streetWidth],
                  ['Transfer Ready', prop.transferAvailable ? 'Available' : 'Pending'],
                  ['Attributes', [prop.corner && 'Corner', prop.parkFacing && 'Park-Facing', prop.mainBoulevard && 'Main Blvd', prop.heighted && 'Heighted'].filter(Boolean).join(', ') || 'Standard'],
                ].map(([k, v]) => (
                  <div key={String(k)} className="p-3 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10">
                    <div className="text-[10px] text-[#787570]">{k}</div>
                    <div className="font-semibold mt-0.5">{v}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Ownership */}
            <div className="p-4 rounded-2xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#CAA733]" /> Ownership &amp; Verification (Demo)
                </span>
                <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                  {prop.verificationStatus}
                </span>
              </div>
              <div>Owner: {permissions.viewSellerContact ? prop.ownerName : 'Masked (Sales Agent Policy)'}</div>
              <div className="font-mono-num">
                Contact: {maskPhoneIfRestricted(prop.ownerPhone, permissions.viewSellerContact)}
              </div>
              <div className="text-[#787570]">Assigned Advisor: {assignedAgent?.name || 'Desk'} · {prop.ownershipNotes}</div>
            </div>

            {/* Price History & Update */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#787570] mb-2.5">Price History</h3>
              <div className="space-y-2 mb-3">
                {prop.priceHistory.map((ph, i) => (
                  <div key={i} className="p-2.5 rounded-xl border border-[#E8E4DA] dark:border-white/10 text-xs flex items-center justify-between">
                    <div>
                      <span className="font-mono-num font-bold">{formatPKR(ph.price)}</span>
                      <span className="text-[#787570] ml-2">{ph.note}</span>
                    </div>
                    <span className="text-[11px] text-[#787570] tabular-nums">{ph.date} · {ph.changedBy}</span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                <input
                  type="number"
                  placeholder="New Asking Price (PKR)"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  className="px-3 py-1.5 text-xs rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
                />
                <input
                  placeholder="Reason for revision"
                  value={priceNote}
                  onChange={(e) => setPriceNote(e.target.value)}
                  className="flex-1 px-3 py-1.5 text-xs rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
                />
                <button
                  onClick={handlePriceUpdate}
                  className="px-3.5 py-1.5 rounded-xl bg-[#CAA733] text-[#111111] text-xs font-semibold cursor-pointer"
                >
                  Update Price
                </button>
              </div>
            </div>

            {/* Media & Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E8E4DA] dark:border-white/10 text-xs">
              <div className="flex items-center gap-3 text-[#787570]">
                <span className="flex items-center gap-1"><Building2 className="w-3.5 h-3.5 text-[#CAA733]" /> Plot Map Ready</span>
                {prop.hasVideoWalkthrough && <span className="flex items-center gap-1"><Video className="w-3.5 h-3.5 text-[#CAA733]" /> Walkthrough</span>}
                <span className="flex items-center gap-1"><FileText className="w-3.5 h-3.5 text-[#CAA733]" /> {prop.documents.length} Demo Docs</span>
              </div>
              <button
                onClick={() => {
                  setSelectedPropertyId(null);
                  setActiveNav('plot-explorer');
                  pushToast({ type: 'info', title: `Locate ${prop.id} on Interactive Plot Explorer` });
                }}
                className="text-xs font-semibold text-[#A88624] dark:text-[#CAA733] hover:underline cursor-pointer"
              >
                View on Plot Explorer →
              </button>
            </div>
          </div>
        </motion.aside>
      </div>
    </AnimatePresence>
  );
}
