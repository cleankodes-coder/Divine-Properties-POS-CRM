import React, { useMemo, useState } from 'react';
import { CheckCircle2, Home, Plus, Printer, RotateCcw, Wallet } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { Payment } from '../../types/crm';
import { formatExactPKR, formatPKR, getISODateOffset } from '../../utils/currency';
import { calculateDealPaidAndRemaining } from '../../utils/financials';

export function PaymentsLedgerView({ initialFocus = 'all' }: { initialFocus?: 'all' | 'tokens' | 'installments' }) {
  const {
    db,
    permissions,
    currentUser,
    selectedDealId,
    recordPayment,
    approvePayment,
    reversePayment,
    upsertInstallmentSchedule,
    sendInstallmentReminder,
    openNayiEntry,
    formatDisplayPKR,
    pushToast,
  } = useCRM();

  const [filterStatus, setFilterStatus] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [receiptPayment, setReceiptPayment] = useState<Payment | null>(null);
  const [scheduleView, setScheduleView] = useState<'list' | 'calendar'>(initialFocus === 'installments' ? 'calendar' : 'list');
  const [newInstTitle, setNewInstTitle] = useState('');
  const [newInstDate, setNewInstDate] = useState(getISODateOffset(14));
  const [newInstAmt, setNewInstAmt] = useState('');
  const [form, setForm] = useState({
    dealId: selectedDealId || db.deals[0]?.id || '',
    type: 'Token' as Payment['type'],
    amount: 500_000,
    method: 'Pay Order' as Payment['method'],
    referenceNo: `DP-DEMO-${Math.floor(1000 + Math.random() * 9000)}`,
    notes: 'Demonstration payment entry',
  });

  const activeDeals = useMemo(() => db.deals.filter((d) => d.stage !== 'Cancelled'), [db.deals]);
  const selectedDeal = db.deals.find((d) => d.id === (selectedDealId || form.dealId)) || activeDeals[0];
  const dealBalance = selectedDeal ? calculateDealPaidAndRemaining(selectedDeal, db.payments) : null;

  const filteredPayments = useMemo(() => {
    return db.payments.filter((p) => {
      if (initialFocus === 'tokens' && p.type !== 'Token') return false;
      if (initialFocus === 'installments' && p.type !== 'Installment' && p.type !== 'Partial') return false;
      return filterStatus === 'All' ? true : p.status === filterStatus;
    });
  }, [db.payments, filterStatus, initialFocus]);

  const lifecycleStep = useMemo(() => {
    if (!selectedDeal || !dealBalance) return 1;
    if (selectedDeal.stage === 'Closed') return 9;
    if (selectedDeal.transferChecklist.every((c) => c.status === 'Completed')) return 8;
    if (dealBalance.remainingBalance === 0) return 6;
    if (dealBalance.approvedPaid > selectedDeal.tokenAmount) return 5;
    if ((db.installmentSchedules || []).some((s) => s.dealId === selectedDeal.id)) return 4;
    if (selectedDeal.tokenApproved) return 3;
    if (selectedDeal.tokenAmount > 0) return 2;
    return 1;
  }, [selectedDeal, dealBalance, db.installmentSchedules]);

  const LIFECYCLE_STEPS = [
    '1. Price Agreed',
    '2. Token Pending',
    '3. Token / Amanat',
    '4. Schedule Set',
    '5. Partial Paid',
    '6. Final Settled',
    '7. Amanat Released',
    '8. Transfer Done',
    '9. Comm. Settled',
  ];

  const handleAddInstallment = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.round(Number(newInstAmt) || 0);
    if (!selectedDeal || !newInstTitle.trim() || amt <= 0) return;
    const party = db.parties.find((p) => p.linkedLeadId === selectedDeal.leadId);
    upsertInstallmentSchedule({
      dealId: selectedDeal.id,
      partyId: party?.id,
      propertyId: selectedDeal.propertyId,
      title: newInstTitle.trim(),
      dueDate: newInstDate,
      amountDue: amt,
      amountPaid: 0,
      status: newInstDate < getISODateOffset(0) ? 'Overdue' : 'Scheduled',
    });
    setNewInstTitle('');
    setNewInstAmt('');
  };

  const handleRecord = (e: React.FormEvent) => {
    e.preventDefault();
    const deal = db.deals.find((d) => d.id === form.dealId);
    if (!deal) return;
    const res = recordPayment({
      dealId: deal.id,
      leadId: deal.leadId,
      propertyId: deal.propertyId,
      type: form.type,
      amount: Number(form.amount),
      dueDate: getISODateOffset(0),
      paidDate: getISODateOffset(0),
      status: permissions.approveTokens ? 'Approved' : 'Pending Approval',
      method: form.method,
      referenceNo: form.referenceNo,
      recordedBy: currentUser.name,
      notes: form.notes,
    });
    if (!res.ok && res.error) {
      pushToast({ type: 'error', title: res.error });
      return;
    }
    setShowModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <Wallet className="w-5 h-5 text-[#CAA733]" /> Payments &amp; Installment Ledger
          </h1>
          <p className="text-xs text-[#787570] mt-0.5">
            9-step payment lifecycle, installment schedule planner, overdue reminders, and reconciled Bahi Khata sync.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2 rounded-xl bg-[#CAA733] text-[#111111] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Record Payment (Demo)
        </button>
      </div>

      {/* Selected Deal Balance Summary + 9-Step Lifecycle */}
      {selectedDeal && dealBalance && (
        <div className="bg-[#111111] text-white border border-[#CAA733]/40 rounded-2xl p-5 space-y-4 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <div className="text-[#CAA733]">Active Deal</div>
              <div className="font-bold text-sm mt-0.5">
                {selectedDeal.id} · {db.leads.find((l) => l.id === selectedDeal.leadId)?.fullName}
              </div>
            </div>
            <div>
              <div className="text-[#D6D2C9]">Final Agreed Price</div>
              <div className="font-mono-num font-bold text-sm mt-0.5">{formatDisplayPKR(selectedDeal.finalAgreedPrice)}</div>
            </div>
            <div>
              <div className="text-[#D6D2C9]">Approved Paid</div>
              <div className="font-mono-num font-bold text-sm text-emerald-400 mt-0.5">{formatDisplayPKR(dealBalance.approvedPaid)}</div>
            </div>
            <div>
              <div className="text-[#D6D2C9]">Remaining Property Balance</div>
              <div className="font-mono-num font-bold text-sm text-[#F2E7C2] mt-0.5">{formatDisplayPKR(dealBalance.remainingBalance)}</div>
            </div>
          </div>

          <div className="pt-3 border-t border-white/10">
            <div className="text-[10px] tracking-wider uppercase text-[#CAA733] mb-2">
              Deal Payment Lifecycle ({lifecycleStep}/9)
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-1.5">
              {LIFECYCLE_STEPS.map((label, idx) => {
                const done = idx + 1 <= lifecycleStep;
                return (
                  <div
                    key={label}
                    className={`px-2 py-1.5 rounded-lg text-[10px] font-semibold text-center ${
                      done ? 'bg-[#CAA733] text-[#111111]' : 'bg-white/5 text-[#D6D2C9]/60'
                    }`}
                  >
                    {label}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Installment Schedule Planner */}
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5 space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold">Installment Schedule &amp; Overdue Alerts</h2>
            <p className="text-[11px] text-[#787570]">Track upcoming tranches, log WhatsApp/email reminders, and collect partial payments</p>
          </div>
          <div className="flex gap-1.5">
            <button
              onClick={() => setScheduleView('list')}
              className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
                scheduleView === 'list' ? 'bg-[#111111] text-[#CAA733]' : 'bg-[#F8F7F4] dark:bg-white/5 text-[#787570]'
              }`}
            >
              Timeline List
            </button>
            <button
              onClick={() => setScheduleView('calendar')}
              className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
                scheduleView === 'calendar' ? 'bg-[#111111] text-[#CAA733]' : 'bg-[#F8F7F4] dark:bg-white/5 text-[#787570]'
              }`}
            >
              Due Calendar Grid
            </button>
          </div>
        </div>

        <div className={scheduleView === 'calendar' ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3' : 'space-y-2'}>
          {(db.installmentSchedules || []).map((inst) => {
            const rem = Math.max(0, inst.amountDue - inst.amountPaid);
            const isOverdue = inst.status === 'Overdue' || (inst.status !== 'Paid' && inst.dueDate < getISODateOffset(0));
            return (
              <div
                key={inst.id}
                className={`p-3.5 rounded-xl border flex ${
                  scheduleView === 'calendar' ? 'flex-col justify-between gap-3' : 'flex-wrap items-center justify-between gap-3'
                } ${
                  isOverdue
                    ? 'bg-rose-50/70 dark:bg-rose-950/20 border-rose-300 dark:border-rose-800/50'
                    : 'bg-[#F8F7F4] dark:bg-white/[0.04] border-[#E8E4DA] dark:border-white/10'
                }`}
              >
                <div>
                  <div className="font-bold">{inst.title}</div>
                  <div className={`text-[11px] mt-0.5 ${isOverdue ? 'text-rose-600 font-semibold' : 'text-[#787570]'}`}>
                    Due: {inst.dueDate} · {isOverdue ? 'OVERDUE' : inst.status}
                    {inst.lastReminderSentAt ? ` · Reminder sent ${inst.lastReminderSentAt.slice(0, 10)}` : ''}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="font-mono-num font-bold mr-1">
                    {formatDisplayPKR(rem, true)}
                  </div>
                  <button
                    onClick={() => sendInstallmentReminder(inst.id)}
                    className="px-2.5 py-1 rounded-lg border border-[#E8E4DA] dark:border-white/15 bg-white dark:bg-[#1E1E22] font-semibold cursor-pointer"
                  >
                    Send Reminder
                  </button>
                  <button
                    onClick={() =>
                      openNayiEntry({
                        type: 'Paisa Mila',
                        partyId: inst.partyId,
                        propertyId: inst.propertyId,
                        dealId: inst.dealId,
                        amount: rem,
                        description: `Installment collection: ${inst.title}`,
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-[#CAA733] text-[#111111] font-bold cursor-pointer"
                  >
                    Collect
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleAddInstallment} className="pt-3 border-t border-[#E8E4DA] dark:border-white/10 grid grid-cols-1 sm:grid-cols-4 gap-2">
          <input
            required
            value={newInstTitle}
            onChange={(e) => setNewInstTitle(e.target.value)}
            placeholder="New installment milestone title..."
            className="sm:col-span-2 px-3 py-1.5 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
          />
          <input
            type="date"
            value={newInstDate}
            onChange={(e) => setNewInstDate(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
          />
          <div className="flex gap-2">
            <input
              type="number"
              required
              value={newInstAmt}
              onChange={(e) => setNewInstAmt(e.target.value)}
              placeholder="PKR Amount"
              className="flex-1 px-3 py-1.5 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 font-mono-num"
            />
            <button type="submit" className="px-3 py-1.5 rounded-xl bg-[#CAA733] text-[#111111] font-bold cursor-pointer">
              Add
            </button>
          </div>
        </form>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap gap-1.5">
        {['All', 'Pending Approval', 'Approved', 'Overdue', 'Reversed'].map((st) => (
          <button
            key={st}
            onClick={() => setFilterStatus(st)}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer ${
              filterStatus === st
                ? 'bg-[#111111] text-[#CAA733] border-[#111111]'
                : 'bg-white dark:bg-[#161618] border-[#E8E4DA] dark:border-white/10 text-[#787570]'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {/* Ledger Table */}
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E8E4DA] dark:border-white/10 text-[11px] text-[#787570] uppercase bg-[#F8F7F4]/60 dark:bg-white/[0.02]">
                <th className="py-3 px-4">Reference</th>
                <th className="py-3 px-4">Customer &amp; Property</th>
                <th className="py-3 px-4">Type / Method</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E4DA] dark:divide-white/5">
              {filteredPayments.slice(0, 40).map((p) => {
                const lead = db.leads.find((l) => l.id === p.leadId);
                const prop = db.properties.find((pr) => pr.id === p.propertyId);
                return (
                  <tr key={p.id} className="hover:bg-[#F8F7F4] dark:hover:bg-white/[0.02]">
                    <td className="py-3 px-4">
                      <div className="font-mono-num font-semibold">{p.referenceNo}</div>
                      <div className="text-[11px] text-[#787570]">{p.dueDate}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold">{lead?.fullName || p.leadId}</div>
                      <div className="text-[11px] text-[#787570]">{prop?.title || p.propertyId}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div>{p.type}</div>
                      <div className="text-[11px] text-[#787570]">{p.method}</div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-bold">
                      {formatDisplayPKR(p.amount)}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`font-semibold ${
                          p.status === 'Approved'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : p.status === 'Pending Approval'
                            ? 'text-[#A88624] dark:text-[#CAA733]'
                            : 'text-rose-600'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      {p.status === 'Pending Approval' && (
                        <button
                          onClick={() => {
                            const res = approvePayment(p.id);
                            if (!res.ok && res.error) pushToast({ type: 'error', title: res.error });
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#CAA733] text-[#111111] font-semibold text-[11px] cursor-pointer"
                        >
                          Approve
                        </button>
                      )}
                      {p.status === 'Approved' && (
                        <>
                          <button
                            onClick={() => setReceiptPayment(p)}
                            className="px-2.5 py-1 rounded-lg border border-[#E8E4DA] dark:border-white/10 text-[11px] cursor-pointer"
                          >
                            Receipt
                          </button>
                          <button
                            onClick={() => reversePayment(p.id, 'Demo audit reversal')}
                            className="px-2 py-1 rounded-lg text-rose-600 text-[11px] cursor-pointer"
                            title="Reverse with audit note"
                          >
                            <RotateCcw className="w-3 h-3 inline" />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Payment Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55">
          <form
            onSubmit={handleRecord}
            className="w-full max-w-md bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-6 space-y-4"
          >
            <h2 className="text-base font-bold">Record Demonstration Payment</h2>
            <div className="space-y-3 text-xs">
              <select
                value={form.dealId}
                onChange={(e) => setForm({ ...form, dealId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              >
                {activeDeals.map((d) => {
                  const lead = db.leads.find((l) => l.id === d.leadId);
                  return (
                    <option key={d.id} value={d.id}>
                      {d.id} · {lead?.fullName} (Rem: {formatPKR(d.remainingBalance)})
                    </option>
                  );
                })}
              </select>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as Payment['type'] })}
                className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              >
                {['Token', 'Advance', 'Partial', 'Installment', 'Final Settlement'].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
              <input
                type="number"
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                placeholder="Amount (PKR)"
                className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              />
              <select
                value={form.method}
                onChange={(e) => setForm({ ...form, method: e.target.value as Payment['method'] })}
                className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              >
                {['Pay Order', 'Bank Transfer', 'Cheque', 'Cash (Demo)'].map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
              <input
                value={form.referenceNo}
                onChange={(e) => setForm({ ...form, referenceNo: e.target.value })}
                placeholder="Reference #"
                className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-xs rounded-xl border border-[#E8E4DA] dark:border-white/10 cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 text-xs font-semibold rounded-xl bg-[#CAA733] text-[#111111] cursor-pointer">
                Save Entry
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Printable Demo Receipt Modal */}
      {receiptPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55">
          <div className="w-full max-w-md bg-white text-[#111111] rounded-2xl p-6 space-y-4 border border-[#CAA733]">
            <div className="flex items-center justify-between border-b border-[#E8E4DA] pb-3">
              <div>
                <div className="text-xs font-bold tracking-widest text-[#A88624]">DIVINE PROPERTIES</div>
                <div className="text-[11px] text-[#787570]">Demonstration Payment Receipt (Non-Legal)</div>
              </div>
              <span className="text-xs font-mono-num font-bold">{receiptPayment.referenceNo}</span>
            </div>
            <div className="space-y-1.5 text-xs">
              <div>Customer: <strong>{db.leads.find((l) => l.id === receiptPayment.leadId)?.fullName}</strong></div>
              <div>Property: <strong>{db.properties.find((p) => p.id === receiptPayment.propertyId)?.title}</strong></div>
              <div>Payment Type: <strong>{receiptPayment.type}</strong> ({receiptPayment.method})</div>
              <div>Amount Received: <strong className="font-mono-num text-sm">{formatExactPKR(receiptPayment.amount)}</strong></div>
              <div>Approved By: <strong>{receiptPayment.approvedBy || 'Abuzar Aneeq'}</strong></div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-[#E8E4DA] no-print">
              <button onClick={() => setReceiptPayment(null)} className="px-3 py-1.5 text-xs rounded-xl border border-[#E8E4DA] cursor-pointer">
                Close
              </button>
              <button onClick={() => window.print()} className="px-3.5 py-1.5 text-xs font-semibold rounded-xl bg-[#CAA733] text-[#111111] flex items-center gap-1 cursor-pointer">
                <Printer className="w-3.5 h-3.5" /> Print Receipt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function PropertyTransfersView() {
  const { db, selectedDealId, updateChecklistItem, closeDeal, pushToast } = useCRM();
  const transferDeals = db.deals.filter((d) => d.stage !== 'Cancelled');
  const [chosenId, setChosenId] = useState(selectedDealId || transferDeals[0]?.id || '');
  const deal = db.deals.find((d) => d.id === chosenId) || transferDeals[0];

  if (!deal) return null;
  const lead = db.leads.find((l) => l.id === deal.leadId);
  const prop = db.properties.find((p) => p.id === deal.propertyId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <Home className="w-5 h-5 text-[#CAA733]" /> Property Transfers &amp; Compliance Checklists
          </h1>
          <p className="text-xs text-[#787570] mt-0.5">
            Demonstration transfer tracking — sample workflows only, not legal documentation
          </p>
        </div>

        <select
          value={deal.id}
          onChange={(e) => setChosenId(e.target.value)}
          className="px-3 py-2 rounded-xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 text-xs font-semibold"
        >
          {transferDeals.map((d) => (
            <option key={d.id} value={d.id}>
              {d.id} · {db.leads.find((l) => l.id === d.leadId)?.fullName} ({d.stage})
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E8E4DA] dark:border-white/10">
          <div>
            <div className="text-xs text-[#A88624] dark:text-[#CAA733] font-semibold">{deal.id} · Target Transfer: {deal.expectedTransferDate}</div>
            <h2 className="text-lg font-bold mt-0.5">{lead?.fullName} — {prop?.title}</h2>
            <div className="text-xs text-[#787570]">Remaining Balance: <strong className="font-mono-num">{formatPKR(deal.remainingBalance)}</strong></div>
          </div>

          {deal.stage !== 'Closed' ? (
            <button
              onClick={() => {
                const res = closeDeal(deal.id);
                if (!res.ok && res.error) pushToast({ type: 'error', title: res.error });
              }}
              className="px-4 py-2 rounded-xl bg-[#CAA733] text-[#111111] text-xs font-bold cursor-pointer"
            >
              Complete &amp; Close Deal
            </button>
          ) : (
            <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4" /> Transferred &amp; Closed
            </span>
          )}
        </div>

        <div className="space-y-3">
          {deal.transferChecklist.map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs"
            >
              <div>
                <div className="font-semibold">{item.label}</div>
                <div className="text-[11px] text-[#787570] mt-0.5">
                  Responsible: {item.responsiblePerson}
                  {item.approvedBy ? ` · Approved by ${item.approvedBy}` : ''}
                  {item.completedDate ? ` · Completed ${item.completedDate}` : ''}
                </div>
              </div>
              <select
                value={item.status}
                disabled={deal.stage === 'Closed'}
                onChange={(e) => updateChecklistItem(deal.id, item.id, e.target.value as 'Pending' | 'In Progress' | 'Completed')}
                className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 font-semibold"
              >
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
