import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { CalendarPlus, Check, GitCompare, Handshake, MessageSquare, Sparkles } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { formatPKR } from '../../utils/currency';
import { matchPropertiesForLead } from '../../utils/matching';

export function DivineMatchView() {
  const {
    db,
    toggleShortlistProperty,
    setComparePropertyIds,
    setActiveNav,
    setSelectedPropertyId,
    setSelectedDealId,
    sendWhatsAppMessage,
    createDeal,
    pushToast,
  } = useCRM();

  const buyers = useMemo(
    () =>
      db.leads.filter(
        (l) => !l.archived && (l.category === 'Buyer' || l.category === 'Investor') && l.status === 'Active'
      ),
    [db.leads]
  );

  const [selectedBuyerId, setSelectedBuyerId] = useState<string>('LEAD-SARA');
  const buyer = buyers.find((b) => b.id === selectedBuyerId) || buyers[0];

  const matches = useMemo(() => {
    if (!buyer) return [];
    return matchPropertiesForLead(buyer, db.properties, 12);
  }, [buyer, db.properties]);

  if (!buyer) return null;

  return (
    <div className="space-y-6">
      {/* Header & Buyer Selector */}
      <div className="bg-[#111111] text-white rounded-[20px] border border-[#CAA733]/35 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.14em] uppercase text-[#CAA733]">
            <Sparkles className="w-4 h-4" /> Divine Match Engine
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold">Intelligent Buyer-to-Property Matching</h1>
          <p className="mt-1 text-xs text-[#D6D2C9]">
            Weighted analysis across budget compatibility, DHA phase, preferred sector, plot size, possession, and investment fit. Unavailable plots are automatically excluded.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
          <select
            value={buyer.id}
            onChange={(e) => setSelectedBuyerId(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-[#1E1E22] border border-[#CAA733]/40 text-xs font-semibold text-white min-w-[240px]"
          >
            {buyers.slice(0, 40).map((b) => (
              <option key={b.id} value={b.id}>
                {b.fullName} — {formatPKR(b.maxBudget)} ({b.requiredPlotSize})
              </option>
            ))}
          </select>

          <button
            onClick={() => {
              setComparePropertyIds(matches.slice(0, 3).map((m) => m.property.id));
              setActiveNav('comparisons');
            }}
            className="px-4 py-2.5 rounded-xl bg-[#CAA733] text-[#111111] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <GitCompare className="w-3.5 h-3.5" /> Compare Top 3
          </button>
        </div>
      </div>

      {/* Buyer Requirements Brief */}
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 text-xs">
        <div>
          <div className="text-[#787570]">Customer</div>
          <div className="font-bold mt-0.5">{buyer.fullName}</div>
        </div>
        <div>
          <div className="text-[#787570]">Max Budget</div>
          <div className="font-mono-num font-bold text-[#A88624] dark:text-[#CAA733] mt-0.5">{formatPKR(buyer.maxBudget)}</div>
        </div>
        <div>
          <div className="text-[#787570]">Requirement</div>
          <div className="font-semibold mt-0.5">{buyer.requiredPlotSize} {buyer.propertyType}</div>
        </div>
        <div>
          <div className="text-[#787570]">Preferred Location</div>
          <div className="font-semibold mt-0.5">{buyer.preferredPhase}, Sec {buyer.preferredSector || 'Any'}</div>
        </div>
        <div>
          <div className="text-[#787570]">Purpose</div>
          <div className="font-semibold mt-0.5">{buyer.purpose}</div>
        </div>
        <div>
          <div className="text-[#787570]">Possession</div>
          <div className="font-semibold mt-0.5">{buyer.possessionPreference}</div>
        </div>
      </div>

      {/* Match Results */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {matches.map((m, idx) => {
          const isShortlisted = buyer.shortlistedPropertyIds.includes(m.property.id);
          const circumference = 2 * Math.PI * 24;
          const strokeDashoffset = circumference - (m.score / 100) * circumference;

          return (
            <motion.div
              key={m.property.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: idx * 0.04 }}
              className={`p-5 rounded-2xl border bg-white dark:bg-[#161618] space-y-4 ${
                idx === 0 ? 'border-[#CAA733] shadow-sm' : 'border-[#E8E4DA] dark:border-white/10'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-[11px] text-[#787570]">
                    <span className="font-mono-num">{m.property.id}</span> · {m.property.phase} Sector {m.property.sector} · Plot #{m.property.plotNumber}
                  </div>
                  <button
                    onClick={() => setSelectedPropertyId(m.property.id)}
                    className="text-base font-bold hover:text-[#A88624] dark:hover:text-[#CAA733] text-left cursor-pointer"
                  >
                    {m.property.title}
                  </button>
                  <div className="flex items-center gap-3 text-sm font-bold font-mono-num text-[#A88624] dark:text-[#CAA733]">
                    <span>{formatPKR(m.property.askingPrice)}</span>
                    <span className="text-xs font-normal text-[#787570]">
                      ({m.budgetDiff >= 0 ? `${formatPKR(m.budgetDiff)} under ceiling` : `${formatPKR(Math.abs(m.budgetDiff))} over ceiling`})
                    </span>
                  </div>
                </div>

                {/* Animated Progress Ring */}
                <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                  <svg className="w-16 h-16 -rotate-90" viewBox="0 0 60 60">
                    <circle cx="30" cy="30" r="24" fill="none" stroke="currentColor" strokeWidth="4" className="text-[#E8E4DA] dark:text-white/10" />
                    <motion.circle
                      cx="30"
                      cy="30"
                      r="24"
                      fill="none"
                      stroke="#CAA733"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      initial={{ strokeDashoffset: circumference }}
                      animate={{ strokeDashoffset }}
                      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xs font-extrabold font-mono-num">{m.score}%</span>
                  </div>
                </div>
              </div>

              {/* Match Explanation */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                {m.criteria.map((c) => (
                  <div
                    key={c.label}
                    className={`flex items-center gap-1.5 ${
                      c.met
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : c.compromise
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-[#787570]'
                    }`}
                  >
                    {c.met ? <Check className="w-3.5 h-3.5 shrink-0" /> : <span>•</span>}
                    <span>{c.label}</span>
                  </div>
                ))}
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E8E4DA] dark:border-white/5">
                <button
                  onClick={() => toggleShortlistProperty(buyer.id, m.property.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer ${
                    isShortlisted
                      ? 'bg-[#111111] text-[#CAA733] border-[#111111]'
                      : 'border-[#E8E4DA] dark:border-white/10'
                  }`}
                >
                  {isShortlisted ? 'Shortlisted' : 'Shortlist'}
                </button>
                <button
                  onClick={() => {
                    const msg = `Assalam-o-Alaikum ${buyer.fullName}, Divine Match identified a ${m.score}% fit for your ${buyer.requiredPlotSize} search: ${m.property.title} (Plot #${m.property.plotNumber}, ${m.property.phase} Sector ${m.property.sector}) at ${formatPKR(m.property.askingPrice)}. Let us arrange a viewing!`;
                    sendWhatsAppMessage(buyer.id, msg, m.property.id);
                    setActiveNav('communications');
                  }}
                  className="px-3 py-1.5 rounded-xl border border-[#E8E4DA] dark:border-white/10 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-[#CAA733]" /> Send WhatsApp Pitch
                </button>
                <button
                  onClick={() => setActiveNav('site-visits')}
                  className="px-3 py-1.5 rounded-xl border border-[#E8E4DA] dark:border-white/10 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                >
                  <CalendarPlus className="w-3.5 h-3.5 text-[#CAA733]" /> Book Visit
                </button>
                <button
                  onClick={() => {
                    const res = createDeal({ leadId: buyer.id, propertyId: m.property.id });
                    if (res.ok && res.deal) {
                      setSelectedDealId(res.deal.id);
                      setActiveNav('deals');
                    } else if (res.error) {
                      pushToast({ type: 'error', title: res.error });
                    }
                  }}
                  className="px-3 py-1.5 rounded-xl bg-[#CAA733] text-[#111111] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Handshake className="w-3.5 h-3.5" /> Negotiate
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
