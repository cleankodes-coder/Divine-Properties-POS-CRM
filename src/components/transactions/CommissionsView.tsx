import React, { useMemo, useState } from 'react';
import { Calculator, Lock, Receipt } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { formatExactPKR, formatPKR } from '../../utils/currency';
import { calculateCommissionBreakdown } from '../../utils/financials';

export function CommissionsView() {
  const { db, permissions, selectedDealId, updateDealCommission, markCommissionPaidOut } = useCRM();

  const targetDeal = useMemo(
    () => db.deals.find((d) => d.id === selectedDealId) || db.deals.find((d) => d.leadId === 'LEAD-SARA') || db.deals[0],
    [db.deals, selectedDealId]
  );

  const [calcPrice, setCalcPrice] = useState<number>(targetDeal?.finalAgreedPrice || 9_000_000);
  const [calcType, setCalcType] = useState<'Percentage' | 'Fixed'>('Percentage');
  const [calcRate, setCalcRate] = useState<number>(db.settings.defaultCommissionRatePercent);
  const [calcFixed, setCalcFixed] = useState<number>(90_000);
  const [agentSplit, setAgentSplit] = useState<number>(db.settings.defaultAgentSplitPercent);

  if (!permissions.accessFinancialReports) {
    return (
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-10 text-center max-w-lg mx-auto my-12">
        <Lock className="w-8 h-8 text-[#CAA733] mx-auto mb-3" />
        <h2 className="text-base font-semibold">Commission Reports Restricted</h2>
        <p className="text-xs text-[#787570] mt-2">
          Your active simulated role cannot view agency commission ledgers. Switch to Managing Director or Sales Manager to review financial splits.
        </p>
      </div>
    );
  }

  const breakdown = calculateCommissionBreakdown({
    finalPrice: calcPrice,
    commissionType: calcType,
    commissionRatePercent: calcRate,
    fixedCommissionAmount: calcFixed,
    agentSplitPercent: agentSplit,
  });

  const totals = useMemo(() => {
    const gross = db.commissions.reduce((s, c) => s + c.grossCommission, 0);
    const collected = db.commissions.reduce((s, c) => s + c.collectedAmount, 0);
    const netAgency = db.commissions.reduce((s, c) => s + c.agencyNetShare, 0);
    const agentTotal = db.commissions.reduce((s, c) => s + c.agentCommission, 0);
    return { gross, collected, netAgency, agentTotal };
  }, [db.commissions]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold flex items-center gap-2">
          <Receipt className="w-5 h-5 text-[#CAA733]" /> Commission Calculator &amp; Financial Ledger
        </h1>
        <p className="text-xs text-[#787570] mt-0.5">
          Editable demonstration commission models — historical deal agreements are preserved independently of global defaults
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[#111111] text-white border border-[#CAA733]/40">
          <div className="text-xs text-[#CAA733]">Total Gross Commission</div>
          <div className="text-xl font-bold font-mono-num mt-1">{formatExactPKR(totals.gross)}</div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10">
          <div className="text-xs text-[#787570]">Collected Income</div>
          <div className="text-xl font-bold font-mono-num mt-1 text-emerald-700 dark:text-emerald-400">
            {formatExactPKR(totals.collected)}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10">
          <div className="text-xs text-[#787570]">Net Agency Retained Share</div>
          <div className="text-xl font-bold font-mono-num mt-1">{formatExactPKR(totals.netAgency)}</div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10">
          <div className="text-xs text-[#787570]">Total Agent Commission Pool</div>
          <div className="text-xl font-bold font-mono-num mt-1">{formatExactPKR(totals.agentTotal)}</div>
        </div>
      </div>

      {/* Interactive Calculator */}
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Calculator className="w-4 h-4 text-[#CAA733]" /> Interactive Commission &amp; Split Simulator
          </div>
          {targetDeal && (
            <button
              onClick={() =>
                updateDealCommission(targetDeal.id, {
                  commissionType: calcType,
                  commissionRatePercent: calcRate,
                  fixedCommissionAmount: calcFixed,
                  agentSplitPercent: agentSplit,
                  approve: true,
                })
              }
              className="px-3.5 py-1.5 rounded-xl bg-[#CAA733] text-[#111111] text-xs font-semibold cursor-pointer"
            >
              Apply &amp; Save to {targetDeal.id}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="block text-[#787570] mb-1">Final Property Price (PKR)</label>
            <input
              type="number"
              value={calcPrice}
              onChange={(e) => setCalcPrice(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 font-mono-num font-semibold"
            />
          </div>
          <div>
            <label className="block text-[#787570] mb-1">Commission Mode</label>
            <select
              value={calcType}
              onChange={(e) => setCalcType(e.target.value as 'Percentage' | 'Fixed')}
              className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
            >
              <option value="Percentage">Percentage (%)</option>
              <option value="Fixed">Fixed Fee (PKR)</option>
            </select>
          </div>
          {calcType === 'Percentage' ? (
            <div>
              <label className="block text-[#787570] mb-1">Total Commission Rate (%)</label>
              <input
                type="number"
                step="0.1"
                value={calcRate}
                onChange={(e) => setCalcRate(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 font-mono-num font-semibold"
              />
            </div>
          ) : (
            <div>
              <label className="block text-[#787570] mb-1">Fixed Commission (PKR)</label>
              <input
                type="number"
                value={calcFixed}
                onChange={(e) => setCalcFixed(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 font-mono-num font-semibold"
              />
            </div>
          )}
          <div>
            <label className="block text-[#787570] mb-1">Agent Share (%) · Agency gets {100 - agentSplit}%</label>
            <input
              type="number"
              min={0}
              max={100}
              value={agentSplit}
              onChange={(e) => setAgentSplit(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 font-mono-num font-semibold"
            />
          </div>
        </div>

        {/* Live Reconciled Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-[#E8E4DA] dark:border-white/10">
          <div className="p-4 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10">
            <div className="text-xs text-[#787570]">Gross Agency Commission</div>
            <div className="text-2xl font-extrabold font-mono-num mt-1">{formatExactPKR(breakdown.grossCommission)}</div>
          </div>
          <div className="p-4 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10">
            <div className="text-xs text-[#787570]">Agent Commission ({agentSplit}%)</div>
            <div className="text-2xl font-extrabold font-mono-num mt-1 text-[#A88624] dark:text-[#CAA733]">
              {formatExactPKR(breakdown.agentCommission)}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-[#111111] text-white border border-[#CAA733]/40">
            <div className="text-xs text-[#CAA733]">Net Agency Retained ({100 - agentSplit}%)</div>
            <div className="text-2xl font-extrabold font-mono-num mt-1">
              {formatExactPKR(breakdown.agencyNetShare)}
            </div>
            <div className="text-[10px] text-emerald-400 mt-0.5">
              {breakdown.reconciled ? 'Reconciled (100%)' : 'Check Split'}
            </div>
          </div>
        </div>
      </div>

      {/* Commission Ledger Table */}
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E8E4DA] dark:border-white/10 text-[11px] text-[#787570] uppercase bg-[#F8F7F4]/60 dark:bg-white/[0.02]">
                <th className="py-3 px-4">Deal &amp; Customer</th>
                <th className="py-3 px-4">Advisor</th>
                <th className="py-3 px-4 text-right">Deal Price</th>
                <th className="py-3 px-4 text-right">Gross Comm</th>
                <th className="py-3 px-4 text-right">Agent Share</th>
                <th className="py-3 px-4 text-right">Agency Net</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Payout</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E4DA] dark:divide-white/5">
              {db.commissions.map((c) => {
                const lead = db.leads.find((l) => l.id === c.leadId);
                const emp = db.employees.find((e) => e.id === c.agentId);
                return (
                  <tr key={c.id} className="hover:bg-[#F8F7F4] dark:hover:bg-white/[0.02]">
                    <td className="py-3 px-4">
                      <div className="font-semibold">{lead?.fullName || c.leadId}</div>
                      <div className="text-[11px] text-[#787570]">{c.dealId} · {c.ratePercent}%</div>
                    </td>
                    <td className="py-3 px-4">{emp?.name}</td>
                    <td className="py-3 px-4 text-right font-mono-num">{formatPKR(c.dealValue)}</td>
                    <td className="py-3 px-4 text-right font-mono-num font-bold">{formatExactPKR(c.grossCommission)}</td>
                    <td className="py-3 px-4 text-right font-mono-num">{formatExactPKR(c.agentCommission)}</td>
                    <td className="py-3 px-4 text-right font-mono-num text-[#A88624] dark:text-[#CAA733] font-semibold">
                      {formatExactPKR(c.agencyNetShare)}
                    </td>
                    <td className="py-3 px-4">{c.status}</td>
                    <td className="py-3 px-4 text-right">
                      {c.status !== 'Paid Out' && permissions.approveCommissions ? (
                        <button
                          onClick={() => markCommissionPaidOut(c.id)}
                          className="px-2.5 py-1 rounded-lg bg-[#111111] text-[#CAA733] text-[11px] font-semibold cursor-pointer"
                        >
                          Pay Agent
                        </button>
                      ) : (
                        <span className="text-[11px] text-[#787570]">{c.status === 'Paid Out' ? 'Settled' : '—'}</span>
                      )}
                    </td>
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
