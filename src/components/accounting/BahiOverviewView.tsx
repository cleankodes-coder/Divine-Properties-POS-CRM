import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  Briefcase,
  Edit3,
  HandCoins,
  Landmark,
  Lock,
  Plus,
  PlusCircle,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { computeExecutiveFinancials, computeRoznamchaRows } from '../../utils/accountingEngine';
import { getISODateOffset } from '../../utils/currency';

type BahiViewMode =
  | 'overview'
  | 'cash-book'
  | 'bank-book'
  | 'receivables'
  | 'payables'
  | 'commission-register'
  | 'advance-payments';

export function BahiOverviewView({ mode = 'overview' }: { mode?: BahiViewMode }) {
  const {
    db,
    permissions,
    setActiveNav,
    setSelectedPartyId,
    openNayiEntry,
    updateAccountOpeningBalance,
    addLedgerAccount,
    markCommissionPaidOut,
    recentVoucherId,
    formatDisplayPKR,
    pushToast,
  } = useCRM();

  const today = getISODateOffset(0);
  const financials = useMemo(
    () => computeExecutiveFinancials(db, getISODateOffset(-30), today, today),
    [db, today]
  );

  const [editingAccId, setEditingAccId] = useState<string | null>(null);
  const [editOpeningVal, setEditOpeningVal] = useState('');
  const [showAddAcc, setShowAddAcc] = useState(false);
  const [newAccName, setNewAccName] = useState('');
  const [newAccType, setNewAccType] = useState<'Cash' | 'Bank'>(mode === 'bank-book' ? 'Bank' : 'Cash');
  const [newAccBank, setNewAccBank] = useState('');
  const [newAccNum, setNewAccNum] = useState('');
  const [newAccOpening, setNewAccOpening] = useState('0');
  const [selectedBookAccountId, setSelectedBookAccountId] = useState<string>('');

  const bookType = mode === 'cash-book' ? 'Cash' : mode === 'bank-book' ? 'Bank' : 'All';
  const bookRows = useMemo(
    () =>
      computeRoznamchaRows(db.ledgerAccounts || [], db.vouchers || [], {
        accountIdFilter: selectedBookAccountId || undefined,
        accountTypeFilter: bookType === 'All' ? 'All' : bookType,
      }),
    [db.ledgerAccounts, db.vouchers, selectedBookAccountId, bookType]
  );

  if (!permissions.accessFinancialReports) {
    return (
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-10 text-center max-w-lg mx-auto my-12">
        <Lock className="w-8 h-8 text-[#CAA733] mx-auto mb-3" />
        <h2 className="text-base font-semibold">Bahi Khata Access Restricted</h2>
        <p className="text-xs text-[#787570] mt-2">
          Switch to Managing Director or Sales Manager to view company ledgers, Cash/Bank books, and profit metrics.
        </p>
      </div>
    );
  }

  const handleSaveOpening = (accId: string) => {
    const val = Number(editOpeningVal);
    if (!Number.isFinite(val) || val < 0) {
      pushToast({ type: 'error', title: 'Enter a valid non-negative opening balance' });
      return;
    }
    updateAccountOpeningBalance(accId, Math.round(val));
    setEditingAccId(null);
  };

  const handleCreateAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAccName.trim()) return;
    addLedgerAccount({
      name: newAccName.trim(),
      type: newAccType,
      bankName: newAccType === 'Bank' ? newAccBank.trim() || 'Commercial Bank' : undefined,
      accountNumber: newAccType === 'Bank' ? newAccNum.trim() || 'XXXX-XXXX' : undefined,
      openingBalance: Math.max(0, Math.round(Number(newAccOpening) || 0)),
      openingDate: today,
      active: true,
    });
    setNewAccName('');
    setNewAccBank('');
    setNewAccNum('');
    setNewAccOpening('0');
    setShowAddAcc(false);
  };

  // RECEIVABLES (LENA HAI) & PAYABLES (DENA HAI)
  if (mode === 'receivables' || mode === 'payables') {
    const isRec = mode === 'receivables';
    const items = financials.partyLedgers
      .filter((p) => (isRec ? p.currentReceivable > 0 : p.currentPayable > 0))
      .sort((a, b) =>
        isRec ? b.currentReceivable - a.currentReceivable : b.currentPayable - a.currentPayable
      );
    const total = items.reduce((s, p) => s + (isRec ? p.currentReceivable : p.currentPayable), 0);

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold flex items-center gap-2">
              {isRec ? (
                <ArrowDownLeft className="w-5 h-5 text-emerald-600" />
              ) : (
                <ArrowUpRight className="w-5 h-5 text-rose-600" />
              )}
              {isRec ? 'Accounts Receivable — Lena Hai' : 'Accounts Payable — Dena Hai'}
            </h1>
            <p className="text-xs text-[#787570] mt-0.5">
              {isRec
                ? 'Money owed to Divine Properties by buyers, investors, and clients'
                : 'Money Divine Properties owes to dealers, sellers, vendors, and agents'}
            </p>
          </div>
          <button
            onClick={() => openNayiEntry({ type: isRec ? 'Lena Hai' : 'Dena Hai' })}
            className="px-4 py-2 rounded-xl bg-[#CAA733] text-[#111111] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5" /> {isRec ? '+ Add Lena Hai' : '+ Add Dena Hai'}
          </button>
        </div>

        <div className="rounded-2xl bg-[#111111] text-white border border-[#CAA733]/40 p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs text-[#CAA733]">
              {isRec ? 'Total Outstanding Receivables (Lena Hai)' : 'Total Outstanding Payables (Dena Hai)'}
            </div>
            <div className="text-2xl font-bold font-mono-num mt-1">{formatDisplayPKR(total, true)}</div>
          </div>
          <div className="text-xs text-[#D6D2C9]">
            {items.length} active party {isRec ? 'receivable' : 'payable'} accounts
          </div>
        </div>

        <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E8E4DA] dark:border-white/10 text-[11px] text-[#787570] uppercase bg-[#F8F7F4]/60 dark:bg-white/[0.02]">
                  <th className="py-3 px-4">Party</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4 text-right">{isRec ? 'Total Billed' : 'Total Due'}</th>
                  <th className="py-3 px-4 text-right">{isRec ? 'Collected' : 'Paid'}</th>
                  <th className="py-3 px-4 text-right">Remaining Balance</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E4DA] dark:divide-white/5">
                {items.map((row) => {
                  const rem = isRec ? row.currentReceivable : row.currentPayable;
                  return (
                    <tr key={row.party.id} className="hover:bg-[#F8F7F4] dark:hover:bg-white/[0.02]">
                      <td className="py-3 px-4">
                        <button
                          onClick={() => {
                            setSelectedPartyId(row.party.id);
                            setActiveNav('party-khata');
                          }}
                          className="font-bold text-left hover:text-[#A88624] dark:hover:text-[#CAA733] cursor-pointer"
                        >
                          {row.party.name}
                        </button>
                        <div className="text-[11px] text-[#787570]">{row.party.phone}</div>
                      </td>
                      <td className="py-3 px-4">{row.party.partyType}</td>
                      <td className="py-3 px-4 text-right font-mono-num">
                        {formatDisplayPKR(isRec ? row.totalReceivableAdded : row.totalPayableAdded, true)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num">
                        {formatDisplayPKR(isRec ? row.totalReceivableCollected : row.totalPayablePaid, true)}
                      </td>
                      <td className={`py-3 px-4 text-right font-mono-num font-bold ${isRec ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600'}`}>
                        {formatDisplayPKR(rem, true)}
                      </td>
                      <td className="py-3 px-4 text-right space-x-2">
                        <button
                          onClick={() =>
                            openNayiEntry({
                              type: isRec ? 'Paisa Mila' : 'Paisa Diya',
                              partyId: row.party.id,
                              amount: rem,
                              description: `${isRec ? 'Collection from' : 'Payment to'} ${row.party.name}`,
                            })
                          }
                          className="px-3 py-1.5 rounded-lg bg-[#CAA733] text-[#111111] font-semibold text-[11px] cursor-pointer"
                        >
                          {isRec ? 'Receive Payment' : 'Make Payment'}
                        </button>
                        <button
                          onClick={() => {
                            setSelectedPartyId(row.party.id);
                            setActiveNav('party-khata');
                          }}
                          className="px-2.5 py-1.5 rounded-lg border border-[#E8E4DA] dark:border-white/10 text-[11px] cursor-pointer"
                        >
                          Khata
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {items.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-[#787570]">
                      No pending {isRec ? 'receivables' : 'payables'} found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // CASH BOOK / BANK BOOK
  if (mode === 'cash-book' || mode === 'bank-book') {
    const isCash = mode === 'cash-book';
    const matchingAccounts = financials.accountBalances.filter((a) =>
      isCash ? a.account.type === 'Cash' : a.account.type === 'Bank'
    );
    const totalBal = matchingAccounts.reduce((s, a) => s + a.closingBalance, 0);

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold flex items-center gap-2">
              {isCash ? <Wallet className="w-5 h-5 text-[#CAA733]" /> : <Landmark className="w-5 h-5 text-[#CAA733]" />}
              {isCash ? 'Cash Book (Cash Accounts)' : 'Bank Book (Bank Accounts)'}
            </h1>
            <p className="text-xs text-[#787570] mt-0.5">
              Editable opening balances, account-to-account transfers, and chronological {isCash ? 'cash' : 'bank'} ledger
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setShowAddAcc(!showAddAcc)}
              className="px-3.5 py-2 rounded-xl border border-[#E8E4DA] dark:border-white/10 bg-white dark:bg-[#161618] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add {isCash ? 'Cash Box' : 'Bank Account'}
            </button>
            <button
              onClick={() => openNayiEntry({ type: isCash ? 'Cash to Bank' : 'Bank to Cash' })}
              className="px-3.5 py-2 rounded-xl border border-[#CAA733] text-[#A88624] dark:text-[#CAA733] text-xs font-semibold cursor-pointer"
            >
              {isCash ? 'Deposit Cash → Bank' : 'Withdraw Bank → Cash'}
            </button>
            <button
              onClick={() => openNayiEntry({ type: 'Paisa Mila', accountId: matchingAccounts[0]?.account.id })}
              className="px-4 py-2 rounded-xl bg-[#CAA733] text-[#111111] text-xs font-bold cursor-pointer"
            >
              + Nayi Entry
            </button>
          </div>
        </div>

        {showAddAcc && (
          <form onSubmit={handleCreateAccount} className="p-4 rounded-2xl bg-white dark:bg-[#161618] border border-[#CAA733]/40 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
            <input
              required
              value={newAccName}
              onChange={(e) => setNewAccName(e.target.value)}
              placeholder="Account Name (e.g. Alfalah Current)"
              className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
            />
            {newAccType === 'Bank' && (
              <>
                <input
                  value={newAccBank}
                  onChange={(e) => setNewAccBank(e.target.value)}
                  placeholder="Bank Name"
                  className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
                />
                <input
                  value={newAccNum}
                  onChange={(e) => setNewAccNum(e.target.value)}
                  placeholder="Account No."
                  className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
                />
              </>
            )}
            <div className="flex gap-2">
              <input
                type="number"
                value={newAccOpening}
                onChange={(e) => setNewAccOpening(e.target.value)}
                placeholder="Opening Balance"
                className="flex-1 px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 font-mono-num"
              />
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#CAA733] text-[#111111] font-bold cursor-pointer">
                Create
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-[#111111] text-white border border-[#CAA733]/45">
            <div className="text-xs text-[#CAA733]">Total {isCash ? 'Cash' : 'Bank'} Balance</div>
            <div className="text-2xl font-bold font-mono-num mt-1">{formatDisplayPKR(totalBal, true)}</div>
            <div className="text-[11px] text-[#D6D2C9] mt-1">{matchingAccounts.length} active accounts</div>
          </div>

          {matchingAccounts.map((acc) => (
            <div
              key={acc.account.id}
              onClick={() => setSelectedBookAccountId(selectedBookAccountId === acc.account.id ? '' : acc.account.id)}
              className={`p-5 rounded-2xl border transition-all cursor-pointer ${
                selectedBookAccountId === acc.account.id
                  ? 'bg-[#F2E7C2]/20 dark:bg-[#CAA733]/10 border-[#CAA733]'
                  : 'bg-white dark:bg-[#161618] border-[#E8E4DA] dark:border-white/10'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold">{acc.account.name}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingAccId(acc.account.id);
                    setEditOpeningVal(String(acc.openingBalance));
                  }}
                  className="text-[11px] text-[#A88624] dark:text-[#CAA733] flex items-center gap-1 cursor-pointer"
                >
                  <Edit3 className="w-3 h-3" /> Opening
                </button>
              </div>
              {acc.account.accountNumber && (
                <div className="text-[11px] text-[#787570] mt-0.5">{acc.account.bankName} · {acc.account.accountNumber}</div>
              )}
              <div className="text-xl font-bold font-mono-num mt-2">{formatDisplayPKR(acc.closingBalance, true)}</div>
              <div className="text-[11px] text-[#787570] mt-1 font-mono-num">
                In: {formatDisplayPKR(acc.totalIn)} · Out: {formatDisplayPKR(acc.totalOut)}
              </div>

              {editingAccId === acc.account.id && (
                <div onClick={(e) => e.stopPropagation()} className="mt-3 pt-3 border-t border-[#E8E4DA] dark:border-white/10 flex gap-2">
                  <input
                    type="number"
                    value={editOpeningVal}
                    onChange={(e) => setEditOpeningVal(e.target.value)}
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 text-xs font-mono-num"
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveOpening(acc.account.id)}
                    className="px-3 py-1.5 rounded-lg bg-[#CAA733] text-[#111111] text-xs font-bold cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Account Transaction Ledger */}
        <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl overflow-hidden">
          <div className="px-5 py-3 border-b border-[#E8E4DA] dark:border-white/10 flex items-center justify-between text-xs">
            <span className="font-semibold">
              {selectedBookAccountId
                ? `Filtered: ${db.ledgerAccounts.find((a) => a.id === selectedBookAccountId)?.name}`
                : `All ${isCash ? 'Cash' : 'Bank'} Entries`}
            </span>
            <span className="font-mono-num">
              Opening: {formatDisplayPKR(bookRows.openingBalance, true)} → Closing: <strong>{formatDisplayPKR(bookRows.closingBalance, true)}</strong>
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E8E4DA] dark:border-white/10 text-[11px] text-[#787570] uppercase bg-[#F8F7F4]/60 dark:bg-white/[0.02]">
                  <th className="py-3 px-4">Date / Voucher</th>
                  <th className="py-3 px-4">Type &amp; Party</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4 text-right">Money In</th>
                  <th className="py-3 px-4 text-right">Money Out</th>
                  <th className="py-3 px-4 text-right">Running Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E4DA] dark:divide-white/5">
                {[...bookRows.rows].reverse().map((row) => {
                  const isRecent = recentVoucherId === row.voucher.id;
                  return (
                  <tr
                    key={row.voucher.id}
                    className={`transition-colors duration-500 ${
                      isRecent
                        ? 'bg-[#CAA733]/15 dark:bg-[#CAA733]/20 ring-1 ring-inset ring-[#CAA733]/50'
                        : 'hover:bg-[#F8F7F4] dark:hover:bg-white/[0.02]'
                    }`}
                  >
                    <td className="py-3 px-4">
                      <div className="font-mono-num font-semibold">{row.voucher.voucherNo}</div>
                      <div className="text-[11px] text-[#787570]">{row.voucher.date}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold">{row.voucher.type}</div>
                      <div className="text-[11px] text-[#787570]">
                        {db.parties.find((p) => p.id === row.voucher.partyId)?.name || 'Office'}
                      </div>
                    </td>
                    <td className="py-3 px-4 max-w-xs truncate">{row.voucher.description}</td>
                    <td className="py-3 px-4 text-right font-mono-num font-bold text-emerald-700 dark:text-emerald-400">
                      {row.moneyIn !== 0 ? formatDisplayPKR(row.moneyIn, true) : '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-bold text-rose-600">
                      {row.moneyOut !== 0 ? formatDisplayPKR(row.moneyOut, true) : '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-bold">
                      {formatDisplayPKR(row.runningBalance, true)}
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

  // COMMISSION REGISTER
  if (mode === 'commission-register') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold flex items-center gap-2">
              <HandCoins className="w-5 h-5 text-[#CAA733]" /> Commission Register
            </h1>
            <p className="text-xs text-[#787570] mt-0.5">
              Earned, collected, agent split payouts, and pending commission receivables
            </p>
          </div>
          <button
            onClick={() => openNayiEntry({ type: 'Commission' })}
            className="px-4 py-2 rounded-xl bg-[#CAA733] text-[#111111] text-xs font-bold cursor-pointer"
          >
            + Record Commission Receipt
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10">
            <div className="text-xs text-[#787570]">Total Gross Commission Booked</div>
            <div className="text-xl font-bold font-mono-num mt-1">{formatDisplayPKR(financials.commissionEarnedGross, true)}</div>
          </div>
          <div className="p-4 rounded-2xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10">
            <div className="text-xs text-[#787570]">Collected into Cash / Bank</div>
            <div className="text-xl font-bold font-mono-num text-emerald-700 dark:text-emerald-400 mt-1">
              {formatDisplayPKR(financials.commissionCollected, true)}
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-[#111111] text-white border border-[#CAA733]/40">
            <div className="text-xs text-[#CAA733]">Pending Collection</div>
            <div className="text-xl font-bold font-mono-num mt-1">{formatDisplayPKR(financials.commissionPending, true)}</div>
          </div>
        </div>

        <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E8E4DA] dark:border-white/10 text-[11px] text-[#787570] uppercase bg-[#F8F7F4]/60 dark:bg-white/[0.02]">
                  <th className="py-3 px-4">Deal / Property</th>
                  <th className="py-3 px-4">Agent</th>
                  <th className="py-3 px-4 text-right">Gross Comm</th>
                  <th className="py-3 px-4 text-right">Agent Share</th>
                  <th className="py-3 px-4 text-right">Agency Net</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E4DA] dark:divide-white/5">
                {db.commissions.map((c) => {
                  const emp = db.employees.find((e) => e.id === c.agentId);
                  const prop = db.properties.find((p) => p.id === c.propertyId);
                  return (
                    <tr key={c.id} className="hover:bg-[#F8F7F4] dark:hover:bg-white/[0.02]">
                      <td className="py-3 px-4">
                        <div className="font-mono-num font-semibold">{c.dealId}</div>
                        <div className="text-[11px] text-[#787570]">{prop?.title || c.propertyId}</div>
                      </td>
                      <td className="py-3 px-4 font-semibold">{emp?.name || c.agentId}</td>
                      <td className="py-3 px-4 text-right font-mono-num">{formatDisplayPKR(c.grossCommission, true)}</td>
                      <td className="py-3 px-4 text-right font-mono-num">{formatDisplayPKR(c.agentCommission, true)}</td>
                      <td className="py-3 px-4 text-right font-mono-num font-bold text-[#A88624] dark:text-[#CAA733]">
                        {formatDisplayPKR(c.agencyNetShare, true)}
                      </td>
                      <td className="py-3 px-4 font-semibold">{c.status}</td>
                      <td className="py-3 px-4 text-right">
                        {c.agentPaidOut < c.agentCommission ? (
                          <button
                            onClick={() => markCommissionPaidOut(c.id)}
                            className="px-3 py-1 rounded-lg bg-[#CAA733] text-[#111111] font-semibold text-[11px] cursor-pointer"
                          >
                            Pay Agent
                          </button>
                        ) : (
                          <span className="text-[11px] text-emerald-600 font-semibold">Settled</span>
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

  // ADVANCE PAYMENTS (AGENT ADVANCES)
  if (mode === 'advance-payments') {
    const agentAdvances = db.employees
      .filter((e) => e.role !== 'Managing Director')
      .map((emp) => {
        const vouchers = (db.vouchers || []).filter(
          (v) => v.status !== 'Draft' && v.employeeId === emp.id && v.agentAdvanceDelta !== 0
        );
        const outstanding = Math.max(
          0,
          vouchers.reduce((s, v) => s + v.agentAdvanceDelta, 0)
        );
        const partyId = db.parties.find((p) => p.linkedEmployeeId === emp.id)?.id;
        return { emp, outstanding, count: vouchers.length, partyId };
      });

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-[#CAA733]" /> Agent Advances &amp; Recoveries
            </h1>
            <p className="text-xs text-[#787570] mt-0.5">
              Staff advances are tracked separately from earned commissions until recovered or adjusted
            </p>
          </div>
          <button
            onClick={() => openNayiEntry({ type: 'Agent Advance' })}
            className="px-4 py-2 rounded-xl bg-[#CAA733] text-[#111111] text-xs font-bold cursor-pointer"
          >
            + Issue Agent Advance
          </button>
        </div>

        <div className="rounded-2xl bg-[#111111] text-white border border-[#CAA733]/40 p-5">
          <div className="text-xs text-[#CAA733]">Total Outstanding Agent Advances</div>
          <div className="text-2xl font-bold font-mono-num mt-1">
            {formatDisplayPKR(financials.totalAgentAdvancesOutstanding, true)}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {agentAdvances.map((item) => (
            <div
              key={item.emp.id}
              className="p-5 rounded-2xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 space-y-3"
            >
              <div>
                <div className="text-sm font-bold">{item.emp.name}</div>
                <div className="text-xs text-[#787570]">{item.emp.designation}</div>
              </div>
              <div className="pt-2 border-t border-[#E8E4DA] dark:border-white/10 flex items-center justify-between text-xs">
                <span className="text-[#787570]">Advance Balance</span>
                <span className={`font-mono-num font-bold text-base ${item.outstanding > 0 ? 'text-[#A88624] dark:text-[#CAA733]' : 'text-emerald-600'}`}>
                  {formatDisplayPKR(item.outstanding, true)}
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() =>
                    openNayiEntry({
                      type: 'Agent Advance',
                      partyId: item.partyId,
                      description: `Advance issued to ${item.emp.name}`,
                    })
                  }
                  className="flex-1 py-2 rounded-xl bg-[#CAA733] text-[#111111] text-xs font-bold cursor-pointer"
                >
                  Give Advance
                </button>
                {item.partyId && (
                  <button
                    onClick={() => {
                      setSelectedPartyId(item.partyId!);
                      setActiveNav('party-khata');
                    }}
                    className="px-3 py-2 rounded-xl border border-[#E8E4DA] dark:border-white/10 text-xs font-medium cursor-pointer"
                  >
                    Khata
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // DEFAULT: FINANCIAL OVERVIEW (BAHI-OVERVIEW)
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#CAA733]" /> Hisaab Kitaab — Financial Overview
          </h1>
          <p className="text-xs text-[#787570] mt-0.5">
            Complete digital Bahi Khata summary: Cash, Bank, Client Amanat, Receivables, Payables &amp; Net Profit
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActiveNav('roznamcha')}
            className="px-3.5 py-2 rounded-xl border border-[#E8E4DA] dark:border-white/10 bg-white dark:bg-[#161618] text-xs font-semibold cursor-pointer"
          >
            Open Roznamcha
          </button>
          <button
            onClick={() => openNayiEntry()}
            className="px-4 py-2 rounded-xl bg-[#CAA733] text-[#111111] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5" /> + Nayi Entry
          </button>
        </div>
      </div>

      {/* Physical Funds vs Amanat vs Spendable Agency Funds */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-[#111111] text-white border border-[#CAA733]/40">
          <div className="text-xs text-[#CAA733]">Total Physical Cash + Bank Funds</div>
          <div className="text-2xl font-bold font-mono-num mt-1">{formatDisplayPKR(financials.totalFunds, true)}</div>
          <div className="text-[11px] text-[#D6D2C9] mt-1 font-mono-num">
            Cash: {formatDisplayPKR(financials.totalCashAvailable)} · Bank: {formatDisplayPKR(financials.totalBankBalance)}
          </div>
        </div>
        <div className="p-5 rounded-2xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10">
          <div className="text-xs text-[#787570] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#CAA733]" /> Client Funds Held (Amanat)
          </div>
          <div className="text-2xl font-bold font-mono-num mt-1 text-[#A88624] dark:text-[#CAA733]">
            {formatDisplayPKR(financials.clientFundsHeldAmanat, true)}
          </div>
          <div className="text-[11px] text-[#787570] mt-1">
            Held on behalf of sellers/clients — never counted as profit
          </div>
        </div>
        <div className="p-5 rounded-2xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10">
          <div className="text-xs text-[#787570]">Spendable Agency Funds</div>
          <div className="text-2xl font-bold font-mono-num mt-1 text-emerald-700 dark:text-emerald-400">
            {formatDisplayPKR(financials.spendableAgencyFunds, true)}
          </div>
          <div className="text-[11px] text-[#787570] mt-1">
            Net Agency Profit (All-Time): {formatDisplayPKR(financials.netBusinessProfitAllTime)}
          </div>
        </div>
      </div>

      {/* Quick Module Launchers */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
        {[
          { label: 'Roznamcha (Register)', nav: 'roznamcha' as const, sub: `${db.vouchers.length} vouchers` },
          { label: 'Party Khata', nav: 'party-khata' as const, sub: `${db.parties.length} parties` },
          { label: 'Lena Hai (Receivable)', nav: 'receivables' as const, sub: formatDisplayPKR(financials.totalReceivablesLenaHai) },
          { label: 'Dena Hai (Payable)', nav: 'payables' as const, sub: formatDisplayPKR(financials.totalPayablesDenaHai) },
          { label: 'Daily Cash Closing', nav: 'daily-closing' as const, sub: `${db.dailyClosings.length} closings` },
        ].map((card) => (
          <button
            key={card.label}
            onClick={() => setActiveNav(card.nav)}
            className="p-4 rounded-2xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 hover:border-[#CAA733] text-left cursor-pointer"
          >
            <div className="font-bold">{card.label}</div>
            <div className="text-[11px] text-[#A88624] dark:text-[#CAA733] font-mono-num mt-1">{card.sub}</div>
          </button>
        ))}
      </div>

      {/* Recent Amanat Releases & Balances */}
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold">Cash &amp; Bank Accounts Snapshot</h2>
          <button
            onClick={() => setActiveNav('cash-book')}
            className="text-xs text-[#A88624] dark:text-[#CAA733] hover:underline cursor-pointer"
          >
            Manage Accounts →
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {financials.accountBalances.map((acc) => (
            <div key={acc.account.id} className="p-3.5 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10">
              <div className="text-[11px] text-[#787570]">{acc.account.type}</div>
              <div className="font-bold mt-0.5">{acc.account.name}</div>
              <div className="text-base font-bold font-mono-num mt-1.5">{formatDisplayPKR(acc.closingBalance, true)}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
