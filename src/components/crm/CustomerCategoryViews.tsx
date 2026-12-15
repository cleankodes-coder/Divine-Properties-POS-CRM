import React, { useMemo } from 'react';
import { Briefcase, Globe, KeyRound, Sparkles, TrendingUp, UserCheck } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { formatPKR } from '../../utils/currency';
import { maskPhoneIfRestricted } from '../../utils/permissions';

export function BuyersView() {
  const { db, currentRole, currentUser, setSelectedLeadId, setSelectedLeadTab } = useCRM();

  const buyers = useMemo(() => {
    return db.leads.filter((l) => {
      if (l.archived || l.category !== 'Buyer') return false;
      if (currentRole === 'Sales Agent' && l.assignedAgentId !== currentUser.id) return false;
      return true;
    });
  }, [db.leads, currentRole, currentUser.id]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold flex items-center gap-2">
          <UserCheck className="w-5 h-5 text-[#CAA733]" /> Active Buyers &amp; Overseas Clients
        </h1>
        <p className="text-xs text-[#787570] mt-0.5">
          {buyers.length} qualified buyers with tracked budgets, shortlisted plots, viewings, and purchase readiness
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {buyers.slice(0, 24).map((b) => {
          const visits = db.appointments.filter((a) => a.leadId === b.id).length;
          const negs = db.deals.filter((d) => d.leadId === b.id).length;
          return (
            <div
              key={b.id}
              onClick={() => {
                setSelectedLeadTab('overview');
                setSelectedLeadId(b.id);
              }}
              className="p-4 rounded-2xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 hover:border-[#CAA733] cursor-pointer space-y-3"
            >
              <div className="flex items-center justify-between text-[11px] text-[#787570]">
                <span className="flex items-center gap-1">
                  {b.residencyType === 'Overseas' && <Globe className="w-3 h-3 text-[#CAA733]" />}
                  {b.residencyType} · {b.source}
                </span>
                <span className="font-semibold text-[#A88624] dark:text-[#CAA733]">{b.timeline}</span>
              </div>
              <div>
                <div className="text-sm font-bold">{b.fullName}</div>
                <div className="text-xs text-[#787570]">
                  {b.requiredPlotSize} {b.propertyType} · {b.preferredPhase} {b.preferredSector ? `Sec ${b.preferredSector}` : ''}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#E8E4DA] dark:border-white/5 text-[11px]">
                <div>
                  <div className="text-[#787570]">Budget</div>
                  <div className="font-mono-num font-bold">{formatPKR(b.maxBudget)}</div>
                </div>
                <div>
                  <div className="text-[#787570]">Shortlisted</div>
                  <div className="font-mono-num font-bold">{b.shortlistedPropertyIds.length}</div>
                </div>
                <div>
                  <div className="text-[#787570]">Visits / Deals</div>
                  <div className="font-mono-num font-bold">{visits} / {negs}</div>
                </div>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedLeadTab('matches');
                  setSelectedLeadId(b.id);
                }}
                className="w-full py-1.5 rounded-xl bg-[#CAA733]/15 hover:bg-[#CAA733]/25 text-[#A88624] dark:text-[#CAA733] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" /> Run Divine Match
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function SellersView() {
  const { db, permissions, setSelectedLeadId, setSelectedPropertyId } = useCRM();

  const sellers = useMemo(
    () => db.leads.filter((l) => !l.archived && (l.category === 'Seller' || l.category === 'Property Owner')),
    [db.leads]
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-[#CAA733]" /> Property Sellers &amp; Owners
        </h1>
        <p className="text-xs text-[#787570] mt-0.5">
          {sellers.length} property owners · Seller contact and minimum acceptable prices follow active role permissions
        </p>
      </div>

      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E8E4DA] dark:border-white/10 text-[11px] text-[#787570] uppercase bg-[#F8F7F4]/60 dark:bg-white/[0.02]">
                <th className="py-3 px-4">Owner</th>
                <th className="py-3 px-4">Market / Location</th>
                <th className="py-3 px-4 text-right">Asking Price</th>
                <th className="py-3 px-4 text-right">Min Acceptable</th>
                <th className="py-3 px-4">Valuation</th>
                <th className="py-3 px-4">Advisor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E4DA] dark:divide-white/5">
              {sellers.slice(0, 35).map((s, idx) => {
                const ownedProp = db.properties[idx + 15];
                const agent = db.employees.find((e) => e.id === s.assignedAgentId);
                return (
                  <tr
                    key={s.id}
                    onClick={() => setSelectedLeadId(s.id)}
                    className="hover:bg-[#F8F7F4] dark:hover:bg-white/[0.03] cursor-pointer"
                  >
                    <td className="py-3 px-4">
                      <div className="font-semibold">{s.fullName}</div>
                      <div className="text-[11px] text-[#787570] font-mono-num">
                        {maskPhoneIfRestricted(s.phone, permissions.viewSellerContact)}
                      </div>
                    </td>
                    <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                      {ownedProp ? (
                        <button
                          onClick={() => setSelectedPropertyId(ownedProp.id)}
                          className="text-left hover:text-[#A88624] cursor-pointer"
                        >
                          <div className="font-medium">{ownedProp.title}</div>
                          <div className="text-[11px] text-[#787570]">{ownedProp.status}</div>
                        </button>
                      ) : (
                        <span>{s.preferredPhase}</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-semibold">
                      {ownedProp ? formatPKR(ownedProp.askingPrice) : formatPKR(s.maxBudget)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num">
                      {permissions.viewMinPrices && ownedProp
                        ? formatPKR(ownedProp.minAcceptablePrice)
                        : 'Restricted'}
                    </td>
                    <td className="py-3 px-4">
                      {s.valuationRequest?.requested ? 'Valuation Requested' : 'Listed'}
                    </td>
                    <td className="py-3 px-4">{agent?.name || 'Desk'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function InvestorsView() {
  const { db, setSelectedLeadId } = useCRM();

  const investors = useMemo(
    () => db.leads.filter((l) => !l.archived && l.category === 'Investor'),
    [db.leads]
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold flex items-center gap-2">
          <Briefcase className="w-5 h-5 text-[#CAA733]" /> Investor Portfolios &amp; Advisory
        </h1>
        <p className="text-xs text-[#787570] mt-0.5">
          {investors.length} investor accounts · Estimated current values are manually entered indicators, separate from confirmed closed deals
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {investors.map((inv) => {
          const item = inv.portfolioItems?.[0];
          const estGain = item ? item.estimatedCurrentValue - item.acquisitionCost : 0;
          const estPct = item && item.acquisitionCost > 0 ? ((estGain / item.acquisitionCost) * 100).toFixed(1) : '0';

          return (
            <div
              key={inv.id}
              onClick={() => setSelectedLeadId(inv.id)}
              className="p-5 rounded-2xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 hover:border-[#CAA733] cursor-pointer space-y-3"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-bold">{inv.fullName}</div>
                  <div className="text-[11px] text-[#787570]">
                    {inv.residencyType} ({inv.city}) · Target: {inv.preferredPhase}
                  </div>
                </div>
                <span className="text-xs font-mono-num font-bold text-[#A88624] dark:text-[#CAA733]">
                  Deployable: {formatPKR(inv.maxBudget)}
                </span>
              </div>

              {item && (
                <div className="p-3.5 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{item.propertyTitle}</span>
                    <span className="text-[10px] text-[#787570]">Acquired {item.acquiredYear}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <div>
                      <div className="text-[10px] text-[#787570]">Acquisition Cost</div>
                      <div className="font-mono-num font-semibold">{formatPKR(item.acquisitionCost)}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#787570]">Est. Current Value</div>
                      <div className="font-mono-num font-semibold">{formatPKR(item.estimatedCurrentValue)}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#787570]">Est. Appreciation</div>
                      <div className="font-mono-num font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                        <TrendingUp className="w-3 h-3" /> +{estPct}%
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
