import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Building2,
  Check,
  CheckCircle2,
  FileText,
  HandCoins,
  Landmark,
  Loader2,
  PiggyBank,
  Plus,
  Printer,
  Receipt,
  ShieldCheck,
  UserPlus,
  Wallet,
  X,
} from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import {
  LedgerPaymentMethod,
  LedgerVoucher,
  PartyType,
  VoucherType,
} from '../../types/crm';
import { computeAccountBalances, computePartyLedgers } from '../../utils/accountingEngine';
import { formatExactPKR, getISODateOffset, parsePKRInput } from '../../utils/currency';
import { BrandLogo } from '../brand/BrandLogo';

interface EntryTypeOption {
  type: VoucherType;
  label: string;
  romanUrdu: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: 'in' | 'out' | 'ledger' | 'transfer';
}

const ENTRY_TYPE_OPTIONS: EntryTypeOption[] = [
  { type: 'Paisa Mila', label: 'Paisa Mila', romanUrdu: 'Money Received', icon: ArrowDownLeft, tone: 'in' },
  { type: 'Paisa Diya', label: 'Paisa Diya', romanUrdu: 'Money Paid', icon: ArrowUpRight, tone: 'out' },
  { type: 'Lena Hai', label: 'Lena Hai', romanUrdu: 'Receivable Due', icon: FileText, tone: 'ledger' },
  { type: 'Dena Hai', label: 'Dena Hai', romanUrdu: 'Payable Due', icon: Receipt, tone: 'ledger' },
  { type: 'Kharcha', label: 'Kharcha', romanUrdu: 'Office Expense', icon: Wallet, tone: 'out' },
  { type: 'Token Received', label: 'Token Received', romanUrdu: 'Bayana / Amanat', icon: ShieldCheck, tone: 'in' },
  { type: 'Investment', label: 'Investment', romanUrdu: 'Investor Capital', icon: PiggyBank, tone: 'in' },
  { type: 'Commission', label: 'Commission', romanUrdu: 'Commission Mila', icon: HandCoins, tone: 'in' },
  { type: 'Cash to Bank', label: 'Cash to Bank', romanUrdu: 'Bank Deposit', icon: Landmark, tone: 'transfer' },
  { type: 'Bank to Cash', label: 'Bank to Cash', romanUrdu: 'Cash Withdrawal', icon: ArrowLeftRight, tone: 'transfer' },
  { type: 'Agent Advance', label: 'Agent Advance', romanUrdu: 'Staff Advance', icon: Building2, tone: 'out' },
  { type: 'Seller Amanat Release', label: 'Amanat Release', romanUrdu: 'Pay Seller Held', icon: CheckCircle2, tone: 'out' },
  { type: 'Direct Buyer-Seller', label: 'Direct Pay', romanUrdu: 'No Agency Cash', icon: ArrowLeftRight, tone: 'ledger' },
];

export function NayiEntryDrawer() {
  const {
    db,
    nayiEntryOpen,
    nayiEntryPrefill,
    closeNayiEntry,
    postVoucher,
    upsertParty,
    formatDisplayPKR,
    pushToast,
  } = useCRM();

  const [type, setType] = useState<VoucherType>('Paisa Mila');
  const [amountInput, setAmountInput] = useState('');
  const [date, setDate] = useState(getISODateOffset(0));
  const [paymentMethod, setPaymentMethod] = useState<LedgerPaymentMethod>('Cash');
  const [accountId, setAccountId] = useState('ACC-CASH-OFFICE');
  const [toAccountId, setToAccountId] = useState('ACC-BANK-MEEZAN');
  const [partySearch, setPartySearch] = useState('');
  const [partyId, setPartyId] = useState('');
  const [propertyId, setPropertyId] = useState('');
  const [expenseCategory, setExpenseCategory] = useState('Fuel');
  const [notebookPageRef, setNotebookPageRef] = useState('');
  const [isHistorical, setIsHistorical] = useState(false);
  const [saveAsDraft, setSaveAsDraft] = useState(false);
  const [heldAsAmanat, setHeldAsAmanat] = useState(true);
  const [reducesReceivable, setReducesReceivable] = useState(true);
  const [agentEmployeeId, setAgentEmployeeId] = useState('EMP-03');
  const [agentSplitPct, setAgentSplitPct] = useState(40);
  const [description, setDescription] = useState('');
  const [submissionKey, setSubmissionKey] = useState(() => `SUB-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);

  // Inline Quick New Party form
  const [newPartyOpen, setNewPartyOpen] = useState(false);
  const [newPartyName, setNewPartyName] = useState('');
  const [newPartyType, setNewPartyType] = useState<PartyType>('Buyer');
  const [newPartyPhone, setNewPartyPhone] = useState('');
  const newPartyInputRef = useRef<HTMLInputElement>(null);

  // Signature save feedback & receipt preview
  const [savePhase, setSavePhase] = useState<'idle' | 'processing' | 'done'>('idle');
  const [savedVoucher, setSavedVoucher] = useState<LedgerVoucher | null>(null);

  useEffect(() => {
    if (!nayiEntryOpen) return;
    setSavedVoucher(null);
    setSavePhase('idle');
    setSubmissionKey(`SUB-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
    if (nayiEntryPrefill?.initialMode === 'new-party') {
      setNewPartyOpen(true);
      window.setTimeout(() => newPartyInputRef.current?.focus(), 140);
    } else {
      setNewPartyOpen(false);
    }
    if (nayiEntryPrefill) {
      if (nayiEntryPrefill.type) setType(nayiEntryPrefill.type);
      if (nayiEntryPrefill.partyId) setPartyId(nayiEntryPrefill.partyId);
      if (nayiEntryPrefill.propertyId) setPropertyId(nayiEntryPrefill.propertyId);
      if (nayiEntryPrefill.accountId) setAccountId(nayiEntryPrefill.accountId);
      if (nayiEntryPrefill.amount) setAmountInput(String(nayiEntryPrefill.amount));
      if (nayiEntryPrefill.description) setDescription(nayiEntryPrefill.description);
      if (nayiEntryPrefill.expenseCategory) setExpenseCategory(nayiEntryPrefill.expenseCategory);
    }
  }, [nayiEntryOpen, nayiEntryPrefill]);

  // Adjust smart defaults when voucher type changes
  useEffect(() => {
    const firstCash = db.ledgerAccounts.find((a) => a.type === 'Cash')?.id || 'ACC-CASH-OFFICE';
    const firstBank = db.ledgerAccounts.find((a) => a.type === 'Bank')?.id || 'ACC-BANK-MEEZAN';

    if (type === 'Cash to Bank') {
      setAccountId(firstCash);
      setToAccountId(firstBank);
      setPaymentMethod('Cash');
    } else if (type === 'Bank to Cash') {
      setAccountId(firstBank);
      setToAccountId(firstCash);
      setPaymentMethod('Bank Transfer');
    } else if (type === 'Lena Hai' || type === 'Dena Hai') {
      setPaymentMethod('Journal');
    } else if (type === 'Direct Buyer-Seller') {
      setPaymentMethod('Direct Settlement');
    } else if (paymentMethod === 'Journal' || paymentMethod === 'Direct Settlement') {
      setPaymentMethod('Cash');
      setAccountId(firstCash);
    }
  }, [type, db.ledgerAccounts]);

  const parsedAmount = useMemo(() => parsePKRInput(amountInput), [amountInput]);
  const accountBalances = useMemo(
    () => computeAccountBalances(db.ledgerAccounts || [], db.vouchers || []),
    [db.ledgerAccounts, db.vouchers]
  );
  const partyLedgers = useMemo(
    () => computePartyLedgers(db.parties || [], db.vouchers || []),
    [db.parties, db.vouchers]
  );

  const filteredParties = useMemo(() => {
    const q = partySearch.trim().toLowerCase();
    const list = db.parties || [];
    if (!q) return list.slice(0, 40);
    return list.filter(
      (p) => p.name.toLowerCase().includes(q) || p.partyType.toLowerCase().includes(q) || p.phone.includes(q)
    );
  }, [db.parties, partySearch]);

  const selectedAccBalance = accountBalances.find((a) => a.account.id === accountId);
  const selectedPartyLedger = partyLedgers.find((p) => p.party.id === partyId);

  const isNonCashType = type === 'Lena Hai' || type === 'Dena Hai' || type === 'Direct Buyer-Seller';
  const isTransferType = type === 'Cash to Bank' || type === 'Bank to Cash';

  // Live Balance Preview
  const preview = useMemo(() => {
    const amt = parsedAmount.valid ? parsedAmount.value : 0;
    const prevAcc = selectedAccBalance?.closingBalance ?? 0;
    let nextAcc = prevAcc;
    if (!saveAsDraft && !isNonCashType) {
      if (
        type === 'Paisa Mila' ||
        type === 'Token Received' ||
        type === 'Investment' ||
        type === 'Commission'
      ) {
        nextAcc = prevAcc + amt;
      } else if (
        type === 'Paisa Diya' ||
        type === 'Kharcha' ||
        type === 'Agent Advance' ||
        type === 'Seller Amanat Release' ||
        type === 'Cash to Bank' ||
        type === 'Bank to Cash'
      ) {
        nextAcc = prevAcc - amt;
      }
    }

    const prevPartyNet = selectedPartyLedger
      ? selectedPartyLedger.currentReceivable - selectedPartyLedger.currentPayable
      : 0;
    let nextPartyNet = prevPartyNet;
    if (!saveAsDraft && selectedPartyLedger) {
      if (type === 'Lena Hai') nextPartyNet = prevPartyNet + amt;
      else if (type === 'Paisa Mila' && reducesReceivable) nextPartyNet = prevPartyNet - amt;
      else if (type === 'Direct Buyer-Seller') nextPartyNet = prevPartyNet - amt;
      else if (type === 'Dena Hai') nextPartyNet = prevPartyNet - amt;
      else if (type === 'Paisa Diya') nextPartyNet = prevPartyNet + amt;
    }

    return { amt, prevAcc, nextAcc, prevPartyNet, nextPartyNet };
  }, [parsedAmount, selectedAccBalance, selectedPartyLedger, saveAsDraft, isNonCashType, type, reducesReceivable]);

  const handleQuickCreateParty = () => {
    if (!newPartyName.trim()) {
      pushToast({ type: 'error', title: 'Enter party name' });
      return;
    }
    const created = upsertParty({
      name: newPartyName.trim(),
      partyType: newPartyType,
      phone: newPartyPhone.trim() || '+92 300 0000000',
      openingReceivable: 0,
      openingPayable: 0,
    });
    setPartyId(created.id);
    setNewPartyName('');
    setNewPartyPhone('');
    setNewPartyOpen(false);
  };

  const resetForAnother = () => {
    setAmountInput('');
    setDescription('');
    setNotebookPageRef('');
    setSavedVoucher(null);
    setSavePhase('idle');
    setSubmissionKey(`SUB-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  };

  const handleSave = (addAnother: boolean) => {
    if (savePhase !== 'idle') return;
    if (!parsedAmount.valid || parsedAmount.value <= 0) {
      pushToast({ type: 'error', title: 'Enter a valid PKR amount (e.g. 500000 or 5 lakh)' });
      return;
    }

    const agentParty = db.parties.find((p) => p.linkedEmployeeId === agentEmployeeId);
    const agentShareAmount =
      type === 'Commission' && agentSplitPct > 0
        ? Math.round((parsedAmount.value * agentSplitPct) / 100)
        : 0;

    const autoDesc =
      description.trim() ||
      `${type}${selectedPartyLedger ? ` — ${selectedPartyLedger.party.name}` : ''}${
        type === 'Kharcha' ? ` (${expenseCategory})` : ''
      }`;

    setSavePhase('processing');

    window.setTimeout(() => {
      const res = postVoucher({
        date,
        type,
        amount: parsedAmount.value,
        paymentMethod: isNonCashType ? (type === 'Direct Buyer-Seller' ? 'Direct Settlement' : 'Journal') : paymentMethod,
        accountId: isNonCashType ? undefined : accountId,
        toAccountId: isTransferType ? toAccountId : undefined,
        partyId: isTransferType || type === 'Kharcha' ? undefined : partyId || undefined,
        counterPartyId: type === 'Commission' && agentShareAmount > 0 ? agentParty?.id : undefined,
        employeeId: type === 'Commission' || type === 'Agent Advance' ? agentEmployeeId : undefined,
        propertyId: propertyId || undefined,
        expenseCategory: type === 'Kharcha' ? expenseCategory : undefined,
        notebookPageRef: notebookPageRef.trim() || undefined,
        isHistorical,
        status: saveAsDraft ? 'Draft' : 'Posted',
        heldAsAmanat: type === 'Token Received' ? heldAsAmanat : false,
        reducesReceivable: type === 'Paisa Mila' || type === 'Direct Buyer-Seller' || type === 'Token Received' ? reducesReceivable : false,
        agentShareAmount,
        submissionKey,
        description: autoDesc,
      });

      if (!res.ok) {
        setSavePhase('idle');
        pushToast({ type: 'error', title: res.error || 'Could not save entry' });
        return;
      }

      setSavePhase('done');
      window.setTimeout(() => {
        if (addAnother) {
          resetForAnother();
        } else if (res.voucher) {
          setSavedVoucher(res.voucher);
          setSavePhase('idle');
        }
      }, 280);
    }, 150);
  };

  return (
    <AnimatePresence>
      {nayiEntryOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeNayiEntry}
            className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-2xl bg-white dark:bg-[#141416] border-l border-[#E8E4DA] dark:border-white/10 h-full flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="px-6 py-4 bg-[#111111] text-white border-b border-[#CAA733]/35 flex items-center justify-between shrink-0 no-print">
              <div>
                <div className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#CAA733]">
                  Hisaab Kitaab · Quick Ledger Entry
                </div>
                <h2 className="font-display text-xl font-bold text-[#F2E7C2] mt-0.5">
                  + Nayi Entry
                </h2>
              </div>
              <button
                onClick={closeNayiEntry}
                className="p-2 rounded-xl text-[#787570] hover:text-white hover:bg-white/10 cursor-pointer"
                aria-label="Close Nayi Entry"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {savedVoucher ? (
              /* Receipt & Confirmation Screen */
              <div className="flex-1 overflow-y-auto p-6 space-y-5">
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex items-center gap-3 no-print">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div>
                    <div className="text-sm font-bold">
                      {savedVoucher.status === 'Draft' ? 'Saved as Draft' : 'Entry Recorded Successfully'}
                    </div>
                    <div className="text-xs text-[#787570]">
                      Voucher {savedVoucher.voucherNo} has been written to Digital Bahi Khata.
                    </div>
                  </div>
                </div>

                {/* Printable Branded Receipt */}
                <div className="rounded-2xl border border-[#CAA733]/50 bg-white text-[#111111] p-6 space-y-4">
                  <div className="flex items-start justify-between border-b border-[#E8E4DA] pb-4">
                    <BrandLogo size="sm" />
                    <div className="text-right text-xs">
                      <div className="font-bold tracking-wider text-[#A88624]">PAYMENT / LEDGER RECEIPT</div>
                      <div className="font-mono-num font-bold text-sm mt-0.5">{savedVoucher.voucherNo}</div>
                      <div className="text-[#787570]">{savedVoucher.date}</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <div className="text-[#787570]">Entry Type</div>
                      <div className="font-bold">{savedVoucher.type}</div>
                    </div>
                    <div>
                      <div className="text-[#787570]">Method</div>
                      <div className="font-bold">{savedVoucher.paymentMethod}</div>
                    </div>
                    <div>
                      <div className="text-[#787570]">Party / Name</div>
                      <div className="font-bold">
                        {db.parties.find((p) => p.id === savedVoucher.partyId)?.name || 'Office / General'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#787570]">Amount</div>
                      <div className="font-mono-num font-bold text-base text-[#111111]">
                        {formatExactPKR(savedVoucher.amount)}
                      </div>
                    </div>
                    <div className="col-span-2">
                      <div className="text-[#787570]">Narration</div>
                      <div className="font-medium mt-0.5">{savedVoucher.description}</div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#E8E4DA] flex items-center justify-between text-[11px] text-[#787570]">
                    <span>Recorded by: {savedVoucher.createdBy}</span>
                    <span>Demonstration Record · Plaza #10, Sector J, DHA Phase 2, Islamabad</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2.5 no-print">
                  <button
                    onClick={() => window.print()}
                    className="px-4 py-2 rounded-xl border border-[#E8E4DA] dark:border-white/15 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print Receipt
                  </button>
                  <button
                    onClick={resetForAnother}
                    className="px-4 py-2 rounded-xl bg-[#CAA733] text-[#111111] text-xs font-bold cursor-pointer"
                  >
                    + Add Another Entry
                  </button>
                  <button
                    onClick={closeNayiEntry}
                    className="px-4 py-2 rounded-xl bg-[#111111] text-white text-xs font-semibold cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              /* Entry Form */
              <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
                {/* 1. Large Clear Transaction Option Cards */}
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#787570] mb-2">
                    1. Select Entry Type (Transaction Kis Qisam Ki Hai?)
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {ENTRY_TYPE_OPTIONS.map((opt) => {
                      const Icon = opt.icon;
                      const active = type === opt.type;
                      return (
                        <button
                          key={opt.type}
                          type="button"
                          onClick={() => setType(opt.type)}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                            active
                              ? 'bg-[#111111] text-white border-[#CAA733] shadow-sm'
                              : 'bg-[#F8F7F4] dark:bg-white/[0.04] border-[#E8E4DA] dark:border-white/10 hover:border-[#CAA733]/60'
                          }`}
                        >
                          <div
                            className={`p-1.5 rounded-lg shrink-0 ${
                              active
                                ? 'bg-[#CAA733] text-[#111111]'
                                : opt.tone === 'in'
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                : opt.tone === 'out'
                                ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                                : 'bg-[#CAA733]/15 text-[#A88624] dark:text-[#CAA733]'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">{opt.label}</div>
                            <div className={`text-[10px] truncate ${active ? 'text-[#CAA733]' : 'text-[#787570]'}`}>
                              {opt.romanUrdu}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Amount (Supports 5 lakh / 1.5 crore) + Date */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-[#787570] mb-1">
                      2. Amount — PKR (Type e.g. 500000, 5 lakh, 1.5 crore)
                    </label>
                    <input
                      type="text"
                      value={amountInput}
                      onChange={(e) => setAmountInput(e.target.value)}
                      placeholder="e.g. 5 lakh or 250000"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 font-mono-num text-sm font-bold focus:outline-none focus:border-[#CAA733]"
                    />
                    <div className="mt-1 text-[11px] font-mono-num">
                      {amountInput.trim() ? (
                        parsedAmount.valid ? (
                          <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                            Parsed: {formatExactPKR(parsedAmount.value)}
                          </span>
                        ) : (
                          <span className="text-rose-600">Enter a positive PKR amount or lakh/crore value</span>
                        )
                      ) : (
                        <span className="text-[#787570]">Supports digits, lakh, lac, crore, k</span>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#787570] mb-1">Date</label>
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 text-xs font-medium"
                    />
                  </div>
                </div>

                {/* 3. Account & Payment Method (or Non-Cash Explanation) */}
                {isNonCashType ? (
                  <div className="p-3.5 rounded-xl bg-[#F2E7C2]/25 dark:bg-[#CAA733]/10 border border-[#CAA733]/40 text-xs">
                    <div className="font-semibold text-[#A88624] dark:text-[#CAA733]">
                      {type === 'Direct Buyer-Seller'
                        ? 'Direct Settlement — No Agency Cash / Bank Movement'
                        : 'Accrual Entry — No Immediate Cash / Bank Movement'}
                    </div>
                    <p className="text-[#787570] dark:text-[#D6D2C9] mt-0.5">
                      {type === 'Lena Hai'
                        ? 'Records money owed to Divine Properties without changing Cash or Bank balances until collected.'
                        : type === 'Dena Hai'
                        ? 'Records an obligation owed by Divine Properties without deducting Cash or Bank until paid.'
                        : 'Updates buyer settlement balance directly without inflating agency Cash or Bank funds.'}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#787570] mb-1">
                        {isTransferType ? 'From Account (Source)' : 'Cash / Bank Account'}
                      </label>
                      <select
                        value={accountId}
                        onChange={(e) => {
                          const acc = db.ledgerAccounts.find((a) => a.id === e.target.value);
                          setAccountId(e.target.value);
                          if (acc) {
                            setPaymentMethod(acc.type === 'Cash' ? 'Cash' : 'Bank Transfer');
                          }
                        }}
                        className="w-full px-3 py-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 font-medium"
                      >
                        {db.ledgerAccounts.map((acc) => {
                          const bal = accountBalances.find((b) => b.account.id === acc.id)?.closingBalance ?? acc.openingBalance;
                          return (
                            <option key={acc.id} value={acc.id}>
                              {acc.name} ({formatDisplayPKR(bal)})
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    {isTransferType ? (
                      <div>
                        <label className="block text-[11px] font-semibold text-[#787570] mb-1">
                          To Account (Destination)
                        </label>
                        <select
                          value={toAccountId}
                          onChange={(e) => setToAccountId(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 font-medium"
                        >
                          {db.ledgerAccounts.map((acc) => (
                            <option key={acc.id} value={acc.id}>
                              {acc.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div>
                        <label className="block text-[11px] font-semibold text-[#787570] mb-1">
                          Payment Method
                        </label>
                        <select
                          value={paymentMethod}
                          onChange={(e) => setPaymentMethod(e.target.value as LedgerPaymentMethod)}
                          className="w-full px-3 py-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 font-medium"
                        >
                          <option value="Cash">Cash</option>
                          <option value="Bank Transfer">Bank Transfer (IBFT / Online)</option>
                          <option value="Cheque">Cheque</option>
                          <option value="Pay Order">Pay Order</option>
                        </select>
                      </div>
                    )}
                  </div>
                )}

                {/* 4. Conditional Fields by Type */}
                {type === 'Kharcha' && (
                  <div className="text-xs">
                    <label className="block text-[11px] font-semibold text-[#787570] mb-1">
                      Expense Category (No Customer/Property Required)
                    </label>
                    <select
                      value={expenseCategory}
                      onChange={(e) => setExpenseCategory(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 font-medium"
                    >
                      {(db.settings.expenseCategories || []).map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {type === 'Commission' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs p-3.5 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#787570] mb-1">
                        Attributed Sales Agent
                      </label>
                      <select
                        value={agentEmployeeId}
                        onChange={(e) => setAgentEmployeeId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
                      >
                        {db.employees.map((e) => (
                          <option key={e.id} value={e.id}>
                            {e.name} ({e.role})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#787570] mb-1">
                        Agent Commission Share (%)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={agentSplitPct}
                        onChange={(e) => setAgentSplitPct(Math.min(100, Math.max(0, Number(e.target.value))))}
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 font-mono-num"
                      />
                    </div>
                  </div>
                )}

                {type === 'Agent Advance' && (
                  <div className="text-xs">
                    <label className="block text-[11px] font-semibold text-[#787570] mb-1">
                      Employee / Sales Agent
                    </label>
                    <select
                      value={agentEmployeeId}
                      onChange={(e) => {
                        setAgentEmployeeId(e.target.value);
                        const linkedParty = db.parties.find((p) => p.linkedEmployeeId === e.target.value);
                        if (linkedParty) setPartyId(linkedParty.id);
                      }}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
                    >
                      {db.employees.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.name} — {e.designation}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* 5. Party Search + Inline Quick Party Creation */}
                {!isTransferType && type !== 'Kharcha' && (
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-semibold text-[#787570]">
                        Party / Person (Buyer, Seller, Investor, Dealer, Staff)
                      </label>
                      <button
                        type="button"
                        onClick={() => setNewPartyOpen(!newPartyOpen)}
                        className="text-[11px] font-semibold text-[#A88624] dark:text-[#CAA733] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <UserPlus className="w-3 h-3" /> {newPartyOpen ? 'Cancel' : '+ New Party'}
                      </button>
                    </div>

                    {newPartyOpen && (
                      <div className="p-3 rounded-xl bg-[#F2E7C2]/20 dark:bg-[#CAA733]/10 border border-[#CAA733]/40 grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          ref={newPartyInputRef}
                          value={newPartyName}
                          onChange={(e) => setNewPartyName(e.target.value)}
                          placeholder="Full Name"
                          className="px-2.5 py-2 rounded-lg bg-white dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
                        />
                        <select
                          value={newPartyType}
                          onChange={(e) => setNewPartyType(e.target.value as PartyType)}
                          className="px-2.5 py-2 rounded-lg bg-white dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
                        >
                          {(['Buyer', 'Seller', 'Investor', 'Dealer', 'Partner', 'Vendor', 'Employee', 'Owner'] as PartyType[]).map((pt) => (
                            <option key={pt} value={pt}>{pt}</option>
                          ))}
                        </select>
                        <div className="flex gap-1.5">
                          <input
                            value={newPartyPhone}
                            onChange={(e) => setNewPartyPhone(e.target.value)}
                            placeholder="Phone"
                            className="flex-1 min-w-0 px-2.5 py-2 rounded-lg bg-white dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
                          />
                          <button
                            type="button"
                            onClick={handleQuickCreateParty}
                            className="px-3 py-2 rounded-lg bg-[#CAA733] text-[#111111] font-bold cursor-pointer"
                          >
                            Add
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        value={partySearch}
                        onChange={(e) => setPartySearch(e.target.value)}
                        placeholder="Quick search party name..."
                        className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
                      />
                      <select
                        value={partyId}
                        onChange={(e) => setPartyId(e.target.value)}
                        className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 font-medium"
                      >
                        <option value="">-- Optional / General --</option>
                        {filteredParties.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.partyType})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {/* Checkboxes for Token Amanat / Receivable Settlement */}
                {type === 'Token Received' && (
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={heldAsAmanat}
                      onChange={(e) => setHeldAsAmanat(e.target.checked)}
                      className="w-4 h-4 accent-[#CAA733]"
                    />
                    <span>Hold Token as Seller Amanat (Client Funds Held — excluded from Agency Profit)</span>
                  </label>
                )}
                {type === 'Paisa Mila' && partyId && (
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={reducesReceivable}
                      onChange={(e) => setReducesReceivable(e.target.checked)}
                      className="w-4 h-4 accent-[#CAA733]"
                    />
                    <span>Deduct from Party&apos;s Receivable (Lena Hai) Balance</span>
                  </label>
                )}

                {/* 6. Optional Property, Notebook Reference & Narration */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#787570] mb-1">
                      Optional Linked Property
                    </label>
                    <select
                      value={propertyId}
                      onChange={(e) => setPropertyId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
                    >
                      <option value="">None (General Office / Party Entry)</option>
                      {db.properties.slice(0, 35).map((pr) => (
                        <option key={pr.id} value={pr.id}>
                          {pr.id} · {pr.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#787570] mb-1">
                      Notebook Page Reference (Optional)
                    </label>
                    <input
                      value={notebookPageRef}
                      onChange={(e) => setNotebookPageRef(e.target.value)}
                      placeholder="e.g. NB-2026-P42"
                      className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
                    />
                  </div>
                </div>

                <div className="text-xs">
                  <label className="block text-[11px] font-semibold text-[#787570] mb-1">
                    Description / Narration
                  </label>
                  <input
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Short note in English or Roman Urdu..."
                    className="w-full px-3 py-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-5 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isHistorical}
                      onChange={(e) => setIsHistorical(e.target.checked)}
                      className="w-4 h-4 accent-[#CAA733]"
                    />
                    <span>Historical Notebook Entry</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={saveAsDraft}
                      onChange={(e) => setSaveAsDraft(e.target.checked)}
                      className="w-4 h-4 accent-[#CAA733]"
                    />
                    <span>Save as Draft (No balance impact until posted)</span>
                  </label>
                </div>

                {/* 7. Live Balance Preview Panel */}
                <div className="rounded-2xl bg-[#111111] text-white border border-[#CAA733]/40 p-4 space-y-2.5 text-xs">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#CAA733]">
                    Live Balance Preview
                  </div>
                  {!isNonCashType && selectedAccBalance && (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[#D6D2C9]">{selectedAccBalance.account.name}</span>
                      <div className="font-mono-num flex items-center gap-2">
                        <span className="text-[#787570]">{formatDisplayPKR(preview.prevAcc, true)}</span>
                        <span>→</span>
                        <span className="font-bold text-[#F2E7C2]">{formatDisplayPKR(preview.nextAcc, true)}</span>
                      </div>
                    </div>
                  )}
                  {selectedPartyLedger && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                      <span className="text-[#D6D2C9]">{selectedPartyLedger.party.name} Net Khata</span>
                      <div className="font-mono-num flex items-center gap-2">
                        <span className="text-[#787570]">
                          {preview.prevPartyNet >= 0 ? 'Lena ' : 'Dena '}
                          {formatDisplayPKR(Math.abs(preview.prevPartyNet), true)}
                        </span>
                        <span>→</span>
                        <span className="font-bold text-[#CAA733]">
                          {preview.nextPartyNet >= 0 ? 'Lena ' : 'Dena '}
                          {formatDisplayPKR(Math.abs(preview.nextPartyNet), true)}
                        </span>
                      </div>
                    </div>
                  )}
                  {saveAsDraft && (
                    <div className="text-[11px] text-[#CAA733]">
                      Draft mode enabled — balances will remain unchanged until posted from Roznamcha.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Footer Buttons */}
            {!savedVoucher && (
              <div className="px-6 py-4 border-t border-[#E8E4DA] dark:border-white/10 flex flex-wrap items-center justify-between gap-2 bg-[#F8F7F4] dark:bg-[#111111] shrink-0 no-print">
                <button
                  type="button"
                  onClick={closeNayiEntry}
                  className="px-4 py-2.5 rounded-xl border border-[#E8E4DA] dark:border-white/15 text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSave(true)}
                    className="px-4 py-2.5 rounded-xl border border-[#CAA733] text-[#A88624] dark:text-[#CAA733] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Save &amp; Add Another
                  </button>
                  <button
                    type="button"
                    disabled={savePhase !== 'idle'}
                    onClick={() => handleSave(false)}
                    className={`px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                      savePhase === 'done'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#CAA733] hover:bg-[#b8962a] text-[#111111]'
                    }`}
                  >
                    {savePhase === 'processing' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {savePhase === 'done' && <Check className="w-3.5 h-3.5" />}
                    <span>
                      {savePhase === 'processing'
                        ? 'Recording...'
                        : savePhase === 'done'
                        ? 'Recorded'
                        : saveAsDraft
                        ? 'Save Draft'
                        : 'Save Entry'}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
