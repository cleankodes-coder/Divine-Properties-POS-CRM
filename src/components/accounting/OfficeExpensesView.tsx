import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Lock, Play, PlusCircle, Receipt, Repeat } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { LedgerPaymentMethod } from '../../types/crm';
import { exportToCSV, getISODateOffset } from '../../utils/currency';

export function OfficeExpensesView() {
  const {
    db,
    permissions,
    openNayiEntry,
    addRecurringExpenseTemplate,
    runRecurringExpenseNow,
    toggleRecurringExpense,
    formatDisplayPKR,
    pushToast,
  } = useCRM();

  const [categoryFilter, setCategoryFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [showAddRecurring, setShowAddRecurring] = useState(false);
  const [recTitle, setRecTitle] = useState('');
  const [recCategory, setRecCategory] = useState(db.settings.expenseCategories[0] || 'Office Rent');
  const [recAmount, setRecAmount] = useState('');
  const [recAccount, setRecAccount] = useState(db.ledgerAccounts[0]?.id || 'ACC-BANK-MEEZAN');
  const [recDay, setRecDay] = useState('5');

  const today = getISODateOffset(0);
  const monthPrefix = today.slice(0, 7);

  const expenseVouchers = useMemo(
    () =>
      (db.vouchers || [])
        .filter((v) => v.status !== 'Draft' && v.type === 'Kharcha')
        .sort((a, b) => b.date.localeCompare(a.date)),
    [db.vouchers]
  );

  const filteredExpenses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenseVouchers.filter((v) => {
      if (categoryFilter !== 'All' && (v.expenseCategory || 'Miscellaneous') !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        v.description.toLowerCase().includes(q) ||
        (v.expenseCategory || '').toLowerCase().includes(q) ||
        v.voucherNo.toLowerCase().includes(q)
      );
    });
  }, [expenseVouchers, categoryFilter, search]);

  const totals = useMemo(() => {
    let todayTotal = 0;
    let monthTotal = 0;
    let allTime = 0;
    const catMap = new Map<string, number>();

    for (const v of expenseVouchers) {
      const amt = v.agencyExpenseDelta;
      allTime += amt;
      if (v.date === today) todayTotal += amt;
      if (v.date.startsWith(monthPrefix)) monthTotal += amt;
      const cat = v.expenseCategory || 'Miscellaneous';
      catMap.set(cat, (catMap.get(cat) || 0) + amt);
    }

    const chartData = Array.from(catMap.entries())
      .map(([name, amount]) => ({ name, amount }))
      .filter((x) => x.amount > 0)
      .sort((a, b) => b.amount - a.amount);

    const recurringMonthly = (db.recurringExpenses || [])
      .filter((r) => r.active)
      .reduce((s, r) => s + r.amount, 0);

    return { todayTotal, monthTotal, allTime, chartData, recurringMonthly };
  }, [expenseVouchers, today, monthPrefix, db.recurringExpenses]);

  if (!permissions.accessFinancialReports) {
    return (
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-10 text-center max-w-lg mx-auto my-12">
        <Lock className="w-8 h-8 text-[#CAA733] mx-auto mb-3" />
        <h2 className="text-base font-semibold">Office Expenses Restricted</h2>
        <p className="text-xs text-[#787570] mt-2">
          Switch to Managing Director or Sales Manager to view agency expenses and recurring overheads.
        </p>
      </div>
    );
  }

  const handleAddRecurring = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.round(Number(recAmount) || 0);
    if (!recTitle.trim() || amt <= 0) return;
    const method: LedgerPaymentMethod = recAccount.includes('CASH') ? 'Cash' : 'Bank Transfer';
    addRecurringExpenseTemplate({
      title: recTitle.trim(),
      category: recCategory,
      amount: amt,
      accountId: recAccount,
      paymentMethod: method,
      dayOfMonth: Math.min(28, Math.max(1, Number(recDay) || 5)),
      active: true,
    });
    setRecTitle('');
    setRecAmount('');
    setShowAddRecurring(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <Receipt className="w-5 h-5 text-[#CAA733]" /> Office Expenses (Kharcha)
          </h1>
          <p className="text-xs text-[#787570] mt-0.5">
            Track agency operating overheads across 13 customizable categories and one-click recurring monthly bills
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              exportToCSV(
                `office-expenses-${today}.csv`,
                ['Date', 'Voucher', 'Category', 'Description', 'Amount', 'Account', 'Method'],
                filteredExpenses.map((v) => [
                  v.date,
                  v.voucherNo,
                  v.expenseCategory || 'Miscellaneous',
                  v.description,
                  v.agencyExpenseDelta,
                  db.ledgerAccounts.find((a) => a.id === v.accountId)?.name || '',
                  v.paymentMethod,
                ])
              );
              pushToast({ type: 'success', title: 'Expenses exported to CSV' });
            }}
            className="px-3.5 py-2 rounded-xl border border-[#E8E4DA] dark:border-white/10 bg-white dark:bg-[#161618] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button
            onClick={() => openNayiEntry({ type: 'Kharcha' })}
            className="px-4 py-2 rounded-xl bg-[#CAA733] text-[#111111] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5" /> + Record Expense
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="p-4 rounded-2xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10">
          <div className="text-[#787570]">Today's Kharcha</div>
          <div className="text-xl font-bold font-mono-num text-rose-600 mt-1">
            {formatDisplayPKR(totals.todayTotal, true)}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10">
          <div className="text-[#787570]">This Month's Expenses</div>
          <div className="text-xl font-bold font-mono-num mt-1">
            {formatDisplayPKR(totals.monthTotal, true)}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10">
          <div className="text-[#787570]">Total Posted Overheads</div>
          <div className="text-xl font-bold font-mono-num mt-1">
            {formatDisplayPKR(totals.allTime, true)}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[#111111] text-white border border-[#CAA733]/40">
          <div className="text-[#CAA733]">Recurring Monthly Run-Rate</div>
          <div className="text-xl font-bold font-mono-num mt-1">
            {formatDisplayPKR(totals.recurringMonthly, true)}
          </div>
        </div>
      </div>

      {/* Category Breakdown Chart + Recurring Templates */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5">
          <h2 className="text-sm font-bold mb-3">Expense Distribution by Category</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={totals.chartData} layout="vertical" margin={{ left: 20, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                <XAxis type="number" tickFormatter={(v) => `${Math.round(v / 1000)}k`} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val: unknown) => formatDisplayPKR(Number(val) || 0, true)} />
                <Bar dataKey="amount" fill="#CAA733" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold flex items-center gap-1.5">
              <Repeat className="w-4 h-4 text-[#CAA733]" /> Recurring Monthly Expenses
            </h2>
            <button
              onClick={() => setShowAddRecurring(!showAddRecurring)}
              className="text-xs font-semibold text-[#A88624] dark:text-[#CAA733] cursor-pointer"
            >
              + New Template
            </button>
          </div>

          {showAddRecurring && (
            <form onSubmit={handleAddRecurring} className="p-3 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] space-y-2">
              <input
                required
                value={recTitle}
                onChange={(e) => setRecTitle(e.target.value)}
                placeholder="Template Title (e.g. Office Security)"
                className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={recCategory}
                  onChange={(e) => setRecCategory(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
                >
                  {db.settings.expenseCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  required
                  value={recAmount}
                  onChange={(e) => setRecAmount(e.target.value)}
                  placeholder="Amount (PKR)"
                  className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 font-mono-num"
                />
              </div>
              <div className="flex gap-2">
                <select
                  value={recAccount}
                  onChange={(e) => setRecAccount(e.target.value)}
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
                >
                  {db.ledgerAccounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  max={28}
                  value={recDay}
                  onChange={(e) => setRecDay(e.target.value)}
                  className="w-16 px-2 py-1.5 rounded-lg bg-white dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 font-mono-num"
                  title="Day of Month"
                />
                <button type="submit" className="px-3 py-1.5 rounded-lg bg-[#CAA733] text-[#111111] font-bold cursor-pointer">
                  Save
                </button>
              </div>
            </form>
          )}

          <div className="space-y-2 max-h-60 overflow-y-auto">
            {(db.recurringExpenses || []).map((tpl) => (
              <div key={tpl.id} className="p-3 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-bold truncate">{tpl.title}</div>
                  <div className="text-[11px] text-[#787570]">
                    {tpl.category} · Due {tpl.dayOfMonth}th · Last: {tpl.lastGeneratedMonth || 'Pending'}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono-num font-bold">{formatDisplayPKR(tpl.amount)}</span>
                  <button
                    onClick={() => runRecurringExpenseNow(tpl.id)}
                    className="px-2.5 py-1 rounded-lg bg-[#CAA733] text-[#111111] font-bold flex items-center gap-1 cursor-pointer"
                    title="Post this monthly expense now"
                  >
                    <Play className="w-3 h-3" /> Post
                  </button>
                  <button
                    onClick={() => toggleRecurringExpense(tpl.id)}
                    className={`px-2 py-1 rounded-lg border text-[10px] cursor-pointer ${
                      tpl.active ? 'border-emerald-500/40 text-emerald-600' : 'border-[#E8E4DA] text-[#787570]'
                    }`}
                  >
                    {tpl.active ? 'Active' : 'Paused'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Expense Ledger Table */}
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-[#E8E4DA] dark:border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
          >
            <option value="All">All 13 Categories</option>
            {db.settings.expenseCategories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search expense voucher or description..."
            className="px-3 py-1.5 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 w-full sm:w-64"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E8E4DA] dark:border-white/10 text-[11px] text-[#787570] uppercase bg-[#F8F7F4]/60 dark:bg-white/[0.02]">
                <th className="py-3 px-4">Date / Voucher</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4">Paid From</th>
                <th className="py-3 px-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E4DA] dark:divide-white/5">
              {filteredExpenses.map((v) => (
                <tr key={v.id} className="hover:bg-[#F8F7F4] dark:hover:bg-white/[0.02]">
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="font-mono-num font-semibold">{v.voucherNo}</div>
                    <div className="text-[11px] text-[#787570]">{v.date}</div>
                  </td>
                  <td className="py-3 px-4 font-semibold">{v.expenseCategory || 'Miscellaneous'}</td>
                  <td className="py-3 px-4">{v.description}</td>
                  <td className="py-3 px-4 text-[#787570]">
                    {db.ledgerAccounts.find((a) => a.id === v.accountId)?.name || v.paymentMethod}
                  </td>
                  <td className="py-3 px-4 text-right font-mono-num font-bold text-rose-600">
                    {formatDisplayPKR(v.agencyExpenseDelta, true)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
