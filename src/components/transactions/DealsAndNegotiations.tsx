import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Compass, Handshake, Plus, ShieldCheck, Wallet, X } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { formatExactPKR, formatKarachiDateTime, formatPKR } from '../../utils/currency';
import { calculateDealPaidAndRemaining } from '../../utils/financials';
import { MOTION_EASE } from '../motion/MotionPrimitives';

export function DealsAndNegotiations({ initialFilter = 'All' }: { initialFilter?: 'Active' | 'Closed' | 'All' }) {
  const {
    db,
    currentRole,
    currentUser,
    permissions,
    selectedDealId,
    setSelectedDealId,
    createDeal,
    recordNegotiationOffer,
    updateChecklistItem,
    closeDeal,
    setActiveNav,
    setSelectedPartyId,
    upsertParty,
    recentlyClosedDealId,
    dismissClosedDealBanner,
    pushToast,
  } = useCRM();

  const [filterStage, setFilterStage] = useState<'Active' | 'Closed' | 'All'>(initialFilter);

  useEffect(() => {
    setFilterStage(initialFilter);
  }, [initialFilter]);
  const [showNewModal, setShowNewModal] = useState(false);
  const [newDealLead, setNewDealLead] = useState('LEAD-SARA');
  const [newDealProp, setNewDealProp] = useState('PROP-003');
  const [newDealOffer, setNewDealOffer] = useState(9_000_000);

  // Offer input
  const [offerBy, setOfferBy] = useState<'Buyer' | 'Seller' | 'Management'>('Buyer');
  const [offerAmount, setOfferAmount] = useState<string>('');
  const [offerNote, setOfferNote] = useState('');
  const [setAsFinal, setSetAsFinal] = useState(true);

  const visibleDeals = useMemo(() => {
    return db.deals.filter((d) => {
      if (currentRole === 'Sales Agent' && d.agentId !== currentUser.id) return false;
      if (filterStage === 'Active') return d.stage !== 'Closed' && d.stage !== 'Cancelled';
      if (filterStage === 'Closed') return d.stage === 'Closed';
      return true;
    });
  }, [db.deals, currentRole, currentUser.id, filterStage]);

  const activeDeal =
    visibleDeals.find((d) => d.id === selectedDealId) || visibleDeals[0] || null;

  const dealLead = activeDeal ? db.leads.find((l) => l.id === activeDeal.leadId) : null;
  const dealProp = activeDeal ? db.properties.find((p) => p.id === activeDeal.propertyId) : null;
  const dealAgent = activeDeal ? db.employees.find((e) => e.id === activeDeal.agentId) : null;

  const paymentSummary = activeDeal
    ? calculateDealPaidAndRemaining(activeDeal, db.payments)
    : { totalPaid: 0, approvedPaid: 0, pendingApproval: 0, remainingBalance: 0 };

  const handleLogOffer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDeal) return;
    const amt = Number(offerAmount);
    if (!amt || amt <= 0) return;
    recordNegotiationOffer(
      activeDeal.id,
      offerBy,
      amt,
      offerNote || `${offerBy} updated negotiation figure`,
      setAsFinal
    );
    setOfferAmount('');
    setOfferNote('');
  };

  const handleCreateDeal = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createDeal({
      leadId: newDealLead,
      propertyId: newDealProp,
      buyerOffer: Number(newDealOffer),
    });
    if (!res.ok && res.error) {
      pushToast({ type: 'error', title: 'Cannot Open Deal', description: res.error });
      return;
    }
    if (res.deal) setSelectedDealId(res.deal.id);
    setShowNewModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <Compass className="w-5 h-5 text-[#CAA733]" /> Deals &amp; Negotiations Room
          </h1>
          <p className="text-xs text-[#787570] mt-0.5">
            Track offers, counteroffers, token approvals, transfer checklists, and final deal closing
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-xl text-xs">
            {(['All', 'Active', 'Closed'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilterStage(f)}
                className={`px-3 py-1 rounded-lg cursor-pointer ${
                  filterStage === f ? 'bg-[#111111] text-[#CAA733]' : 'text-[#787570]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          <button
            onClick={() => setShowNewModal(true)}
            className="px-4 py-2 rounded-xl bg-[#CAA733] text-[#111111] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Open Deal
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Deals List */}
        <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-4 space-y-2.5 max-h-[75vh] overflow-y-auto">
          <div className="text-xs font-bold uppercase tracking-wider text-[#787570] px-1">
            Transactions ({visibleDeals.length})
          </div>
          {visibleDeals.map((d) => {
            const lead = db.leads.find((l) => l.id === d.leadId);
            const prop = db.properties.find((p) => p.id === d.propertyId);
            const selected = activeDeal?.id === d.id;
            return (
              <button
                key={d.id}
                onClick={() => setSelectedDealId(d.id)}
                className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[#111111] text-white border-[#CAA733]'
                    : 'bg-[#F8F7F4] dark:bg-white/[0.03] border-[#E8E4DA] dark:border-white/10 hover:border-[#CAA733]'
                }`}
              >
                <div className="flex items-center justify-between text-[10px]">
                  <span className={selected ? 'text-[#CAA733]' : 'text-[#787570]'}>{d.id}</span>
                  <span className={`font-semibold ${d.stage === 'Closed' ? 'text-emerald-500' : 'text-[#CAA733]'}`}>
                    {d.stage}
                  </span>
                </div>
                <div className="text-xs font-bold mt-1">{lead?.fullName || d.leadId}</div>
                <div className={`text-[11px] truncate ${selected ? 'text-[#D6D2C9]' : 'text-[#787570]'}`}>
                  {prop?.title || d.propertyId}
                </div>
                <div className="text-xs font-mono-num font-bold mt-1.5">
                  {formatPKR(d.finalAgreedPrice)}
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Deal Room */}
        {activeDeal ? (
          <div className="xl:col-span-2 bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-6 space-y-6">
            {/* Deal Header */}
            <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E8E4DA] dark:border-white/10">
              <div>
                <div className="text-xs text-[#A88624] dark:text-[#CAA733] font-semibold">
                  {activeDeal.id} · {activeDeal.stage} · Advisor: {dealAgent?.name}
                </div>
                <h2 className="font-display text-xl font-bold mt-1">
                  {dealLead?.fullName} — {dealProp?.title}
                </h2>
                <div className="text-xs text-[#787570] mt-0.5">
                  Seller: {permissions.viewSellerContact ? dealProp?.ownerName : 'Masked (Role Policy)'} · {dealProp?.phase} Sector {dealProp?.sector} Plot #{dealProp?.plotNumber}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {permissions.accessFinancialReports && (
                  <button
                    onClick={() => {
                      const existingParty = db.parties.find((p) => p.linkedLeadId === activeDeal.leadId);
                      if (existingParty) {
                        setSelectedPartyId(existingParty.id);
                      } else if (dealLead) {
                        const created = upsertParty({
                          name: dealLead.fullName,
                          partyType: 'Buyer',
                          phone: dealLead.phone,
                          whatsapp: dealLead.whatsapp,
                          city: dealLead.city,
                          linkedLeadId: dealLead.id,
                          openingReceivable: 0,
                          openingPayable: 0,
                        });
                        setSelectedPartyId(created.id);
                      }
                      setActiveNav('party-khata');
                    }}
                    className="px-3.5 py-2 rounded-xl border border-[#CAA733]/50 bg-[#CAA733]/10 hover:bg-[#CAA733]/20 text-[#A88624] dark:text-[#F2E7C2] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Wallet className="w-3.5 h-3.5" /> View Financial Account
                  </button>
                )}

                {activeDeal.stage !== 'Closed' ? (
                  <button
                    onClick={() => {
                      const res = closeDeal(activeDeal.id);
                      if (!res.ok && res.error) {
                        pushToast({ type: 'error', title: 'Cannot Close Deal Yet', description: res.error });
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-[#CAA733] hover:bg-[#b8962a] text-[#111111] text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Handshake className="w-4 h-4" /> Close Deal
                  </button>
                ) : (
                  <div className="px-3.5 py-2 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap">
                    <CheckCircle2 className="w-4 h-4" /> Deal Closed
                  </div>
                )}
              </div>
            </div>

            {/* Signature Deal Closed Luxury Confirmation Card */}
            <AnimatePresence>
              {recentlyClosedDealId === activeDeal.id && (
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.34, ease: MOTION_EASE }}
                  className="rounded-2xl bg-[#111111] text-white border border-[#CAA733] p-5 shadow-lg space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-5 h-5 text-[#CAA733] shrink-0" />
                      <div>
                        <div className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#CAA733]">
                          Transaction Completed · Property Marked Sold
                        </div>
                        <div className="text-sm font-bold text-[#F2E7C2] mt-0.5">
                          {dealLead?.fullName} — {dealProp?.title}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={dismissClosedDealBanner}
                      className="p-1.5 rounded-lg text-[#787570] hover:text-white cursor-pointer"
                      aria-label="Dismiss deal confirmation"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-white/10 text-xs">
                    <div>
                      <div className="text-[#787570] text-[10px]">Final Deal Value</div>
                      <div className="font-mono-num font-bold text-white mt-0.5">
                        {formatExactPKR(activeDeal.finalAgreedPrice)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#787570] text-[10px]">Gross Commission</div>
                      <div className="font-mono-num font-bold text-[#F2E7C2] mt-0.5">
                        {formatExactPKR(activeDeal.grossCommission)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#787570] text-[10px]">Agent Share ({activeDeal.agentSplitPercent}%)</div>
                      <div className="font-mono-num font-bold text-emerald-400 mt-0.5">
                        {formatExactPKR(activeDeal.agentCommission)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#787570] text-[10px]">Agency Net Share</div>
                      <div className="font-mono-num font-bold text-[#CAA733] mt-0.5">
                        {formatExactPKR(activeDeal.agencyNetShare)}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Financial Delta Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10">
                <div className="text-[11px] text-[#787570]">Original Asking</div>
                <div className="text-sm font-bold font-mono-num mt-0.5">{formatPKR(activeDeal.askingPrice)}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#111111] text-white border border-[#CAA733]/40">
                <div className="text-[11px] text-[#CAA733]">Final Agreed Price</div>
                <div className="text-sm font-bold font-mono-num mt-0.5">{formatPKR(activeDeal.finalAgreedPrice)}</div>
                <div className="text-[10px] text-[#D6D2C9]">
                  Diff: {formatPKR(activeDeal.askingPrice - activeDeal.finalAgreedPrice)} below ask
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10">
                <div className="text-[11px] text-[#787570]">Approved Paid</div>
                <div className="text-sm font-bold font-mono-num text-emerald-700 dark:text-emerald-400 mt-0.5">
                  {formatPKR(paymentSummary.approvedPaid)}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10">
                <div className="text-[11px] text-[#787570]">Remaining Balance</div>
                <div className="text-sm font-bold font-mono-num mt-0.5">
                  {formatPKR(paymentSummary.remainingBalance)}
                </div>
              </div>
            </div>

            {/* Negotiation Timeline & Log Offer */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#787570]">Negotiation Timeline</h3>
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {activeDeal.negotiationHistory.map((nh) => (
                    <div key={nh.id} className="p-3 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.03] border border-[#E8E4DA] dark:border-white/10 text-xs">
                      <div className="flex items-center justify-between text-[11px] text-[#787570]">
                        <span className="font-semibold text-[#A88624] dark:text-[#CAA733]">{nh.by} ({nh.authorName})</span>
                        <span className="tabular-nums">{formatKarachiDateTime(nh.date)}</span>
                      </div>
                      <div className="font-mono-num font-bold mt-0.5">{formatPKR(nh.amount)}</div>
                      <div className="text-[#787570] mt-0.5">{nh.note}</div>
                    </div>
                  ))}
                </div>

                {activeDeal.stage !== 'Closed' && (
                  <form onSubmit={handleLogOffer} className="p-3.5 rounded-xl border border-[#E8E4DA] dark:border-white/10 space-y-2.5 text-xs">
                    <div className="font-semibold">Record Offer / Final Agreed Price</div>
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={offerBy}
                        onChange={(e) => setOfferBy(e.target.value as 'Buyer' | 'Seller' | 'Management')}
                        className="px-2.5 py-1.5 rounded-lg bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
                      >
                        <option value="Buyer">Buyer Offer</option>
                        <option value="Seller">Seller Counter</option>
                        <option value="Management">MD Agreed Price</option>
                      </select>
                      <input
                        type="number"
                        required
                        placeholder="Amount (e.g. 9000000)"
                        value={offerAmount}
                        onChange={(e) => setOfferAmount(e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
                      />
                    </div>
                    <input
                      placeholder="Negotiation note..."
                      value={offerNote}
                      onChange={(e) => setOfferNote(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
                    />
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-1.5 text-[11px]">
                        <input
                          type="checkbox"
                          checked={setAsFinal}
                          onChange={(e) => setSetAsFinal(e.target.checked)}
                          className="accent-[#CAA733]"
                        />
                        Set as Final Agreed Price
                      </label>
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-lg bg-[#111111] text-[#CAA733] font-semibold cursor-pointer"
                      >
                        Record
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Transfer Checklist & Commission Summary */}
              <div className="space-y-4">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#787570] mb-2">
                    Transfer Compliance Checklist (Demo)
                  </h3>
                  <div className="space-y-2">
                    {activeDeal.transferChecklist.map((chk) => (
                      <div
                        key={chk.id}
                        className="p-2.5 rounded-xl border border-[#E8E4DA] dark:border-white/10 text-xs flex items-center justify-between gap-2"
                      >
                        <span className={chk.status === 'Completed' ? 'font-semibold' : ''}>{chk.label}</span>
                        <select
                          value={chk.status}
                          disabled={activeDeal.stage === 'Closed'}
                          onChange={(e) =>
                            updateChecklistItem(activeDeal.id, chk.id, e.target.value as 'Pending' | 'In Progress' | 'Completed')
                          }
                          className="px-2 py-1 rounded-lg bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 text-[11px]"
                        >
                          <option value="Pending">Pending</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Commission Snapshot */}
                <div className="p-4 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#CAA733]" /> Commission Agreement
                    </span>
                    <button
                      onClick={() => setActiveNav('commissions')}
                      className="text-[11px] font-semibold text-[#A88624] dark:text-[#CAA733] hover:underline cursor-pointer"
                    >
                      Configure Rates →
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <div>
                      <div className="text-[10px] text-[#787570]">Gross ({activeDeal.commissionRatePercent}%)</div>
                      <div className="font-mono-num font-bold">{formatExactPKR(activeDeal.grossCommission)}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#787570]">Agent ({activeDeal.agentSplitPercent}%)</div>
                      <div className="font-mono-num font-bold">{formatExactPKR(activeDeal.agentCommission)}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#787570]">Agency Net</div>
                      <div className="font-mono-num font-bold text-[#A88624] dark:text-[#CAA733]">
                        {formatExactPKR(activeDeal.agencyNetShare)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => setActiveNav('payments')}
                    className="flex-1 py-2 rounded-xl border border-[#E8E4DA] dark:border-white/10 text-xs font-semibold hover:border-[#CAA733] cursor-pointer"
                  >
                    Record Token / Payment
                  </button>
                  <button
                    onClick={() => setActiveNav('transfers')}
                    className="flex-1 py-2 rounded-xl border border-[#E8E4DA] dark:border-white/10 text-xs font-semibold hover:border-[#CAA733] cursor-pointer"
                  >
                    Transfer Desk
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="xl:col-span-2 bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-10 text-center text-xs text-[#787570]">
            Select or open a deal to begin negotiation.
          </div>
        )}
      </div>

      {/* New Deal Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55">
          <form
            onSubmit={handleCreateDeal}
            className="w-full max-w-md bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-6 space-y-4"
          >
            <h2 className="text-base font-bold">Open New Deal &amp; Negotiation</h2>
            <div className="space-y-3 text-xs">
              <select
                value={newDealLead}
                onChange={(e) => setNewDealLead(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              >
                {db.leads.slice(0, 40).map((l) => (
                  <option key={l.id} value={l.id}>{l.fullName} ({formatPKR(l.maxBudget)})</option>
                ))}
              </select>
              <select
                value={newDealProp}
                onChange={(e) => setNewDealProp(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              >
                {db.properties.filter((p) => p.status !== 'Sold').slice(0, 40).map((p) => (
                  <option key={p.id} value={p.id}>{p.id} · {p.title} ({formatPKR(p.askingPrice)})</option>
                ))}
              </select>
              <input
                type="number"
                value={newDealOffer}
                onChange={(e) => setNewDealOffer(Number(e.target.value))}
                placeholder="Initial Offer (PKR)"
                className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowNewModal(false)} className="px-4 py-2 text-xs rounded-xl border border-[#E8E4DA] dark:border-white/10 cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 text-xs font-semibold rounded-xl bg-[#CAA733] text-[#111111] cursor-pointer">
                Open Deal Room
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
