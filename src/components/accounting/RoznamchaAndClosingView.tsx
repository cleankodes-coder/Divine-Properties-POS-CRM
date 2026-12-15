import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Lock,
  PlusCircle,
  Printer,
  RotateCcw,
} from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { computeAccountBalances, computeRoznamchaRows } from '../../utils/accountingEngine';
import { exportToCSV, getISODateOffset } from '../../utils/currency';

export function RoznamchaView({ initialTitle = 'Roznamcha — Daily Business Register' }: { initialTitle?: string } = {}) {
  const {
    db,
    permissions,
    openNayiEntry,
    reverseVoucher,
    postDraftVoucher,
    discardDraftVoucher,
    recentVoucherId,
    formatDisplayPKR,
    pushToast,
  } = useCRM();

  const [dateMode, setDateMode] = useState<'all' | 'day'>('all');
  const [selectedDate, setSelectedDate] = useState(getISODateOffset(0));
  const [accountFilter, setAccountFilter] = useState<'All' | 'Cash' | 'Bank'>('All');
  const [search, setSearch] = useState('');
  const [reverseTargetId, setReverseTargetId] = useState<string | null>(null);
  const [reverseReason, setReverseReason] = useState('');

  const draftVouchers = useMemo(() => (db.vouchers || []).filter((v) => v.status === 'Draft'), [db.vouchers]);

  const register = useMemo(
    () =>
      computeRoznamchaRows(db.ledgerAccounts || [], db.vouchers || [], {
        dateStart: dateMode === 'day' ? selectedDate : undefined,
        dateEnd: dateMode === 'day' ? selectedDate : undefined,
        accountTypeFilter: accountFilter,
        includeNonCash: true,
      }),
    [db.ledgerAccounts, db.vouchers, dateMode, selectedDate, accountFilter]
  );

  const visibleRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = [...register.rows].reverse();
    if (!q) return list;
    return list.filter((r) => {
      const partyName = db.parties.find((p) => p.id === r.voucher.partyId)?.name || '';
      return (
        r.voucher.voucherNo.toLowerCase().includes(q) ||
        r.voucher.description.toLowerCase().includes(q) ||
        r.voucher.type.toLowerCase().includes(q) ||
        partyName.toLowerCase().includes(q) ||
        (r.voucher.notebookPageRef || '').toLowerCase().includes(q)
      );
    });
  }, [register.rows, search, db.parties]);

  if (!permissions.accessFinancialReports) {
    return (
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-10 text-center max-w-lg mx-auto my-12">
        <Lock className="w-8 h-8 text-[#CAA733] mx-auto mb-3" />
        <h2 className="text-base font-semibold">Roznamcha Restricted</h2>
        <p className="text-xs text-[#787570] mt-2">Switch to Managing Director or Sales Manager to view daily register entries.</p>
      </div>
    );
  }

  const shiftDay = (delta: number) => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + delta);
    setSelectedDate(d.toISOString().slice(0, 10));
    setDateMode('day');
  };

  const handleConfirmReverse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reverseTargetId || !reverseReason.trim()) {
      pushToast({ type: 'error', title: 'Audit reversal reason is required' });
      return;
    }
    const res = reverseVoucher(reverseTargetId, reverseReason.trim());
    if (!res.ok && res.error) {
      pushToast({ type: 'error', title: res.error });
    }
    setReverseTargetId(null);
    setReverseReason('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-[#CAA733]" /> {initialTitle}
          </h1>
          <p className="text-xs text-[#787570] mt-0.5">
            Chronological Bahi Khata ledger replacing physical notebooks with automatic running balance &amp; audit reversals
          </p>
        </div>

        <div className="flex flex-wrap gap-2 no-print">
          <button
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-xl border border-[#E8E4DA] dark:border-white/10 bg-white dark:bg-[#161618] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Print Register
          </button>
          <button
            onClick={() => {
              exportToCSV(
                `roznamcha-${dateMode === 'day' ? selectedDate : 'full'}.csv`,
                ['Date', 'Voucher No.', 'Type', 'Party', 'Description', 'Money In', 'Money Out', 'Running Balance', 'Method', 'Notebook Ref'],
                visibleRows.map((r) => [
                  r.voucher.date,
                  r.voucher.voucherNo,
                  r.voucher.type,
                  db.parties.find((p) => p.id === r.voucher.partyId)?.name || 'Office',
                  r.voucher.description,
                  r.moneyIn,
                  r.moneyOut,
                  r.runningBalance,
                  r.voucher.paymentMethod,
                  r.voucher.notebookPageRef || '',
                ])
              );
              pushToast({ type: 'success', title: 'Roznamcha exported to CSV' });
            }}
            className="px-3.5 py-2 rounded-xl border border-[#E8E4DA] dark:border-white/10 bg-white dark:bg-[#161618] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button
            onClick={() => openNayiEntry()}
            className="px-4 py-2 rounded-xl bg-[#CAA733] text-[#111111] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5" /> + Nayi Entry
          </button>
        </div>
      </div>

      {/* Filters & Opening/Closing Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            onClick={() => setDateMode('all')}
            className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer ${
              dateMode === 'all' ? 'bg-[#111111] text-[#CAA733]' : 'bg-[#F8F7F4] dark:bg-white/5 text-[#787570]'
            }`}
          >
            Full Register
          </button>
          <div className="flex items-center gap-1">
            <button onClick={() => shiftDay(-1)} className="p-1.5 rounded-lg border border-[#E8E4DA] dark:border-white/10 cursor-pointer" title="Previous Day">
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                setDateMode('day');
              }}
              className="px-2.5 py-1.5 rounded-lg bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
            />
            <button onClick={() => shiftDay(1)} className="p-1.5 rounded-lg border border-[#E8E4DA] dark:border-white/10 cursor-pointer" title="Next Day">
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1 pl-2">
            {(['All', 'Cash', 'Bank'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setAccountFilter(t)}
                className={`px-2.5 py-1.5 rounded-lg font-medium cursor-pointer ${
                  accountFilter === t ? 'bg-[#CAA733] text-[#111111] font-bold' : 'bg-[#F8F7F4] dark:bg-white/5 text-[#787570]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search voucher, party, narration, notebook page..."
          className="px-3 py-1.5 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 text-xs w-full sm:w-64"
        />
      </div>

      {/* Opening / Money In / Money Out / Closing Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="p-4 rounded-2xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10">
          <div className="text-[#787570]">Opening Balance</div>
          <div className="text-lg font-bold font-mono-num mt-1">{formatDisplayPKR(register.openingBalance, true)}</div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10">
          <div className="text-[#787570]">Total Money In</div>
          <div className="text-lg font-bold font-mono-num text-emerald-700 dark:text-emerald-400 mt-1">
            {formatDisplayPKR(register.totalIn, true)}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10">
          <div className="text-[#787570]">Total Money Out</div>
          <div className="text-lg font-bold font-mono-num text-rose-600 mt-1">
            {formatDisplayPKR(register.totalOut, true)}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[#111111] text-white border border-[#CAA733]/40">
          <div className="text-[#CAA733]">Closing Balance</div>
          <div className="text-lg font-bold font-mono-num mt-1">{formatDisplayPKR(register.closingBalance, true)}</div>
        </div>
      </div>

      {/* Pending Drafts Section */}
      {draftVouchers.length > 0 && (
        <div className="rounded-2xl bg-[#F2E7C2]/25 dark:bg-[#CAA733]/10 border border-[#CAA733]/40 p-4 space-y-2 text-xs">
          <div className="font-bold text-[#A88624] dark:text-[#CAA733]">
            Pending Draft Entries ({draftVouchers.length}) — Not Included in Balances Until Posted
          </div>
          {draftVouchers.map((d) => (
            <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10">
              <div>
                <span className="font-mono-num font-bold mr-2">{d.voucherNo}</span>
                <span className="font-semibold">{d.type}</span> · {d.description}
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono-num font-bold">{formatDisplayPKR(d.amount, true)}</span>
                <button
                  onClick={() => postDraftVoucher(d.id)}
                  className="px-2.5 py-1 rounded-lg bg-[#CAA733] text-[#111111] font-bold cursor-pointer"
                >
                  Post Entry
                </button>
                <button
                  onClick={() => discardDraftVoucher(d.id)}
                  className="px-2.5 py-1 rounded-lg border border-rose-300 text-rose-600 cursor-pointer"
                >
                  Discard
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Main Roznamcha Table */}
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E8E4DA] dark:border-white/10 text-[11px] text-[#787570] uppercase bg-[#F8F7F4]/60 dark:bg-white/[0.02]">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Voucher No.</th>
                <th className="py-3 px-4">Party</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4 text-right">Money In</th>
                <th className="py-3 px-4 text-right">Money Out</th>
                <th className="py-3 px-4 text-right">Running Balance</th>
                <th className="py-3 px-4">Method</th>
                <th className="py-3 px-4 text-right no-print">Audit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E4DA] dark:divide-white/5">
              {visibleRows.map((row) => {
                const v = row.voucher;
                const partyName = db.parties.find((p) => p.id === v.partyId)?.name || 'Office / General';
                const isRecent = recentVoucherId === v.id;
                return (
                  <tr
                    key={v.id}
                    className={`transition-colors duration-500 ${
                      isRecent
                        ? 'bg-[#CAA733]/15 dark:bg-[#CAA733]/20 ring-1 ring-inset ring-[#CAA733]/50'
                        : 'hover:bg-[#F8F7F4] dark:hover:bg-white/[0.02]'
                    } ${v.status === 'Reversed' ? 'opacity-60' : ''}`}
                  >
                    <td className="py-3 px-4 whitespace-nowrap font-mono-num">{v.date}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-mono-num font-bold">{v.voucherNo}</div>
                      <div className="text-[10px] text-[#787570]">
                        {v.type}
                        {v.notebookPageRef ? ` · ${v.notebookPageRef}` : ''}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-semibold">{partyName}</td>
                    <td className="py-3 px-4 max-w-xs">
                      <div className="line-clamp-2">{v.description}</div>
                      {v.status === 'Reversed' && (
                        <div className="text-[10px] text-rose-600 font-semibold">Reversed: {v.reversalReason}</div>
                      )}
                      {v.isReversal && (
                        <div className="text-[10px] text-[#A88624] font-semibold">Linked Audit Reversal</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                      {row.moneyIn !== 0 ? formatDisplayPKR(row.moneyIn, true) : '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-bold text-rose-600 whitespace-nowrap">
                      {row.moneyOut !== 0 ? formatDisplayPKR(row.moneyOut, true) : '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-bold whitespace-nowrap">
                      {row.isNonCashNote ? (
                        <span className="text-[11px] font-normal text-[#787570]">
                          Non-Cash ({formatDisplayPKR(v.amount)})
                        </span>
                      ) : (
                        formatDisplayPKR(row.runningBalance, true)
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-[#787570]">{v.paymentMethod}</td>
                    <td className="py-3 px-4 text-right no-print">
                      {v.status === 'Posted' && !v.isReversal && (
                        <button
                          onClick={() => setReverseTargetId(v.id)}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                          title="Create Linked Audit Reversal"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Reversal Modal */}
      {reverseTargetId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55">
          <form
            onSubmit={handleConfirmReverse}
            className="w-full max-w-md bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-6 space-y-4 text-xs"
          >
            <h3 className="text-base font-bold">Reverse Entry with Audit Trail</h3>
            <p className="text-[#787570]">
              To protect financial integrity, posted entries are never deleted. A linked reversal voucher will be created to neutralize this transaction.
            </p>
            <input
              required
              value={reverseReason}
              onChange={(e) => setReverseReason(e.target.value)}
              placeholder="Reason for reversal (e.g. Duplicate entry / Cheque bounced)"
              className="w-full px-3 py-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setReverseTargetId(null)} className="px-4 py-2 rounded-xl border border-[#E8E4DA] dark:border-white/10 cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-rose-600 text-white font-bold cursor-pointer">
                Post Reversal
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export function DailyClosingView() {
  const { db, permissions, recordDailyClosing, formatDisplayPKR, pushToast } = useCRM();

  const cashAccounts = useMemo(
    () => computeAccountBalances(db.ledgerAccounts || [], db.vouchers || []).filter((a) => a.account.type === 'Cash'),
    [db.ledgerAccounts, db.vouchers]
  );

  const [accountId, setAccountId] = useState(cashAccounts[0]?.account.id || 'ACC-CASH-OFFICE');
  const [date, setDate] = useState(getISODateOffset(0));
  const selectedCash = cashAccounts.find((a) => a.account.id === accountId) || cashAccounts[0];
  const expectedCash = selectedCash?.closingBalance ?? 0;

  const [countedCashInput, setCountedCashInput] = useState(String(expectedCash));
  const [notes, setNotes] = useState('');

  if (!permissions.accessFinancialReports) {
    return (
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-10 text-center max-w-lg mx-auto my-12">
        <Lock className="w-8 h-8 text-[#CAA733] mx-auto mb-3" />
        <h2 className="text-base font-semibold">Daily Closing Restricted</h2>
        <p className="text-xs text-[#787570] mt-2">Only Managing Director or Sales Manager can perform daily cash closings.</p>
      </div>
    );
  }

  const countedCash = Number(countedCashInput) || 0;
  const discrepancy = countedCash - expectedCash;

  const handleCloseDay = (e: React.FormEvent) => {
    e.preventDefault();
    if (discrepancy !== 0 && !notes.trim()) {
      pushToast({ type: 'error', title: 'Explain the cash variance before saving daily closing' });
      return;
    }
    recordDailyClosing({
      date,
      accountId,
      expectedCash,
      countedCash,
      notes: notes.trim() || 'Physical safe count matches Roznamcha expected cash.',
    });
    setNotes('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-[#CAA733]" /> Daily Cash Closing &amp; Safe Reconciliation
        </h1>
        <p className="text-xs text-[#787570] mt-0.5">
          Compare counted physical cash in safe against Roznamcha expected cash and archive daily sign-off
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleCloseDay}
          className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-6 space-y-4 text-xs"
        >
          <h2 className="text-sm font-bold">Perform Daily Cash Closing</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[#787570] mb-1">Cash Account</label>
              <select
                value={accountId}
                onChange={(e) => {
                  setAccountId(e.target.value);
                  const found = cashAccounts.find((a) => a.account.id === e.target.value);
                  if (found) setCountedCashInput(String(found.closingBalance));
                }}
                className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              >
                {cashAccounts.map((a) => (
                  <option key={a.account.id} value={a.account.id}>
                    {a.account.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[#787570] mb-1">Closing Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#111111] text-white border border-[#CAA733]/40 flex items-center justify-between">
            <span className="text-[#CAA733]">Expected Cash (Per System)</span>
            <span className="text-lg font-bold font-mono-num">{formatDisplayPKR(expectedCash, true)}</span>
          </div>

          <div>
            <label className="block text-[#787570] mb-1">Counted Physical Cash in Safe (PKR)</label>
            <input
              type="number"
              required
              value={countedCashInput}
              onChange={(e) => setCountedCashInput(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 font-mono-num font-bold text-sm"
            />
          </div>

          <div className="p-3 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10 flex items-center justify-between">
            <span>Discrepancy / Variance</span>
            <span className={`font-mono-num font-bold ${discrepancy === 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
              {discrepancy === 0 ? 'Balanced (PKR 0)' : formatDisplayPKR(discrepancy, true)}
            </span>
          </div>

          <div>
            <label className="block text-[#787570] mb-1">
              {discrepancy !== 0 ? 'Variance Explanation (Required)' : 'Closing Notes'}
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Safe count verified..."
              className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
            />
          </div>

          <button type="submit" className="w-full py-2.5 rounded-xl bg-[#CAA733] text-[#111111] font-bold cursor-pointer">
            Confirm &amp; Save Daily Closing
          </button>
        </form>

        <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-6 space-y-4">
          <h2 className="text-sm font-bold">Closing History Log</h2>
          <div className="space-y-3 max-h-[420px] overflow-y-auto">
            {(db.dailyClosings || []).map((c) => {
              const accName = db.ledgerAccounts.find((a) => a.id === c.accountId)?.name || c.accountId;
              return (
                <div key={c.id} className="p-3.5 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold font-mono-num">{c.date} · {accName}</span>
                    <span className={`font-mono-num font-bold ${c.discrepancy === 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {c.discrepancy === 0 ? 'Matched' : `Var: ${formatDisplayPKR(c.discrepancy, true)}`}
                    </span>
                  </div>
                  <div className="font-mono-num text-[11px] text-[#787570]">
                    Expected: {formatDisplayPKR(c.expectedCash, true)} · Counted: {formatDisplayPKR(c.countedCash, true)}
                  </div>
                  <div className="text-[11px]">{c.notes}</div>
                  <div className="text-[10px] text-[#787570]">Closed by {c.closedBy}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
