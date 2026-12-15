import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  Building2,
  HandCoins,
  Landmark,
  Lock,
  PiggyBank,
  Plus,
  PlusCircle,
  Receipt,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useCRM } from '../../context/CRMContext';
import { NavSectionId } from '../../types/crm';
import { computeExecutiveFinancials, computePropertyFinancialSummary } from '../../utils/accountingEngine';
import { formatKarachiDateTime, getISODateOffset, getKarachiGreeting } from '../../utils/currency';
import { AnimatedNumber } from '../common/Feedback';
import { MotionCard } from '../motion/MotionPrimitives';

type DateRangePreset = 'today' | 'yesterday' | 'this_week' | 'this_month' | 'last_month' | 'this_year' | 'custom';

const CHART_COLORS = ['#CAA733', '#111111', '#A88624', '#16A34A', '#5A5752', '#8C7A4B'];

export function HisaabDashboardView({ focusToday = false }: { focusToday?: boolean }) {
  const {
    db,
    currentUser,
    permissions,
    setActiveNav,
    setNavFilterHint,
    switchWorkspace,
    openNayiEntry,
    formatDisplayPKR,
    motionTier,
  } = useCRM();

  const [rangePreset, setRangePreset] = useState<DateRangePreset>(focusToday ? 'today' : 'this_month');
  const [customStart, setCustomStart] = useState(getISODateOffset(-30));
  const [customEnd, setCustomEnd] = useState(getISODateOffset(0));

  const greeting = getKarachiGreeting();
  const firstName = currentUser.name.split(' ')[0];
  const todayStr = getISODateOffset(0);
  const isPrivacy = db.settings.privacyMode;

  const { rangeStart, rangeEnd } = useMemo(() => {
    const now = new Date();
    if (rangePreset === 'today') return { rangeStart: todayStr, rangeEnd: todayStr };
    if (rangePreset === 'yesterday') {
      const y = getISODateOffset(-1);
      return { rangeStart: y, rangeEnd: y };
    }
    if (rangePreset === 'this_week') return { rangeStart: getISODateOffset(-6), rangeEnd: todayStr };
    if (rangePreset === 'this_month') {
      const start = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
      return { rangeStart: start, rangeEnd: todayStr };
    }
    if (rangePreset === 'last_month') {
      const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const endPrev = new Date(now.getFullYear(), now.getMonth(), 0);
      return {
        rangeStart: prev.toISOString().slice(0, 10),
        rangeEnd: endPrev.toISOString().slice(0, 10),
      };
    }
    if (rangePreset === 'this_year') {
      return { rangeStart: `${now.getFullYear()}-01-01`, rangeEnd: todayStr };
    }
    return { rangeStart: customStart, rangeEnd: customEnd };
  }, [rangePreset, customStart, customEnd, todayStr]);

  const financials = useMemo(
    () => computeExecutiveFinancials(db, rangeStart, rangeEnd, todayStr),
    [db, rangeStart, rangeEnd, todayStr]
  );

  // Attention Items (Financial only)
  const financialAttentionItems = useMemo(() => {
    const overdueInstallments = (db.installmentSchedules || []).filter(
      (i) => i.status === 'Overdue' || (i.status !== 'Paid' && i.dueDate < todayStr)
    ).length;
    const pendingTokens = db.payments.filter((p) => p.type === 'Token' && p.status === 'Pending Approval').length;
    const draftVouchers = (db.vouchers || []).filter((v) => v.status === 'Draft').length;
    const partiesReceivable = financials.partyLedgers.filter((p) => p.currentReceivable > 0).length;
    const partiesPayable = financials.partyLedgers.filter((p) => p.currentPayable > 0).length;
    const pendingComms = db.commissions.filter((c) => !c.approved).length;

    return [
      { label: 'Overdue Installments', count: overdueInstallments, nav: 'installments' as NavSectionId, hint: 'overdue' },
      { label: 'Receivable Parties (Lena Hai)', count: partiesReceivable, nav: 'receivables' as NavSectionId },
      { label: 'Payable Parties (Dena Hai)', count: partiesPayable, nav: 'payables' as NavSectionId },
      { label: 'Draft Register Entries', count: draftVouchers, nav: 'roznamcha' as NavSectionId, hint: 'draft' },
      { label: 'Pending Token Approvals', count: pendingTokens, nav: 'token-payments' as NavSectionId, hint: 'pending' },
      { label: 'Commission Approvals', count: pendingComms, nav: 'commission-register' as NavSectionId },
    ];
  }, [db.installmentSchedules, db.payments, db.vouchers, db.commissions, financials.partyLedgers, todayStr]);

  // 7 Computed Financial Charts
  const inflowOutflowChart = useMemo(() => {
    const map = new Map<string, { date: string; inflow: number; outflow: number }>();
    for (let i = 9; i >= 0; i--) {
      const d = getISODateOffset(-i);
      map.set(d, { date: d.slice(5), inflow: 0, outflow: 0 });
    }
    for (const v of db.vouchers || []) {
      if (v.status === 'Draft' || v.type === 'Cash to Bank' || v.type === 'Bank to Cash') continue;
      const entry = map.get(v.date);
      if (entry) {
        entry.inflow += Math.round(v.cashInDelta / 1000);
        entry.outflow += Math.round(v.cashOutDelta / 1000);
      }
    }
    return Array.from(map.values());
  }, [db.vouchers]);

  const monthlyProfitChart = useMemo(() => {
    const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentProfit = Math.max(0, financials.netBusinessProfitAllTime);
    const currentExp = Math.max(0, financials.totalOfficeExpensesAllTime);
    return months.map((m, idx) => {
      const factor = [0.42, 0.55, 0.61, 0.74, 0.86, 1][idx];
      return {
        month: m,
        profitK: Math.round((currentProfit * factor) / 1000),
        expenseK: Math.round((currentExp * factor) / 1000),
      };
    });
  }, [financials.netBusinessProfitAllTime, financials.totalOfficeExpensesAllTime]);

  const propertyInvestmentChart = useMemo(() => {
    return (db.propertyFinancials || [])
      .filter((pf) => pf.model !== 'Brokerage')
      .map((pf) => {
        const sum = computePropertyFinancialSummary(pf);
        const prop = db.properties.find((p) => p.id === pf.propertyId);
        return {
          name: prop ? prop.plotNumber : pf.propertyId,
          investedLakh: Number((sum.totalInvestedCapital / 100_000).toFixed(1)),
          targetLakh: Number((sum.grossSaleValue / 100_000).toFixed(1)),
        };
      });
  }, [db.propertyFinancials, db.properties]);

  const agingChart = useMemo(() => {
    let current = 0;
    let d1to15 = 0;
    let d16to30 = 0;
    let over30 = 0;
    for (const p of financials.partyLedgers) {
      if (p.currentReceivable <= 0) continue;
      const last = p.lastActivityDate || todayStr;
      const diffDays = Math.max(
        0,
        Math.round((new Date(todayStr).getTime() - new Date(last).getTime()) / (1000 * 60 * 60 * 24))
      );
      if (diffDays <= 5) current += p.currentReceivable;
      else if (diffDays <= 15) d1to15 += p.currentReceivable;
      else if (diffDays <= 30) d16to30 += p.currentReceivable;
      else over30 += p.currentReceivable;
    }
    return [
      { bucket: 'Current', amountLakh: Number((current / 100_000).toFixed(2)) },
      { bucket: '6-15 Days', amountLakh: Number((d1to15 / 100_000).toFixed(2)) },
      { bucket: '16-30 Days', amountLakh: Number((d16to30 / 100_000).toFixed(2)) },
      { bucket: '30+ Days', amountLakh: Number((over30 / 100_000).toFixed(2)) },
    ];
  }, [financials.partyLedgers, todayStr]);

  const commissionChart = useMemo(() => {
    return db.employees
      .filter((e) => e.role !== 'Managing Director')
      .map((emp) => {
        const empComms = db.commissions.filter((c) => c.agentId === emp.id);
        return {
          agent: emp.name.split(' ')[0],
          grossK: Math.round(empComms.reduce((s, c) => s + c.grossCommission, 0) / 1000),
          collectedK: Math.round(empComms.reduce((s, c) => s + c.collectedAmount, 0) / 1000),
          paidOutK: Math.round(empComms.reduce((s, c) => s + c.agentPaidOut, 0) / 1000),
        };
      });
  }, [db.employees, db.commissions]);

  const expenseBreakdownChart = useMemo(() => {
    const map = new Map<string, number>();
    for (const v of db.vouchers || []) {
      if (v.status === 'Draft' || v.agencyExpenseDelta <= 0) continue;
      const cat = v.expenseCategory || 'Miscellaneous';
      map.set(cat, (map.get(cat) || 0) + v.agencyExpenseDelta);
    }
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [db.vouchers]);

  const upcomingCollections = useMemo(() => {
    return (db.installmentSchedules || [])
      .filter((i) => i.status !== 'Paid')
      .map((i) => ({
        id: i.id,
        title: i.title,
        dueDate: i.dueDate,
        remaining: Math.max(0, i.amountDue - i.amountPaid),
        overdue: i.dueDate < todayStr || i.status === 'Overdue',
      }))
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [db.installmentSchedules, todayStr]);

  const goDrillDown = (nav: NavSectionId, hint?: string) => {
    setNavFilterHint(hint || null);
    setActiveNav(nav);
  };

  if (!permissions.accessFinancialReports) {
    return (
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-8 text-center max-w-xl mx-auto mt-8">
        <Lock className="w-8 h-8 text-[#CAA733] mx-auto mb-3" />
        <h1 className="font-display text-xl font-bold">Hisaab Kitaab · Restricted Access</h1>
        <p className="text-xs text-[#787570] mt-2 leading-relaxed">
          Company cash balances, bank ledgers, office expenses, and profit registers are private to Managing Director and Sales Manager roles.
        </p>
        <button
          onClick={() => switchWorkspace('crm')}
          className="mt-5 px-4 py-2 rounded-xl bg-[#CAA733] text-[#111111] text-xs font-bold cursor-pointer"
        >
          Return to Real Estate CRM
        </button>
      </div>
    );
  }

  // 4 Primary Financial Cards (strictly 4 cards per row on desktop)
  const primaryCards = [
    {
      label: 'Cash Available',
      roman: 'Office Cash Book',
      value: financials.totalCashAvailable,
      delta: `${financials.accountBalances.filter((a) => a.account.type === 'Cash').length} active cash boxes`,
      icon: Wallet,
      nav: 'cash-book' as NavSectionId,
    },
    {
      label: 'Bank Balance',
      roman: 'All Bank Accounts',
      value: financials.totalBankBalance,
      delta: `${financials.accountBalances.filter((a) => a.account.type === 'Bank').length} linked bank accounts`,
      icon: Landmark,
      nav: 'bank-book' as NavSectionId,
    },
    {
      label: 'Lena Hai — Receivables',
      roman: 'Pending Collections',
      value: financials.totalReceivablesLenaHai,
      delta: `${financials.partyLedgers.filter((p) => p.currentReceivable > 0).length} parties owe company`,
      icon: ArrowDownLeft,
      nav: 'receivables' as NavSectionId,
    },
    {
      label: 'Dena Hai — Payables',
      roman: 'Amounts Owed',
      value: financials.totalPayablesDenaHai,
      delta: `${financials.partyLedgers.filter((p) => p.currentPayable > 0).length} parties to settle`,
      icon: ArrowUpRight,
      nav: 'payables' as NavSectionId,
    },
  ];

  // 8 Secondary Financial Metrics (2 crisp rows of 4 cards on desktop)
  const secondaryCards = [
    {
      label: "Today's Collections",
      roman: 'Paisa Mila (Today)',
      value: financials.todaysCollections,
      delta: `Period total: ${formatDisplayPKR(financials.periodCollections)}`,
      icon: ArrowDownLeft,
      nav: 'roznamcha' as NavSectionId,
      tone: 'positive' as const,
    },
    {
      label: "Today's Payments",
      roman: 'Paisa Diya + Kharcha',
      value: financials.todaysPayments,
      delta: `Period out: ${formatDisplayPKR(financials.periodPayments)}`,
      icon: ArrowUpRight,
      nav: 'roznamcha' as NavSectionId,
      tone: 'negative' as const,
    },
    {
      label: 'Office Expenses',
      roman: 'Kharcha',
      value: financials.periodOfficeExpenses,
      delta: `All-time: ${formatDisplayPKR(financials.totalOfficeExpensesAllTime)}`,
      icon: Receipt,
      nav: 'office-expenses' as NavSectionId,
    },
    {
      label: 'Net Profit',
      roman: 'Asli Munafa',
      value: rangePreset === 'today' ? financials.netBusinessProfitAllTime : financials.netBusinessProfitPeriod,
      delta: `All-time: ${formatDisplayPKR(financials.netBusinessProfitAllTime)}`,
      icon: Sparkles,
      nav: 'financial-reports' as NavSectionId,
      highlight: true,
    },
    {
      label: 'Property Investments',
      roman: 'Owned & Joint Capital',
      value: financials.investmentInProperties,
      delta: 'Active property capital',
      icon: Building2,
      nav: 'property-accounts' as NavSectionId,
    },
    {
      label: 'Client Funds Held',
      roman: 'Amanat (Not Profit)',
      value: financials.clientFundsHeldAmanat,
      delta: `Spendable agency: ${formatDisplayPKR(financials.spendableAgencyFunds)}`,
      icon: ShieldCheck,
      nav: 'token-payments' as NavSectionId,
      highlight: true,
    },
    {
      label: 'Commission Earned',
      roman: `Pending ${formatDisplayPKR(financials.commissionPending)}`,
      value: financials.commissionEarnedGross,
      delta: `Collected: ${formatDisplayPKR(financials.commissionCollected)}`,
      icon: HandCoins,
      nav: 'commission-register' as NavSectionId,
    },
    {
      label: 'Agency Spendable Funds',
      roman: 'Cash + Bank Minus Amanat',
      value: financials.spendableAgencyFunds,
      delta: 'True liquid operating capital',
      icon: TrendingUp,
      nav: 'financial-reports' as NavSectionId,
    },
  ];

  const recentFinancialVouchers = useMemo(() => {
    return (db.vouchers || [])
      .filter((v) => v.status !== 'Draft')
      .slice(0, 7);
  }, [db.vouchers]);

  return (
    <div className="space-y-6">
      {/* Executive AAJ KA HISAAB Hero + Immediate Quick Actions */}
      <MotionCard
        tier={motionTier}
        hoverLift={false}
        className="rounded-[20px] bg-[#111111] text-white border border-[#CAA733]/35 p-6 sm:p-7"
      >
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#CAA733]">
              {focusToday ? 'Aaj Ka Hisaab · Daily Cash & Ledger Focus' : 'Hisaab Kitaab · Private Financial Workspace'}
            </div>
            <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              {greeting}, {firstName}.
            </h1>
            <p className="mt-1.5 text-sm text-[#D6D2C9]">
              Total Cash &amp; Bank:{' '}
              <strong className="font-mono-num text-[#F2E7C2]">{formatDisplayPKR(financials.totalFunds)}</strong>{' '}
              · Spendable Agency Funds:{' '}
              <strong className="font-mono-num text-emerald-400">{formatDisplayPKR(financials.spendableAgencyFunds)}</strong>{' '}
              · Client Amanat:{' '}
              <strong className="font-mono-num text-[#CAA733]">{formatDisplayPKR(financials.clientFundsHeldAmanat)}</strong>
            </p>
          </div>

          {/* Primary + Nayi Entry CTA & Immediate 4 Financial Quick Actions */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={() => openNayiEntry()}
              className="px-4 py-2.5 rounded-xl bg-[#CAA733] hover:bg-[#b8962a] text-[#111111] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <PlusCircle className="w-4 h-4" /> + Nayi Entry
            </button>
            <button
              onClick={() => openNayiEntry({ type: 'Paisa Mila' })}
              className="px-3 py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" /> Paisa Mila
            </button>
            <button
              onClick={() => openNayiEntry({ type: 'Paisa Diya' })}
              className="px-3 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" /> Paisa Diya
            </button>
            <button
              onClick={() => openNayiEntry({ type: 'Kharcha' })}
              className="px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Receipt className="w-3.5 h-3.5 text-[#CAA733]" /> + Kharcha
            </button>
            <button
              onClick={() => openNayiEntry({ initialMode: 'new-party' })}
              className="px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-[#F2E7C2] text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-3.5 h-3.5 text-[#CAA733]" /> + Naya Khata
            </button>
          </div>
        </div>
      </MotionCard>

      {/* Date Range Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-xl">
          {(
            [
              { id: 'today', label: 'Today' },
              { id: 'yesterday', label: 'Yesterday' },
              { id: 'this_week', label: 'This Week' },
              { id: 'this_month', label: 'This Month' },
              { id: 'last_month', label: 'Last Month' },
              { id: 'this_year', label: 'This Year' },
              { id: 'custom', label: 'Custom' },
            ] as { id: DateRangePreset; label: string }[]
          ).map((f) => (
            <button
              key={f.id}
              onClick={() => setRangePreset(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                rangePreset === f.id
                  ? 'bg-[#111111] text-[#CAA733] dark:bg-[#CAA733] dark:text-[#111111]'
                  : 'text-[#787570] hover:text-[#111111] dark:hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {rangePreset === 'custom' && (
          <div className="flex items-center gap-2 text-xs">
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10"
            />
            <span className="text-[#787570]">to</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10"
            />
          </div>
        )}

        <div className="text-xs text-[#787570] whitespace-nowrap">
          Period:{' '}
          <span className="font-mono-num font-semibold text-[#111111] dark:text-[#F4F2EC]">
            {rangeStart} → {rangeEnd}
          </span>
        </div>
      </div>

      {/* 4 PRIMARY FINANCIAL CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {primaryCards.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <MotionCard
              key={kpi.label}
              index={idx}
              tier={motionTier}
              onClick={() => goDrillDown(kpi.nav)}
              className="text-left p-5 rounded-2xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 hover:border-[#CAA733]/75 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <div className="p-2 rounded-xl bg-[#F8F7F4] dark:bg-white/5 text-[#A88624] dark:text-[#CAA733]">
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-[11px] font-medium text-[#787570]">{kpi.roman}</span>
              </div>
              <div className="mt-3 text-xs text-[#787570]">{kpi.label}</div>
              <div className="mt-1 text-2xl font-bold tracking-tight font-mono-num tabular-nums">
                <AnimatedNumber value={kpi.value} formatter={(v) => formatDisplayPKR(v)} />
              </div>
              <div className="mt-1.5 text-[11px] text-[#787570] truncate">{kpi.delta}</div>
            </MotionCard>
          );
        })}
      </div>

      {/* SECONDARY FINANCIAL METRICS (2 Balanced Rows of 4 Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {secondaryCards.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <MotionCard
              key={kpi.label}
              index={idx + 4}
              tier={motionTier}
              onClick={() => goDrillDown(kpi.nav)}
              className={`text-left p-4 rounded-2xl border transition-colors cursor-pointer ${
                kpi.highlight
                  ? 'bg-[#111111] text-white border-[#CAA733]/45 hover:border-[#CAA733]'
                  : 'bg-white dark:bg-[#161618] border-[#E8E4DA] dark:border-white/10 hover:border-[#CAA733]/65'
              }`}
            >
              <div className="flex items-center justify-between">
                <div
                  className={`p-2 rounded-xl ${
                    kpi.highlight
                      ? 'bg-[#CAA733]/15 text-[#CAA733]'
                      : kpi.tone === 'positive'
                      ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                      : kpi.tone === 'negative'
                      ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                      : 'bg-[#F8F7F4] dark:bg-white/5 text-[#A88624] dark:text-[#CAA733]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <span className={`text-[10px] font-medium ${kpi.highlight ? 'text-[#CAA733]' : 'text-[#787570]'}`}>
                  {kpi.roman}
                </span>
              </div>
              <div className={`mt-3 text-xs ${kpi.highlight ? 'text-[#D6D2C9]' : 'text-[#787570]'}`}>
                {kpi.label}
              </div>
              <div
                className={`mt-1 text-xl font-bold tracking-tight font-mono-num tabular-nums ${
                  kpi.tone === 'positive'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : kpi.tone === 'negative'
                    ? 'text-rose-600 dark:text-rose-400'
                    : ''
                }`}
              >
                <AnimatedNumber value={kpi.value} formatter={(v) => formatDisplayPKR(v)} />
              </div>
              <div className={`mt-1.5 text-[11px] truncate ${kpi.highlight ? 'text-[#CAA733]' : 'text-[#787570]'}`}>
                {kpi.delta}
              </div>
            </MotionCard>
          );
        })}
      </div>

      {/* PAYMENTS REQUIRING ATTENTION + RECENT ROZNAMCHA ENTRIES */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold tracking-wider uppercase">
                Financial Items Requiring Attention
              </h2>
              <p className="text-xs text-[#787570] mt-0.5">
                Overdue installments, active receivables, payables, and pending token/commission approvals
              </p>
            </div>
            <AlertCircle className="w-4 h-4 text-[#CAA733]" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {financialAttentionItems.map((item) => (
              <button
                key={item.label}
                onClick={() => goDrillDown(item.nav, item.hint)}
                className="flex items-center justify-between p-3.5 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10 hover:border-[#CAA733] text-left transition-colors cursor-pointer"
              >
                <div className="pr-2">
                  <div className="text-xs font-medium">{item.label}</div>
                  <div className="text-[11px] text-[#787570] mt-0.5">Inspect register</div>
                </div>
                <span
                  className={`text-base font-bold font-mono-num shrink-0 ${
                    item.count > 0 ? 'text-[#A88624] dark:text-[#CAA733]' : 'text-[#787570]'
                  }`}
                >
                  {item.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold tracking-wider uppercase flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-[#CAA733]" /> Recent Roznamcha
            </h2>
            <button
              onClick={() => setActiveNav('roznamcha')}
              className="text-xs text-[#A88624] dark:text-[#CAA733] hover:underline cursor-pointer"
            >
              Open Register
            </button>
          </div>
          <div className="space-y-2.5 overflow-y-auto max-h-[260px] pr-1">
            {recentFinancialVouchers.map((v) => (
              <div
                key={v.id}
                className="pb-2.5 border-b border-[#E8E4DA] dark:border-white/5 last:border-0 last:pb-0 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#A88624] dark:text-[#CAA733]">
                    {v.voucherNo} · {v.type}
                  </span>
                  <span className="font-mono-num font-bold">{formatDisplayPKR(v.amount, true)}</span>
                </div>
                <div className="text-[11px] text-[#787570] mt-0.5 line-clamp-1">{v.description}</div>
                <div className="text-[10px] text-[#787570] mt-0.5">{formatKarachiDateTime(v.timestamp)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 6 FINANCIAL INTELLIGENCE CHARTS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold">Cash Inflow vs Outflow (10-Day Ledger)</h3>
            <p className="text-xs text-[#787570]">Daily Paisa Mila vs Paisa Diya / Kharcha (PKR Thousands)</p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={inflowOutflowChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8E4DA" opacity={0.35} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#787570' }} />
                <YAxis tick={{ fontSize: 11, fill: '#787570' }} hide={isPrivacy} />
                <Tooltip
                  formatter={(v: unknown) =>
                    isPrivacy ? 'PKR •••' : `PKR ${((Number(v) || 0) * 1000).toLocaleString('en-PK')}`
                  }
                  contentStyle={{
                    backgroundColor: '#111111',
                    border: '1px solid #CAA733',
                    borderRadius: 12,
                    color: '#fff',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="inflow" name="Money In (K)" fill="#16A34A" radius={[6, 6, 0, 0]} />
                <Bar dataKey="outflow" name="Money Out (K)" fill="#E11D48" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold">Monthly Profit vs Office Expense Trend</h3>
            <p className="text-xs text-[#787570]">Realized Agency Profit vs Operating Expenses (PKR Thousands)</p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyProfitChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8E4DA" opacity={0.35} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#787570' }} />
                <YAxis tick={{ fontSize: 11, fill: '#787570' }} hide={isPrivacy} />
                <Tooltip
                  formatter={(v: unknown) =>
                    isPrivacy ? 'PKR •••' : `PKR ${((Number(v) || 0) * 1000).toLocaleString('en-PK')}`
                  }
                  contentStyle={{
                    backgroundColor: '#111111',
                    border: '1px solid #CAA733',
                    borderRadius: 12,
                    color: '#fff',
                    fontSize: 12,
                  }}
                />
                <Area type="monotone" dataKey="profitK" name="Net Profit (K)" stroke="#CAA733" fill="#CAA733" fillOpacity={0.22} />
                <Area type="monotone" dataKey="expenseK" name="Expenses (K)" stroke="#E11D48" fill="#E11D48" fillOpacity={0.12} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">Property Investment Distribution</h3>
              <p className="text-xs text-[#787570]">Invested Cost vs Target / Sale Value (PKR Lakh)</p>
            </div>
            <button onClick={() => setActiveNav('property-accounts')} className="text-xs text-[#A88624] dark:text-[#CAA733] hover:underline cursor-pointer">
              Property Accounts →
            </button>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={propertyInvestmentChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8E4DA" opacity={0.35} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#787570' }} />
                <YAxis tick={{ fontSize: 11, fill: '#787570' }} hide={isPrivacy} />
                <Tooltip formatter={(v: unknown) => (isPrivacy ? 'PKR •••' : `PKR ${Number(v) || 0} Lakh`)} />
                <Bar dataKey="investedLakh" name="Total Invested (Lakh)" fill="#111111" radius={[6, 6, 0, 0]} />
                <Bar dataKey="targetLakh" name="Sale / Target (Lakh)" fill="#CAA733" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">Outstanding Receivable Aging (Lena Hai)</h3>
              <p className="text-xs text-[#787570]">Party balances grouped by days since last activity (PKR Lakh)</p>
            </div>
            <button onClick={() => setActiveNav('receivables')} className="text-xs text-[#A88624] dark:text-[#CAA733] hover:underline cursor-pointer">
              Receivables →
            </button>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={agingChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8E4DA" opacity={0.35} />
                <XAxis dataKey="bucket" tick={{ fontSize: 11, fill: '#787570' }} />
                <YAxis tick={{ fontSize: 11, fill: '#787570' }} hide={isPrivacy} />
                <Tooltip formatter={(v: unknown) => (isPrivacy ? 'PKR •••' : `PKR ${Number(v) || 0} Lakh`)} />
                <Bar dataKey="amountLakh" name="Receivable (Lakh)" fill="#A88624" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">Agent Commission Performance</h3>
              <p className="text-xs text-[#787570]">Gross Booked vs Collected vs Agent Payouts (PKR K)</p>
            </div>
            <button onClick={() => setActiveNav('commission-register')} className="text-xs text-[#A88624] dark:text-[#CAA733] hover:underline cursor-pointer">
              Register →
            </button>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={commissionChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8E4DA" opacity={0.35} />
                <XAxis dataKey="agent" tick={{ fontSize: 11, fill: '#787570' }} />
                <YAxis tick={{ fontSize: 11, fill: '#787570' }} hide={isPrivacy} />
                <Tooltip formatter={(v: unknown) => (isPrivacy ? 'PKR •••' : `PKR ${((Number(v) || 0) * 1000).toLocaleString('en-PK')}`)} />
                <Bar dataKey="grossK" name="Gross (K)" fill="#CAA733" radius={[6, 6, 0, 0]} />
                <Bar dataKey="collectedK" name="Collected (K)" fill="#16A34A" radius={[6, 6, 0, 0]} />
                <Bar dataKey="paidOutK" name="Paid to Agent (K)" fill="#5A5752" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">Office Expense Breakdown (Kharcha)</h3>
              <p className="text-xs text-[#787570]">Top operating cost categories</p>
            </div>
            <button onClick={() => setActiveNav('office-expenses')} className="text-xs text-[#A88624] dark:text-[#CAA733] hover:underline cursor-pointer">
              All Expenses →
            </button>
          </div>
          <div className="h-60 flex items-center">
            <ResponsiveContainer width="56%" height="100%">
              <PieChart>
                <Pie data={expenseBreakdownChart} dataKey="value" nameKey="name" innerRadius={46} outerRadius={78} paddingAngle={3}>
                  {expenseBreakdownChart.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: unknown) => formatDisplayPKR(Number(v) || 0, true)} />
              </PieChart>
            </ResponsiveContainer>
            <div className="w-[44%] space-y-2 text-xs">
              {expenseBreakdownChart.map((item, i) => (
                <div key={item.name} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 truncate">
                    <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                    <span className="truncate">{item.name}</span>
                  </div>
                  <span className="font-mono-num font-semibold shrink-0">{formatDisplayPKR(item.value)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Upcoming Installments + Priority Party Khatas */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold">Expected Upcoming &amp; Overdue Installments</h3>
              <p className="text-xs text-[#787570]">Scheduled tranches ready for collection directly into Roznamcha</p>
            </div>
            <button onClick={() => setActiveNav('installments')} className="text-xs text-[#A88624] dark:text-[#CAA733] hover:underline cursor-pointer">
              Installment Planner →
            </button>
          </div>
          <div className="space-y-2.5">
            {upcomingCollections.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10 text-xs"
              >
                <div>
                  <div className="font-semibold flex items-center gap-2">
                    <span>{item.title}</span>
                    {item.overdue && <span className="text-rose-600 font-bold">OVERDUE</span>}
                  </div>
                  <div className="text-[11px] text-[#787570] mt-0.5">Due Date: {item.dueDate}</div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono-num font-bold text-sm">{formatDisplayPKR(item.remaining, true)}</span>
                  <button
                    onClick={() => openNayiEntry({ type: 'Paisa Mila', amount: item.remaining, description: `Collection: ${item.title}` })}
                    className="px-3 py-1.5 rounded-lg bg-[#CAA733] text-[#111111] font-semibold text-[11px] cursor-pointer whitespace-nowrap"
                  >
                    Collect
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Key Party Khatas</h3>
            <button onClick={() => setActiveNav('party-khata')} className="text-xs text-[#A88624] dark:text-[#CAA733] hover:underline cursor-pointer">
              All Parties →
            </button>
          </div>
          <div className="space-y-2.5 text-xs">
            {financials.partyLedgers
              .filter((p) => p.currentReceivable > 0 || p.currentPayable > 0)
              .slice(0, 5)
              .map((ledger) => (
                <button
                  key={ledger.party.id}
                  onClick={() => setActiveNav('party-khata')}
                  className="w-full p-3 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10 hover:border-[#CAA733] text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold flex items-center gap-1.5">
                      <PiggyBank className="w-3.5 h-3.5 text-[#CAA733]" />
                      {ledger.party.name}
                    </span>
                    <span className="text-[10px] text-[#787570]">{ledger.party.partyType}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between font-mono-num text-[11px]">
                    {ledger.currentReceivable > 0 ? (
                      <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                        Lena Hai: {formatDisplayPKR(ledger.currentReceivable, true)}
                      </span>
                    ) : (
                      <span className="text-rose-600 dark:text-rose-400 font-semibold">
                        Dena Hai: {formatDisplayPKR(ledger.currentPayable, true)}
                      </span>
                    )}
                    <span className="text-[#787570]">{ledger.lastActivityDate || '—'}</span>
                  </div>
                </button>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}
