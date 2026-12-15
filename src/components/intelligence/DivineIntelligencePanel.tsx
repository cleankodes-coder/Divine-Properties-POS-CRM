import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, ArrowRight, Building2, Send, Sparkles, User, X } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { computeExecutiveFinancials, computePropertyFinancialSummary } from '../../utils/accountingEngine';
import { getISODateOffset } from '../../utils/currency';
import { matchPropertiesForLead } from '../../utils/matching';
import { Lead, Property } from '../../types/crm';

interface QueryResult {
  id: string;
  question: string;
  summary: string;
  metrics?: { label: string; value: string }[];
  properties?: Property[];
  leads?: Lead[];
  actionLabel?: string;
  onAction?: () => void;
}

const SUGGESTED_QUESTIONS = [
  'Aaj kitna paisa receive hua?',
  'Is mahine ka actual profit kitna hai?',
  'Hamza se kitna lena hai?',
  'Kis dealer ko payment karni hai?',
  'Kaunsi installments overdue hain?',
  'DHA Phase 3 mein kitna investment hai?',
  'Kis agent ki commission pending hai?',
  'Aaj office ka kitna kharcha hua?',
  'Show me all available 10 Marla plots under 1 Crore.',
  'Find properties for Sara Malik.',
];

export function DivineIntelligencePanel() {
  const {
    db,
    intelligenceOpen,
    setIntelligenceOpen,
    setSelectedLeadId,
    setSelectedPropertyId,
    setSelectedPartyId,
    setActiveNav,
    permissions,
    formatDisplayPKR,
  } = useCRM();

  const [input, setInput] = useState('');
  const [history, setHistory] = useState<QueryResult[]>([]);

  const today = getISODateOffset(0);
  const monthStart = `${today.slice(0, 7)}-01`;
  const exec = useMemo(
    () => computeExecutiveFinancials(db, monthStart, today, today),
    [db, monthStart, today]
  );

  const overdueInstallments = useMemo(
    () =>
      (db.installmentSchedules || []).filter(
        (i) => i.status === 'Overdue' || (i.status !== 'Paid' && i.dueDate < today)
      ),
    [db.installmentSchedules, today]
  );

  const runQuery = (rawQuestion: string) => {
    const q = rawQuestion.trim();
    if (!q) return;
    const lower = q.toLowerCase();
    let result: QueryResult = {
      id: `${Date.now()}`,
      question: q,
      summary: '',
    };

    const requireFinance = () => {
      if (!permissions.accessFinancialReports) {
        result.summary = 'Financial figures and Bahi Khata metrics are restricted under your current simulated role.';
        return false;
      }
      return true;
    };

    // 1. Roman Urdu / English Today's Collections
    if (
      lower.includes('aaj kitna paisa') ||
      lower.includes('today receive') ||
      lower.includes('aaj ki vasooli') ||
      lower.includes('received today')
    ) {
      if (requireFinance()) {
        const todaysInVouchers = (db.vouchers || []).filter(
          (v) => v.status !== 'Draft' && v.date === today && v.cashInDelta > 0 && v.type !== 'Cash to Bank' && v.type !== 'Bank to Cash'
        );
        result.summary = `Aaj (${today}) total ${formatDisplayPKR(exec.todaysCollections, true)} receive hua hai across ${todaysInVouchers.length} vouchers, jabke ${formatDisplayPKR(exec.todaysPayments, true)} payment/kharcha out hua hai.`;
        result.metrics = [
          { label: "Aaj Receive (In)", value: formatDisplayPKR(exec.todaysCollections, true) },
          { label: "Aaj Payment/Out", value: formatDisplayPKR(exec.todaysPayments, true) },
          { label: 'Physical Cash Safe', value: formatDisplayPKR(exec.totalCashAvailable, true) },
          { label: 'Total Bank Balance', value: formatDisplayPKR(exec.totalBankBalance, true) },
        ];
        result.actionLabel = 'Open Roznamcha';
        result.onAction = () => {
          setActiveNav('roznamcha');
          setIntelligenceOpen(false);
        };
      }
    }
    // 2. Monthly Actual Net Profit
    else if (lower.includes('profit') || lower.includes('munafa')) {
      if (requireFinance()) {
        result.summary = `Is mahine (${monthStart} to ${today}) Divine Properties ka actual net business profit ${formatDisplayPKR(exec.netBusinessProfitPeriod, true)} hai (Operating expenses ${formatDisplayPKR(exec.periodOfficeExpenses, true)} minus karne ke baad). All-time cumulative profit ${formatDisplayPKR(exec.netBusinessProfitAllTime, true)} hai.`;
        result.metrics = [
          { label: 'This Month Net Profit', value: formatDisplayPKR(exec.netBusinessProfitPeriod, true) },
          { label: 'This Month Expenses', value: formatDisplayPKR(exec.periodOfficeExpenses, true) },
          { label: 'All-Time Net Profit', value: formatDisplayPKR(exec.netBusinessProfitAllTime, true) },
          { label: 'Spendable Agency Funds', value: formatDisplayPKR(exec.spendableAgencyFunds, true) },
        ];
        result.actionLabel = 'Open Profit & Loss Report';
        result.onAction = () => {
          setActiveNav('financial-reports');
          setIntelligenceOpen(false);
        };
      }
    }
    // 3. Party Khata Query ("Hamza se kitna lena hai?" or any party name)
    else if (
      lower.includes('hamza') ||
      lower.includes('lena hai') ||
      lower.includes('kitna lena') ||
      lower.includes('receivable')
    ) {
      if (requireFinance()) {
        const matchedParty = exec.partyLedgers.find((p) =>
          lower.includes(p.party.name.toLowerCase()) ||
          p.party.name
            .toLowerCase()
            .split(' ')
            .some((word) => word.length > 3 && lower.includes(word))
        );
        if (matchedParty) {
          result.summary = `${matchedParty.party.name} (${matchedParty.party.partyType}) ka total billed ${formatDisplayPKR(matchedParty.totalReceivableAdded, true)}, received ${formatDisplayPKR(matchedParty.totalReceivableCollected, true)}, aur baqi Lena Hai ${formatDisplayPKR(matchedParty.currentReceivable, true)} hai.`;
          result.metrics = [
            { label: 'Total Agreed / Billed', value: formatDisplayPKR(matchedParty.totalReceivableAdded, true) },
            { label: 'Collected', value: formatDisplayPKR(matchedParty.totalReceivableCollected, true) },
            { label: 'Remaining Lena Hai', value: formatDisplayPKR(matchedParty.currentReceivable, true) },
            { label: 'Remaining Dena Hai', value: formatDisplayPKR(matchedParty.currentPayable, true) },
          ];
          result.actionLabel = `Open ${matchedParty.party.name}'s Khata`;
          result.onAction = () => {
            setSelectedPartyId(matchedParty.party.id);
            setActiveNav('party-khata');
            setIntelligenceOpen(false);
          };
        } else {
          const topReceivables = exec.partyLedgers
            .filter((p) => p.currentReceivable > 0)
            .sort((a, b) => b.currentReceivable - a.currentReceivable);
          result.summary = `Total Lena Hai (Receivables) ${formatDisplayPKR(exec.totalReceivablesLenaHai, true)} hai across ${topReceivables.length} parties.`;
          result.metrics = topReceivables.slice(0, 4).map((p) => ({
            label: p.party.name,
            value: formatDisplayPKR(p.currentReceivable, true),
          }));
          result.actionLabel = 'Open Receivables (Lena Hai)';
          result.onAction = () => {
            setActiveNav('receivables');
            setIntelligenceOpen(false);
          };
        }
      }
    }
    // 4. Dealer / Vendor Payables ("Kis dealer ko payment karni hai?")
    else if (
      lower.includes('dealer') ||
      lower.includes('dena hai') ||
      lower.includes('payment karni') ||
      lower.includes('payable')
    ) {
      if (requireFinance()) {
        const payables = exec.partyLedgers
          .filter((p) => p.currentPayable > 0)
          .sort((a, b) => b.currentPayable - a.currentPayable);
        result.summary = `Total Dena Hai (Payables) ${formatDisplayPKR(exec.totalPayablesDenaHai, true)} hai across ${payables.length} dealers, vendors, and agents.`;
        result.metrics = payables.slice(0, 4).map((p) => ({
          label: `${p.party.name} (${p.party.partyType})`,
          value: formatDisplayPKR(p.currentPayable, true),
        }));
        result.actionLabel = 'Open Payables (Dena Hai)';
        result.onAction = () => {
          setActiveNav('payables');
          setIntelligenceOpen(false);
        };
      }
    }
    // 5. Overdue Installments ("Kaunsi installments overdue hain?")
    else if (lower.includes('installment') || lower.includes('overdue') || lower.includes('qist')) {
      if (requireFinance()) {
        const totalOverdue = overdueInstallments.reduce((s, i) => s + (i.amountDue - i.amountPaid), 0);
        result.summary = `${overdueInstallments.length} installments overdue hain, jinka total baqi amount ${formatDisplayPKR(totalOverdue, true)} hai.`;
        result.metrics = overdueInstallments.slice(0, 4).map((i) => ({
          label: `${i.title} (Due ${i.dueDate})`,
          value: formatDisplayPKR(i.amountDue - i.amountPaid, true),
        }));
        result.actionLabel = 'Open Payments & Installments';
        result.onAction = () => {
          setActiveNav('payments');
          setIntelligenceOpen(false);
        };
      }
    }
    // 6. Phase/Property Investment ("DHA Phase 3 mein kitna investment hai?")
    else if (lower.includes('investment')) {
      if (requireFinance()) {
        const phaseFilter = lower.includes('phase 3')
          ? 'DHA Phase 3'
          : lower.includes('phase 2')
          ? 'DHA Phase 2'
          : null;
        const activeProfiles = (db.propertyFinancials || []).filter((pf) => {
          if (pf.model === 'Brokerage' || pf.isSold) return false;
          if (!phaseFilter) return true;
          const prop = db.properties.find((p) => p.id === pf.propertyId);
          return prop?.phase === phaseFilter;
        });
        const phaseTotal = activeProfiles.reduce(
          (s, pf) => s + computePropertyFinancialSummary(pf).totalInvestedCapital,
          0
        );
        result.summary = phaseFilter
          ? `${phaseFilter} mein active Company-Owned/Joint properties mein ${formatDisplayPKR(phaseTotal, true)} invested hai (Total across all phases: ${formatDisplayPKR(exec.investmentInProperties, true)}).`
          : `Active unsold properties mein total ${formatDisplayPKR(exec.investmentInProperties, true)} capital invested hai across ${(db.propertyFinancials || []).filter((p) => p.model !== 'Brokerage' && !p.isSold).length} properties.`;
        result.metrics = [
          { label: phaseFilter ? `${phaseFilter} Invested` : 'Active Property Capital', value: formatDisplayPKR(phaseFilter ? phaseTotal : exec.investmentInProperties, true) },
          { label: 'Total Property Portfolio Cost', value: formatDisplayPKR(exec.investmentInProperties, true) },
          { label: 'Investor Pool Capital', value: formatDisplayPKR(exec.investorPoolCapitalHeld, true) },
        ];
        result.actionLabel = 'Open Property Accounts';
        result.onAction = () => {
          setActiveNav('property-accounts');
          setIntelligenceOpen(false);
        };
      }
    }
    // 7. Pending Agent Commission ("Kis agent ki commission pending hai?")
    else if (lower.includes('commission') && (lower.includes('agent') || lower.includes('pending') || lower.includes('outstanding'))) {
      if (requireFinance()) {
        const unpaidAgents = db.commissions.filter((c) => c.agentPaidOut < c.agentCommission);
        const pendingClientComm = exec.commissionPending;
        result.summary = `${unpaidAgents.length} agent commission payout(s) pending hain, aur total uncollected agency commission ${formatDisplayPKR(pendingClientComm, true)} hai.`;
        result.metrics = unpaidAgents.slice(0, 4).map((c) => ({
          label: `${db.employees.find((e) => e.id === c.agentId)?.name || c.agentId} (${c.dealId})`,
          value: formatDisplayPKR(c.agentCommission - c.agentPaidOut, true),
        }));
        result.actionLabel = 'Open Commission Register';
        result.onAction = () => {
          setActiveNav('commission-register');
          setIntelligenceOpen(false);
        };
      }
    }
    // 8. Today's Office Expense ("Aaj office ka kitna kharcha hua?")
    else if (lower.includes('kharcha') || lower.includes('expense')) {
      if (requireFinance()) {
        const todayExp = (db.vouchers || [])
          .filter((v) => v.status !== 'Draft' && v.date === today && v.type === 'Kharcha')
          .reduce((s, v) => s + v.agencyExpenseDelta, 0);
        result.summary = `Aaj (${today}) office kharcha ${formatDisplayPKR(todayExp, true)} hua hai, aur is mahine ka total office kharcha ${formatDisplayPKR(exec.periodOfficeExpenses, true)} hai.`;
        result.metrics = [
          { label: "Aaj Ka Kharcha", value: formatDisplayPKR(todayExp, true) },
          { label: 'This Month Kharcha', value: formatDisplayPKR(exec.periodOfficeExpenses, true) },
          { label: 'All-Time Overheads', value: formatDisplayPKR(exec.totalOfficeExpensesAllTime, true) },
        ];
        result.actionLabel = 'Open Office Expenses';
        result.onAction = () => {
          setActiveNav('office-expenses');
          setIntelligenceOpen(false);
        };
      }
    }
    // Preserved v1 CRM queries
    else if (lower.includes('10 marla') && (lower.includes('1 crore') || lower.includes('under'))) {
      const matched = db.properties.filter(
        (p) => !p.archived && p.status === 'Available' && p.areaMarla === 10 && p.askingPrice <= 10_000_000
      );
      result.summary = `Found ${matched.length} available 10 Marla plots priced under PKR 1 Crore in live inventory.`;
      result.properties = matched.slice(0, 6);
    } else if (lower.includes('follow-up') || lower.includes('follow up')) {
      const dueTasks = db.tasks.filter((t) => t.status !== 'Completed' && t.dueDate <= today);
      const leadIds = new Set(dueTasks.map((t) => t.leadId));
      const leadsDue = db.leads.filter((l) => !l.archived && !l.doNotContact && (leadIds.has(l.id) || l.nextFollowUp === today));
      result.summary = `${leadsDue.length} active customers require follow-up or callback attention today (${today}).`;
      result.leads = leadsDue.slice(0, 6);
      result.actionLabel = 'Open Follow-ups Queue';
      result.onAction = () => {
        setActiveNav('follow-ups');
        setIntelligenceOpen(false);
      };
    } else if (lower.includes('highest-performing agent') || lower.includes('top agent') || lower.includes('best agent')) {
      const ranked = db.employees
        .filter((e) => e.role !== 'Managing Director')
        .map((emp) => {
          const closed = db.deals.filter((d) => d.agentId === emp.id && d.stage === 'Closed');
          const volume = closed.reduce((s, d) => s + d.finalAgreedPrice, 0);
          return { emp, count: closed.length, volume };
        })
        .sort((a, b) => b.volume - a.volume);
      const top = ranked[0];
      result.summary = top
        ? `${top.emp.name} (${top.emp.designation}) leads the team with ${top.count} closed deals totaling ${formatDisplayPKR(top.volume)}.`
        : 'No closed deals recorded yet.';
      result.metrics = ranked.slice(0, 3).map((r) => ({
        label: r.emp.name,
        value: `${r.count} deals · ${formatDisplayPKR(r.volume)}`,
      }));
      result.actionLabel = 'View Agent Leaderboard';
      result.onAction = () => {
        setActiveNav('agent-performance');
        setIntelligenceOpen(false);
      };
    } else if (lower.includes('dha phase 3') && lower.includes('buyer')) {
      const buyers = db.leads.filter(
        (l) => !l.archived && (l.category === 'Buyer' || l.category === 'Investor') && l.preferredPhase === 'DHA Phase 3'
      );
      result.summary = `${buyers.length} active buyers and investors are seeking plots in DHA Phase 3.`;
      result.leads = buyers.slice(0, 6);
    } else if (lower.includes('sara malik')) {
      const sara = db.leads.find((l) => l.id === 'LEAD-SARA' || l.fullName.toLowerCase().includes('sara malik'));
      if (sara) {
        const matches = matchPropertiesForLead(sara, db.properties, 4);
        result.summary = `Top Divine Match for Sara Malik (${formatDisplayPKR(sara.maxBudget)} · ${sara.requiredPlotSize} in ${sara.preferredPhase} Sector ${sara.preferredSector}): ${matches[0]?.property.title} at ${matches[0]?.score}% match.`;
        result.properties = matches.map((m) => m.property);
        result.leads = [sara];
      } else {
        result.summary = 'Sara Malik record not found.';
      }
    } else {
      const matchedProps = db.properties
        .filter(
          (p) =>
            !p.archived &&
            (p.title.toLowerCase().includes(lower) ||
              p.phase.toLowerCase().includes(lower) ||
              p.sector.toLowerCase().includes(lower))
        )
        .slice(0, 4);
      const matchedLeads = db.leads
        .filter((l) => !l.archived && l.fullName.toLowerCase().includes(lower))
        .slice(0, 4);
      result.summary =
        matchedProps.length || matchedLeads.length
          ? `Found ${matchedProps.length} matching properties and ${matchedLeads.length} matching customer records.`
          : 'Try asking in English or Roman Urdu: "Aaj kitna paisa receive hua?", "Is mahine ka actual profit kitna hai?", "Hamza se kitna lena hai?", or "Kaunsi installments overdue hain?".';
      result.properties = matchedProps;
      result.leads = matchedLeads;
    }

    setHistory((prev) => [result, ...prev]);
    setInput('');
  };

  return (
    <AnimatePresence>
      {intelligenceOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIntelligenceOpen(false)}
            className="fixed inset-0 bg-black/50"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-lg bg-white dark:bg-[#141416] border-l border-[#E8E4DA] dark:border-white/10 h-full flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="px-5 py-4 bg-[#111111] text-white border-b border-[#CAA733]/30 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#CAA733]/15 border border-[#CAA733]/40 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-[#CAA733]" />
                </div>
                <div>
                  <div className="text-xs font-bold tracking-[0.14em] text-[#F2E7C2]">DIVINE INTELLIGENCE</div>
                  <div className="text-[11px] text-[#787570]">Roman Urdu &amp; English Financial + CRM Assistant</div>
                </div>
              </div>
              <button
                onClick={() => setIntelligenceOpen(false)}
                className="p-2 rounded-xl text-[#787570] hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Proactive Financial Alert Strip */}
            {permissions.accessFinancialReports && (overdueInstallments.length > 0 || exec.clientFundsHeldAmanat > 0) && (
              <div className="px-4 py-2.5 bg-[#CAA733]/12 border-b border-[#CAA733]/30 flex items-center justify-between text-[11px]">
                <div className="flex items-center gap-2 text-[#A88624] dark:text-[#CAA733] font-semibold">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {overdueInstallments.length} overdue installment(s) · Client Amanat Held: {formatDisplayPKR(exec.clientFundsHeldAmanat)}
                  </span>
                </div>
                <button
                  onClick={() => runQuery('Kaunsi installments overdue hain?')}
                  className="underline font-bold cursor-pointer shrink-0"
                >
                  Inspect
                </button>
              </div>
            )}

            {/* Suggested Prompts */}
            <div className="p-4 border-b border-[#E8E4DA] dark:border-white/10 bg-[#F8F7F4] dark:bg-white/[0.02]">
              <div className="text-[11px] font-semibold text-[#787570] mb-2">Suggested Financial &amp; CRM Queries</div>
              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                {SUGGESTED_QUESTIONS.map((sq) => (
                  <button
                    key={sq}
                    onClick={() => runQuery(sq)}
                    className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 hover:border-[#CAA733] text-[11px] text-left transition-colors cursor-pointer"
                  >
                    {sq}
                  </button>
                ))}
              </div>
            </div>

            {/* Results Stream */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {history.length === 0 && (
                <div className="text-center py-8 px-4">
                  <Sparkles className="w-8 h-8 text-[#CAA733] mx-auto mb-3 opacity-80" />
                  <div className="text-sm font-semibold">Ask Divine Intelligence</div>
                  <p className="text-xs text-[#787570] mt-1">
                    Ask in English or Roman Urdu about daily cash collections, actual profit, party khatas, overdue installments, or property availability.
                  </p>
                </div>
              )}

              {history.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-[#E8E4DA] dark:border-white/10 bg-[#F8F7F4] dark:bg-white/[0.03] p-4 space-y-3"
                >
                  <div className="text-xs font-semibold text-[#A88624] dark:text-[#CAA733]">{item.question}</div>
                  <div className="text-xs leading-relaxed">{item.summary}</div>

                  {item.metrics && item.metrics.length > 0 && (
                    <div className="grid grid-cols-2 gap-2">
                      {item.metrics.map((m) => (
                        <div
                          key={m.label}
                          className="p-2.5 rounded-xl bg-white dark:bg-[#1A1A1D] border border-[#E8E4DA] dark:border-white/10"
                        >
                          <div className="text-[10px] text-[#787570]">{m.label}</div>
                          <div className="text-xs font-bold font-mono-num mt-0.5">{m.value}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  {item.properties && item.properties.length > 0 && (
                    <div className="space-y-1.5">
                      {item.properties.map((p) => (
                        <button
                          key={p.id}
                          onClick={() => {
                            setSelectedPropertyId(p.id);
                            setIntelligenceOpen(false);
                          }}
                          className="w-full flex items-center justify-between p-2.5 rounded-xl bg-white dark:bg-[#1A1A1D] border border-[#E8E4DA] dark:border-white/10 hover:border-[#CAA733] text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Building2 className="w-3.5 h-3.5 text-[#CAA733] shrink-0" />
                            <div className="truncate">
                              <div className="text-xs font-semibold truncate">{p.title}</div>
                              <div className="text-[10px] text-[#787570]">
                                {p.phase} · Sector {p.sector} · Plot #{p.plotNumber}
                              </div>
                            </div>
                          </div>
                          <span className="text-xs font-mono-num font-bold text-[#A88624] dark:text-[#CAA733] ml-2 shrink-0">
                            {formatDisplayPKR(p.askingPrice)}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {item.leads && item.leads.length > 0 && (
                    <div className="space-y-1.5">
                      {item.leads.map((l) => (
                        <button
                          key={l.id}
                          onClick={() => {
                            setSelectedLeadId(l.id);
                            setIntelligenceOpen(false);
                          }}
                          className="w-full flex items-center justify-between p-2.5 rounded-xl bg-white dark:bg-[#1A1A1D] border border-[#E8E4DA] dark:border-white/10 hover:border-[#CAA733] text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <User className="w-3.5 h-3.5 text-[#CAA733] shrink-0" />
                            <div className="truncate">
                              <div className="text-xs font-semibold truncate">{l.fullName}</div>
                              <div className="text-[10px] text-[#787570]">
                                {l.preferredPhase} · {l.requiredPlotSize} · {l.stage}
                              </div>
                            </div>
                          </div>
                          <span className="text-xs font-mono-num shrink-0 ml-2">{formatDisplayPKR(l.maxBudget)}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {item.actionLabel && item.onAction && (
                    <button
                      onClick={item.onAction}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A88624] dark:text-[#CAA733] hover:underline cursor-pointer"
                    >
                      {item.actionLabel} <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runQuery(input);
              }}
              className="p-4 border-t border-[#E8E4DA] dark:border-white/10 flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask in English or Roman Urdu..."
                className="flex-1 px-3.5 py-2.5 text-xs rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 focus:outline-none focus:border-[#CAA733]"
              />
              <button
                type="submit"
                className="p-2.5 rounded-xl bg-[#CAA733] hover:bg-[#b8962a] text-[#111111] cursor-pointer"
                aria-label="Send query"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
