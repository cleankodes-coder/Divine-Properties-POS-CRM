import React, { useMemo, useRef, useState } from 'react';
import { BarChart3, Download, Lock, Printer, Upload } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import {
  computeExecutiveFinancials,
  computePropertyFinancialSummary,
  computeRoznamchaRows,
} from '../../utils/accountingEngine';
import { exportToCSV, getISODateOffset } from '../../utils/currency';
import { BrandLogo } from '../brand/BrandLogo';

type ReportTypeId =
  | 'daily-cash'
  | 'monthly-summary'
  | 'profit-loss'
  | 'receivables'
  | 'payables'
  | 'party-statements'
  | 'property-profitability'
  | 'investor-statements'
  | 'commission-statements'
  | 'expense-reports'
  | 'installment-reports'
  | 'bank-cash-book'
  | 'amanat';

const REPORT_TYPES: { id: ReportTypeId; label: string }[] = [
  { id: 'daily-cash', label: '1. Daily Cash Report' },
  { id: 'monthly-summary', label: '2. Monthly Financial Summary' },
  { id: 'profit-loss', label: '3. Profit & Loss Statement' },
  { id: 'receivables', label: '4. Receivables (Lena Hai)' },
  { id: 'payables', label: '5. Payables (Dena Hai)' },
  { id: 'party-statements', label: '6. Party Statements' },
  { id: 'property-profitability', label: '7. Property Profitability' },
  { id: 'investor-statements', label: '8. Investor Statements' },
  { id: 'commission-statements', label: '9. Commission Statements' },
  { id: 'expense-reports', label: '10. Expense Reports' },
  { id: 'installment-reports', label: '11. Installment Reports' },
  { id: 'bank-cash-book', label: '12. Bank & Cash Book' },
  { id: 'amanat', label: '13. Client Funds Held (Amanat)' },
];

export function FinancialReportsView() {
  const { db, permissions, restoreDatabaseBackup, formatDisplayPKR, pushToast } = useCRM();
  const [reportType, setReportType] = useState<ReportTypeId>('profit-loss');
  const [startDate, setStartDate] = useState(getISODateOffset(-30));
  const [endDate, setEndDate] = useState(getISODateOffset(0));
  const fileRef = useRef<HTMLInputElement>(null);

  const today = getISODateOffset(0);

  const exec = useMemo(
    () => computeExecutiveFinancials(db, startDate, endDate, today),
    [db, startDate, endDate, today]
  );

  const periodVouchers = useMemo(
    () =>
      (db.vouchers || []).filter(
        (v) => v.status !== 'Draft' && v.date >= startDate && v.date <= endDate
      ),
    [db.vouchers, startDate, endDate]
  );

  const roznamcha = useMemo(
    () =>
      computeRoznamchaRows(db.ledgerAccounts || [], db.vouchers || [], {
        dateStart: startDate,
        dateEnd: endDate,
        includeNonCash: false,
      }),
    [db.ledgerAccounts, db.vouchers, startDate, endDate]
  );

  const plData = useMemo(() => {
    let commissionIncome = 0;
    let propertySaleProfit = 0;
    let otherAgencyIncome = 0;
    const expenseByCat = new Map<string, number>();
    let totalExpenses = 0;

    for (const v of periodVouchers) {
      if (v.agencyRevenueDelta !== 0) {
        if (v.type === 'Commission' || v.isCommissionReceipt) commissionIncome += v.agencyRevenueDelta;
        else if (v.type === 'Owned Property Sale') propertySaleProfit += v.agencyRevenueDelta;
        else otherAgencyIncome += v.agencyRevenueDelta;
      }
      if (v.agencyExpenseDelta !== 0) {
        totalExpenses += v.agencyExpenseDelta;
        const cat = v.expenseCategory || 'Miscellaneous';
        expenseByCat.set(cat, (expenseByCat.get(cat) || 0) + v.agencyExpenseDelta);
      }
    }

    const totalRevenue = commissionIncome + propertySaleProfit + otherAgencyIncome;
    return {
      commissionIncome,
      propertySaleProfit,
      otherAgencyIncome,
      totalRevenue,
      expenseRows: Array.from(expenseByCat.entries()).sort((a, b) => b[1] - a[1]),
      totalExpenses,
      netProfit: totalRevenue - totalExpenses,
    };
  }, [periodVouchers]);

  if (!permissions.accessFinancialReports) {
    return (
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-10 text-center max-w-lg mx-auto my-12">
        <Lock className="w-8 h-8 text-[#CAA733] mx-auto mb-3" />
        <h2 className="text-base font-semibold">Financial Reports Restricted</h2>
        <p className="text-xs text-[#787570] mt-2">
          Switch to Managing Director or Sales Manager to view P&amp;L statements, tax summaries, and backups.
        </p>
      </div>
    );
  }

  const handleExportJSONBackup = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `divine-properties-bahi-backup-${today}.json`;
    link.click();
    URL.revokeObjectURL(url);
    pushToast({ type: 'success', title: 'Full JSON Backup Downloaded' });
  };

  const handleImportJSONBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || !Array.isArray(parsed.leads) || !Array.isArray(parsed.properties)) {
          pushToast({ type: 'error', title: 'Invalid Divine Properties backup JSON' });
          return;
        }
        restoreDatabaseBackup(parsed);
      } catch {
        pushToast({ type: 'error', title: 'Could not parse JSON backup file' });
      }
    };
    reader.readAsText(file);
  };

  const handleExportCurrentCSV = () => {
    exportToCSV(
      `divine-report-${reportType}-${endDate}.csv`,
      ['Report', 'Start Date', 'End Date', 'Metric / Item', 'Value'],
      [
        ['Cash Available', startDate, endDate, 'Physical Cash', exec.totalCashAvailable],
        ['Bank Balance', startDate, endDate, 'All Bank Accounts', exec.totalBankBalance],
        ['Client Amanat', startDate, endDate, 'Held on behalf of clients', exec.clientFundsHeldAmanat],
        ['Receivables', startDate, endDate, 'Lena Hai', exec.totalReceivablesLenaHai],
        ['Payables', startDate, endDate, 'Dena Hai', exec.totalPayablesDenaHai],
        ['Period Revenue', startDate, endDate, 'Realized Agency Revenue', plData.totalRevenue],
        ['Period Expenses', startDate, endDate, 'Office Expenses', plData.totalExpenses],
        ['Period Net Profit', startDate, endDate, 'Net Business Profit', plData.netProfit],
      ]
    );
    pushToast({ type: 'success', title: 'Report CSV downloaded' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#CAA733]" /> Financial Reports &amp; Statements
          </h1>
          <p className="text-xs text-[#787570] mt-0.5">
            13 ready-to-print Bahi Khata &amp; Executive statements with CSV export and encrypted-ready JSON backup
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <button
            onClick={handleExportJSONBackup}
            className="px-3 py-2 rounded-xl border border-[#E8E4DA] dark:border-white/10 bg-white dark:bg-[#161618] font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Backup JSON
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            className="px-3 py-2 rounded-xl border border-[#E8E4DA] dark:border-white/10 bg-white dark:bg-[#161618] font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" /> Restore JSON
          </button>
          <input ref={fileRef} type="file" accept="application/json" onChange={handleImportJSONBackup} className="hidden" />
          <button
            onClick={handleExportCurrentCSV}
            className="px-3 py-2 rounded-xl border border-[#E8E4DA] dark:border-white/10 bg-white dark:bg-[#161618] font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl bg-[#CAA733] text-[#111111] font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Print Report
          </button>
        </div>
      </div>

      {/* Report Selector & Date Range */}
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-4 space-y-3 no-print">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div>
            <label className="text-[#787570] mr-2">From:</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
            />
          </div>
          <div>
            <label className="text-[#787570] mr-2">To:</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {REPORT_TYPES.map((rt) => (
            <button
              key={rt.id}
              onClick={() => setReportType(rt.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                reportType === rt.id
                  ? 'bg-[#CAA733] text-[#111111]'
                  : 'bg-[#F8F7F4] dark:bg-white/5 text-[#787570]'
              }`}
            >
              {rt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Printable Report Sheet */}
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8E4DA] dark:border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <div>
              <div className="font-display font-bold text-base">DIVINE PROPERTIES</div>
              <div className="text-[11px] text-[#787570]">{db.settings.officeAddress} · {db.settings.contactPhone}</div>
            </div>
          </div>
          <div className="text-right text-xs">
            <div className="font-bold text-[#A88624] dark:text-[#CAA733]">
              {REPORT_TYPES.find((r) => r.id === reportType)?.label}
            </div>
            <div className="text-[#787570] font-mono-num">
              Period: {startDate} → {endDate}
            </div>
          </div>
        </div>

        {(reportType === 'profit-loss' || reportType === 'monthly-summary') && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04]">
                <div className="text-[#787570]">Realized Agency Revenue</div>
                <div className="text-xl font-bold font-mono-num text-emerald-700 dark:text-emerald-400 mt-1">
                  {formatDisplayPKR(plData.totalRevenue, true)}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04]">
                <div className="text-[#787570]">Office Operating Expenses</div>
                <div className="text-xl font-bold font-mono-num text-rose-600 mt-1">
                  {formatDisplayPKR(plData.totalExpenses, true)}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#111111] text-white border border-[#CAA733]/40">
                <div className="text-[#CAA733]">Net Business Profit</div>
                <div className="text-xl font-bold font-mono-num mt-1">
                  {formatDisplayPKR(plData.netProfit, true)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <div className="font-bold text-sm border-b border-[#E8E4DA] dark:border-white/10 pb-2">Revenue Breakdown</div>
                <div className="flex justify-between py-1"><span>Net Agency Commission Share</span><span className="font-mono-num font-semibold">{formatDisplayPKR(plData.commissionIncome, true)}</span></div>
                <div className="flex justify-between py-1"><span>Realized Company-Owned Property Profit</span><span className="font-mono-num font-semibold">{formatDisplayPKR(plData.propertySaleProfit, true)}</span></div>
                <div className="flex justify-between py-1"><span>Advisory / Other Revenue</span><span className="font-mono-num font-semibold">{formatDisplayPKR(plData.otherAgencyIncome, true)}</span></div>
              </div>
              <div className="space-y-2">
                <div className="font-bold text-sm border-b border-[#E8E4DA] dark:border-white/10 pb-2">Operating Expenses Breakdown</div>
                {plData.expenseRows.map(([cat, amt]) => (
                  <div key={cat} className="flex justify-between py-1">
                    <span>{cat}</span>
                    <span className="font-mono-num font-semibold">{formatDisplayPKR(amt, true)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {(reportType === 'daily-cash' || reportType === 'bank-cash-book') && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {exec.accountBalances.map((a) => (
                <div key={a.account.id} className="p-3 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04]">
                  <div className="text-[11px] text-[#787570]">{a.account.type}</div>
                  <div className="font-bold">{a.account.name}</div>
                  <div className="text-base font-bold font-mono-num mt-1">{formatDisplayPKR(a.closingBalance, true)}</div>
                </div>
              ))}
            </div>
            <div className="text-[#787570] font-mono-num">
              Period Opening: {formatDisplayPKR(roznamcha.openingBalance, true)} · In: {formatDisplayPKR(roznamcha.totalIn, true)} · Out: {formatDisplayPKR(roznamcha.totalOut, true)} · Closing: <strong>{formatDisplayPKR(roznamcha.closingBalance, true)}</strong>
            </div>
          </div>
        )}

        {(reportType === 'receivables' || reportType === 'payables' || reportType === 'party-statements') && (
          <div className="overflow-x-auto text-xs">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8E4DA] dark:border-white/10 text-[11px] text-[#787570] uppercase">
                  <th className="py-2">Party</th>
                  <th className="py-2">Category</th>
                  <th className="py-2 text-right">Lena Hai (Receivable)</th>
                  <th className="py-2 text-right">Dena Hai (Payable)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E4DA] dark:divide-white/5">
                {exec.partyLedgers
                  .filter((p) =>
                    reportType === 'receivables'
                      ? p.currentReceivable > 0
                      : reportType === 'payables'
                      ? p.currentPayable > 0
                      : p.currentReceivable > 0 || p.currentPayable > 0
                  )
                  .map((p) => (
                    <tr key={p.party.id}>
                      <td className="py-2 font-semibold">{p.party.name}</td>
                      <td className="py-2">{p.party.partyType}</td>
                      <td className="py-2 text-right font-mono-num text-emerald-700 dark:text-emerald-400">
                        {formatDisplayPKR(p.currentReceivable, true)}
                      </td>
                      <td className="py-2 text-right font-mono-num text-rose-600">
                        {formatDisplayPKR(p.currentPayable, true)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}

        {reportType === 'property-profitability' && (
          <div className="overflow-x-auto text-xs">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8E4DA] dark:border-white/10 text-[11px] text-[#787570] uppercase">
                  <th className="py-2">Property</th>
                  <th className="py-2">Model</th>
                  <th className="py-2 text-right">Invested Capital</th>
                  <th className="py-2 text-right">Sale / Target</th>
                  <th className="py-2 text-right">Profit / ROI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E4DA] dark:divide-white/5">
                {(db.propertyFinancials || []).map((pf) => {
                  const s = computePropertyFinancialSummary(pf);
                  const prop = db.properties.find((p) => p.id === pf.propertyId);
                  return (
                    <tr key={pf.propertyId}>
                      <td className="py-2 font-semibold">{prop?.title || pf.propertyId}</td>
                      <td className="py-2">{pf.model}</td>
                      <td className="py-2 text-right font-mono-num">{formatDisplayPKR(s.totalInvestedCapital, true)}</td>
                      <td className="py-2 text-right font-mono-num">{formatDisplayPKR(s.grossSaleValue, true)}</td>
                      <td className="py-2 text-right font-mono-num font-bold text-emerald-600">
                        {pf.model === 'Brokerage' ? 'Brokerage Fee' : `${formatDisplayPKR(pf.isSold ? s.realizedProfit : s.projectedProfit, true)} (${s.roiPercent.toFixed(1)}%)`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {reportType === 'investor-statements' && (
          <div className="space-y-2 text-xs">
            {(db.propertyFinancials || [])
              .flatMap((pf) => pf.investors.map((inv) => ({ pf, inv })))
              .map(({ pf, inv }) => (
                <div key={inv.id} className="flex justify-between p-3 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04]">
                  <div>
                    <div className="font-bold">{inv.investorName}</div>
                    <div className="text-[#787570]">{pf.propertyId} · Ownership {inv.ownershipPercent}% · Profit Share {inv.profitSharePercent}%</div>
                  </div>
                  <div className="text-right font-mono-num">
                    <div className="font-bold">{formatDisplayPKR(inv.investedCapital, true)}</div>
                    <div className="text-emerald-600">Distributed: {formatDisplayPKR(inv.distributedProfit, true)}</div>
                  </div>
                </div>
              ))}
          </div>
        )}

        {reportType === 'commission-statements' && (
          <div className="overflow-x-auto text-xs">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8E4DA] dark:border-white/10 text-[11px] text-[#787570] uppercase">
                  <th className="py-2">Deal</th>
                  <th className="py-2">Agent</th>
                  <th className="py-2 text-right">Gross</th>
                  <th className="py-2 text-right">Agent Share</th>
                  <th className="py-2 text-right">Agency Net</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E4DA] dark:divide-white/5">
                {db.commissions.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2 font-mono-num">{c.dealId}</td>
                    <td className="py-2">{db.employees.find((e) => e.id === c.agentId)?.name}</td>
                    <td className="py-2 text-right font-mono-num">{formatDisplayPKR(c.grossCommission, true)}</td>
                    <td className="py-2 text-right font-mono-num">{formatDisplayPKR(c.agentCommission, true)}</td>
                    <td className="py-2 text-right font-mono-num font-bold">{formatDisplayPKR(c.agencyNetShare, true)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {reportType === 'expense-reports' && (
          <div className="space-y-2 text-xs">
            {plData.expenseRows.map(([cat, amt]) => (
              <div key={cat} className="flex justify-between p-2.5 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04]">
                <span className="font-semibold">{cat}</span>
                <span className="font-mono-num font-bold text-rose-600">{formatDisplayPKR(amt, true)}</span>
              </div>
            ))}
          </div>
        )}

        {reportType === 'installment-reports' && (
          <div className="space-y-2 text-xs">
            {(db.installmentSchedules || []).map((inst) => (
              <div key={inst.id} className="flex justify-between p-3 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04]">
                <div>
                  <div className="font-bold">{inst.title}</div>
                  <div className="text-[#787570]">Due: {inst.dueDate} · Status: {inst.status}</div>
                </div>
                <div className="text-right font-mono-num">
                  <div className="font-bold">{formatDisplayPKR(inst.amountDue - inst.amountPaid, true)} remaining</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {reportType === 'amanat' && (
          <div className="space-y-3 text-xs">
            <div className="p-4 rounded-xl bg-[#111111] text-white border border-[#CAA733]/40 flex justify-between items-center">
              <span className="text-[#CAA733]">Total Client Funds Held (Amanat)</span>
              <span className="text-xl font-bold font-mono-num">{formatDisplayPKR(exec.clientFundsHeldAmanat, true)}</span>
            </div>
            {(db.vouchers || [])
              .filter((v) => v.status !== 'Draft' && v.amanatDelta !== 0)
              .map((v) => (
                <div key={v.id} className="flex justify-between p-3 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04]">
                  <div>
                    <div className="font-semibold">{v.voucherNo} · {v.type}</div>
                    <div className="text-[#787570]">{v.date} · {v.description}</div>
                  </div>
                  <div className={`font-mono-num font-bold ${v.amanatDelta > 0 ? 'text-[#A88624]' : 'text-rose-600'}`}>
                    {v.amanatDelta > 0 ? '+' : ''}{formatDisplayPKR(v.amanatDelta, true)}
                  </div>
                </div>
              ))}
          </div>
        )}

        <div className="text-[10px] text-[#787570] border-t border-[#E8E4DA] dark:border-white/10 pt-3">
          DIVINE PROPERTIES Digital Bahi Khata · Demonstration Sample Records · Generated via Verified Accounting Engine
        </div>
      </div>
    </div>
  );
}
