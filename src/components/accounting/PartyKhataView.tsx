import React, { useMemo, useState } from 'react';
import {
  Building2,
  CreditCard,
  Download,
  FileText,
  HandCoins,
  History,
  Lock,
  Plus,
  Printer,
  Search,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { PartyType } from '../../types/crm';
import { computePartyLedgers } from '../../utils/accountingEngine';
import { exportToCSV, formatKarachiDateTime, getISODateOffset } from '../../utils/currency';
import { BrandLogo } from '../brand/BrandLogo';

type KhataTab = 'overview' | 'khata' | 'properties' | 'payments' | 'commission' | 'documents' | 'activity';

const PARTY_TYPES: PartyType[] = [
  'Buyer',
  'Seller',
  'Owner',
  'Investor',
  'Partner',
  'Dealer',
  'Employee',
  'Vendor',
  'Other',
];

export function PartyKhataView() {
  const {
    db,
    permissions,
    selectedPartyId,
    setSelectedPartyId,
    openNayiEntry,
    upsertParty,
    recentVoucherId,
    formatDisplayPKR,
    pushToast,
  } = useCRM();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'All' | PartyType>('All');
  const [activeTab, setActiveTab] = useState<KhataTab>('khata');
  const [showAddParty, setShowAddParty] = useState(false);
  const [showStatementModal, setShowStatementModal] = useState(false);

  // Add party state
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<PartyType>('Buyer');
  const [newPhone, setNewPhone] = useState('');
  const [newCity, setNewCity] = useState('Islamabad');
  const [newOpenRec, setNewOpenRec] = useState('0');
  const [newOpenPay, setNewOpenPay] = useState('0');
  const [newNotes, setNewNotes] = useState('');

  const partyLedgers = useMemo(
    () => computePartyLedgers(db.parties || [], db.vouchers || []),
    [db.parties, db.vouchers]
  );

  const filteredLedgers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return partyLedgers
      .filter((l) => {
        if (typeFilter !== 'All' && l.party.partyType !== typeFilter) return false;
        if (!q) return true;
        return (
          l.party.name.toLowerCase().includes(q) ||
          l.party.phone.toLowerCase().includes(q) ||
          l.party.partyType.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.party.id === 'PARTY-HAMZA') return -1;
        if (b.party.id === 'PARTY-HAMZA') return 1;
        return Math.abs(b.netPosition) - Math.abs(a.netPosition);
      });
  }, [partyLedgers, search, typeFilter]);

  const activeLedger = useMemo(() => {
    return (
      partyLedgers.find((l) => l.party.id === selectedPartyId) ||
      filteredLedgers[0] ||
      partyLedgers[0]
    );
  }, [partyLedgers, selectedPartyId, filteredLedgers]);

  // Chronological Khata rows with running balance (from opening to newest)
  const khataRows = useMemo(() => {
    if (!activeLedger) return [];
    const chronological = [...activeLedger.vouchers].sort((a, b) =>
      a.date === b.date ? a.timestamp.localeCompare(b.timestamp) : a.date.localeCompare(b.date)
    );
    let runningNet = activeLedger.openingReceivable - activeLedger.openingPayable;
    return chronological.map((v) => {
      const isPrimary = v.partyId === activeLedger.party.id;
      const isCounter = v.counterPartyId === activeLedger.party.id;
      let debit = 0; // increases what party owes us / reduces what we owe them
      let credit = 0; // reduces what party owes us / increases what we owe them

      if (isPrimary) {
        if (v.receivableDelta > 0) debit += v.receivableDelta;
        if (v.receivableDelta < 0) credit += Math.abs(v.receivableDelta);
        if (v.payableDelta < 0) debit += Math.abs(v.payableDelta);
        if (v.payableDelta > 0) credit += v.payableDelta;
      }
      if (isCounter && v.counterPartyPayableDelta) {
        if (v.counterPartyPayableDelta > 0) credit += v.counterPartyPayableDelta;
        if (v.counterPartyPayableDelta < 0) debit += Math.abs(v.counterPartyPayableDelta);
      }

      runningNet += debit - credit;
      return {
        voucher: v,
        debit,
        credit,
        runningNet,
      };
    });
  }, [activeLedger]);

  if (!permissions.accessFinancialReports) {
    return (
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-10 text-center max-w-lg mx-auto my-12">
        <Lock className="w-8 h-8 text-[#CAA733] mx-auto mb-3" />
        <h2 className="text-base font-semibold">Party Khata Restricted</h2>
        <p className="text-xs text-[#787570] mt-2">
          Switch to Managing Director or Sales Manager to view party ledgers and customer statements.
        </p>
      </div>
    );
  }

  const handleCreateParty = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const created = upsertParty({
      name: newName.trim(),
      partyType: newType,
      phone: newPhone.trim() || '+92 300 0000000',
      city: newCity.trim() || 'Islamabad',
      openingReceivable: Math.max(0, Math.round(Number(newOpenRec) || 0)),
      openingPayable: Math.max(0, Math.round(Number(newOpenPay) || 0)),
      notes: newNotes.trim(),
    });
    setSelectedPartyId(created.id);
    setNewName('');
    setNewPhone('');
    setNewOpenRec('0');
    setNewOpenPay('0');
    setNewNotes('');
    setShowAddParty(false);
  };

  const linkedLead = activeLedger?.party.linkedLeadId
    ? db.leads.find((l) => l.id === activeLedger.party.linkedLeadId)
    : undefined;

  const relatedPropertyIds = Array.from(
    new Set([
      ...(activeLedger?.vouchers.map((v) => v.propertyId).filter(Boolean) as string[]),
      ...(db.propertyFinancials || [])
        .filter((pf) => pf.investors.some((i) => i.partyId === activeLedger?.party.id))
        .map((pf) => pf.propertyId),
    ])
  );

  const relatedProperties = db.properties.filter((p) => relatedPropertyIds.includes(p.id));
  const relatedPayments = (activeLedger?.vouchers || []).filter(
    (v) => v.cashInDelta !== 0 || v.cashOutDelta !== 0 || v.type === 'Direct Buyer-Seller'
  );
  const relatedCommissions = (db.commissions || []).filter(
    (c) =>
      (activeLedger?.party.linkedLeadId && c.leadId === activeLedger.party.linkedLeadId) ||
      (activeLedger?.party.linkedEmployeeId && c.agentId === activeLedger.party.linkedEmployeeId)
  );
  const relatedDocs = (db.documents || []).filter(
    (d) =>
      (activeLedger?.party.linkedLeadId && d.leadId === activeLedger.party.linkedLeadId) ||
      (d.propertyId && relatedPropertyIds.includes(d.propertyId))
  );
  const relatedActivities = (db.activities || []).filter(
    (a) =>
      a.entityId === activeLedger?.party.id ||
      (activeLedger?.party.linkedLeadId && a.entityId === activeLedger.party.linkedLeadId) ||
      a.description.toLowerCase().includes((activeLedger?.party.name || '').toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <Users className="w-5 h-5 text-[#CAA733]" /> Party Khata — Individual Ledgers
          </h1>
          <p className="text-xs text-[#787570] mt-0.5">
            Complete debit/credit account history for buyers, sellers, investors, dealers, employees &amp; contractors
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setShowAddParty(!showAddParty)}
            className="px-3.5 py-2 rounded-xl border border-[#E8E4DA] dark:border-white/10 bg-white dark:bg-[#161618] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5 text-[#CAA733]" /> + Add Party
          </button>
          {activeLedger && (
            <button
              onClick={() => setShowStatementModal(true)}
              className="px-3.5 py-2 rounded-xl bg-[#111111] text-[#CAA733] border border-[#CAA733]/40 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> Customer Statement
            </button>
          )}
        </div>
      </div>

      {showAddParty && (
        <form
          onSubmit={handleCreateParty}
          className="p-4 rounded-2xl bg-white dark:bg-[#161618] border border-[#CAA733]/45 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs"
        >
          <input
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Party Full Name *"
            className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
          />
          <select
            value={newType}
            onChange={(e) => setNewType(e.target.value as PartyType)}
            className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
          >
            {PARTY_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <input
            value={newPhone}
            onChange={(e) => setNewPhone(e.target.value)}
            placeholder="Phone (+92...)"
            className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
          />
          <input
            type="number"
            value={newOpenRec}
            onChange={(e) => setNewOpenRec(e.target.value)}
            placeholder="Opening Lena Hai"
            className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 font-mono-num"
          />
          <input
            type="number"
            value={newOpenPay}
            onChange={(e) => setNewOpenPay(e.target.value)}
            placeholder="Opening Dena Hai"
            className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 font-mono-num"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#CAA733] text-[#111111] font-bold cursor-pointer"
          >
            Save Party
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Directory */}
        <div className="lg:col-span-4 xl:col-span-3 bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-4 flex flex-col gap-3 max-h-[760px]">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#787570] absolute left-3 top-2.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search party name or phone..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 text-xs"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'All' | PartyType)}
            className="w-full px-3 py-1.5 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 text-xs"
          >
            <option value="All">All Party Categories ({partyLedgers.length})</option>
            {PARTY_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
            {filteredLedgers.map((item) => {
              const selected = activeLedger?.party.id === item.party.id;
              return (
                <button
                  key={item.party.id}
                  onClick={() => setSelectedPartyId(item.party.id)}
                  className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                    selected
                      ? 'bg-[#111111] text-white border-[#CAA733]'
                      : 'bg-[#F8F7F4]/70 dark:bg-white/[0.03] border-[#E8E4DA] dark:border-white/10 hover:border-[#CAA733]/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold truncate">{item.party.name}</span>
                    <span className={`text-[10px] ${selected ? 'text-[#CAA733]' : 'text-[#787570]'}`}>
                      {item.party.partyType}
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-1.5 text-[11px]">
                    <span className={selected ? 'text-[#D6D2C9]' : 'text-[#787570]'}>
                      {item.currentReceivable > 0
                        ? 'Lena Hai'
                        : item.currentPayable > 0
                        ? 'Dena Hai'
                        : 'Settled'}
                    </span>
                    <span
                      className={`font-mono-num font-bold ${
                        item.currentReceivable > 0
                          ? selected
                            ? 'text-emerald-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                          : item.currentPayable > 0
                          ? 'text-rose-500'
                          : ''
                      }`}
                    >
                      {item.currentReceivable > 0
                        ? formatDisplayPKR(item.currentReceivable)
                        : item.currentPayable > 0
                        ? formatDisplayPKR(item.currentPayable)
                        : 'PKR 0'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Detail & 7 Tabs */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-4">
          {activeLedger ? (
            <>
              {/* Top Party Summary Banner */}
              <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-xl font-bold">{activeLedger.party.name}</h2>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-lg bg-[#CAA733]/15 text-[#A88624] dark:text-[#CAA733]">
                        {activeLedger.party.partyType}
                      </span>
                    </div>
                    <div className="text-xs text-[#787570] mt-1">
                      {activeLedger.party.phone} · {activeLedger.party.city || 'Islamabad'}
                      {activeLedger.party.notes ? ` · ${activeLedger.party.notes}` : ''}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() =>
                        openNayiEntry({
                          type: 'Paisa Mila',
                          partyId: activeLedger.party.id,
                          amount: activeLedger.currentReceivable || undefined,
                          description: `Payment received from ${activeLedger.party.name}`,
                        })
                      }
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                    >
                      Receive Payment
                    </button>
                    <button
                      onClick={() =>
                        openNayiEntry({
                          type: 'Paisa Diya',
                          partyId: activeLedger.party.id,
                          amount: activeLedger.currentPayable || undefined,
                          description: `Payment released to ${activeLedger.party.name}`,
                        })
                      }
                      className="px-3 py-1.5 rounded-xl bg-[#CAA733] text-[#111111] text-xs font-bold cursor-pointer"
                    >
                      Make Payment
                    </button>
                    <button
                      onClick={() =>
                        openNayiEntry({
                          type: 'Lena Hai',
                          partyId: activeLedger.party.id,
                        })
                      }
                      className="px-3 py-1.5 rounded-xl border border-[#E8E4DA] dark:border-white/10 text-xs font-semibold cursor-pointer"
                    >
                      + Lena Hai
                    </button>
                    <button
                      onClick={() =>
                        openNayiEntry({
                          type: 'Dena Hai',
                          partyId: activeLedger.party.id,
                        })
                      }
                      className="px-3 py-1.5 rounded-xl border border-[#E8E4DA] dark:border-white/10 text-xs font-semibold cursor-pointer"
                    >
                      + Dena Hai
                    </button>
                  </div>
                </div>

                {/* 4 Balance Strip Metrics */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs pt-2 border-t border-[#E8E4DA] dark:border-white/10">
                  <div className="p-3 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04]">
                    <div className="text-[#787570]">Total Billed (Lena Hai)</div>
                    <div className="text-base font-bold font-mono-num mt-0.5">
                      {formatDisplayPKR(activeLedger.totalReceivableAdded, true)}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04]">
                    <div className="text-[#787570]">Total Collected</div>
                    <div className="text-base font-bold font-mono-num text-emerald-700 dark:text-emerald-400 mt-0.5">
                      {formatDisplayPKR(activeLedger.totalReceivableCollected, true)}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04]">
                    <div className="text-[#787570]">Total Payable / Paid</div>
                    <div className="text-base font-bold font-mono-num mt-0.5">
                      {formatDisplayPKR(activeLedger.totalPayableAdded, true)} / {formatDisplayPKR(activeLedger.totalPayablePaid)}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#111111] text-white border border-[#CAA733]/40">
                    <div className="text-[#CAA733]">
                      {activeLedger.currentReceivable >= activeLedger.currentPayable
                        ? 'Remaining Receivable'
                        : 'Remaining Payable'}
                    </div>
                    <div className="text-base font-bold font-mono-num mt-0.5">
                      {activeLedger.currentReceivable >= activeLedger.currentPayable
                        ? formatDisplayPKR(activeLedger.currentReceivable, true)
                        : formatDisplayPKR(activeLedger.currentPayable, true)}
                    </div>
                  </div>
                </div>

                {/* 7 Tabs */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {(
                    [
                      { id: 'overview', label: 'Overview', icon: FileText },
                      { id: 'khata', label: `Khata (${khataRows.length})`, icon: CreditCard },
                      { id: 'properties', label: `Properties (${relatedProperties.length})`, icon: Building2 },
                      { id: 'payments', label: `Payments (${relatedPayments.length})`, icon: Plus },
                      { id: 'commission', label: `Commission (${relatedCommissions.length})`, icon: HandCoins },
                      { id: 'documents', label: `Documents (${relatedDocs.length})`, icon: FileText },
                      { id: 'activity', label: `Activity (${relatedActivities.length})`, icon: History },
                    ] as const
                  ).map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                          active
                            ? 'bg-[#CAA733] text-[#111111]'
                            : 'bg-[#F8F7F4] dark:bg-white/5 text-[#787570] hover:text-[#111111] dark:hover:text-white'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" /> {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tab Body */}
              <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5">
                {activeTab === 'overview' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="p-4 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.03] space-y-2">
                      <div className="font-bold text-sm">Party Profile Summary</div>
                      <div>Party ID: <span className="font-mono-num">{activeLedger.party.id}</span></div>
                      <div>Category: {activeLedger.party.partyType}</div>
                      <div>Phone: {activeLedger.party.phone}</div>
                      <div>Last Ledger Activity: {activeLedger.lastActivityDate || '—'}</div>
                      <div>Opening Receivable: {formatDisplayPKR(activeLedger.openingReceivable, true)}</div>
                      <div>Opening Payable: {formatDisplayPKR(activeLedger.openingPayable, true)}</div>
                    </div>
                    <div className="p-4 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.03] space-y-2">
                      <div className="font-bold text-sm">CRM Linkage</div>
                      {linkedLead ? (
                        <>
                          <div>Linked CRM Lead: <strong>{linkedLead.fullName}</strong> ({linkedLead.stage})</div>
                          <div>Budget Range: {formatDisplayPKR(linkedLead.minBudget)} – {formatDisplayPKR(linkedLead.maxBudget)}</div>
                          <div>Preferred Sector: {linkedLead.preferredPhase} {linkedLead.preferredSector}</div>
                        </>
                      ) : (
                        <div className="text-[#787570]">Standalone accounting party (Investor / Dealer / Vendor / Contractor).</div>
                      )}
                    </div>
                  </div>
                )}

                {activeTab === 'khata' && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[#E8E4DA] dark:border-white/10 text-[11px] text-[#787570] uppercase">
                          <th className="py-2.5 px-3">Date / Voucher</th>
                          <th className="py-2.5 px-3">Type</th>
                          <th className="py-2.5 px-3">Particulars / Narration</th>
                          <th className="py-2.5 px-3 text-right">Debit (Dr)</th>
                          <th className="py-2.5 px-3 text-right">Credit (Cr)</th>
                          <th className="py-2.5 px-3 text-right">Running Net</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E8E4DA] dark:divide-white/5">
                        {khataRows.map((row) => {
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
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <div className="font-mono-num font-semibold">{row.voucher.voucherNo}</div>
                              <div className="text-[11px] text-[#787570]">{row.voucher.date}</div>
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap font-semibold">
                              {row.voucher.type}
                              {row.voucher.notebookPageRef && (
                                <div className="text-[10px] text-[#787570]">{row.voucher.notebookPageRef}</div>
                              )}
                            </td>
                            <td className="py-2.5 px-3 max-w-xs">{row.voucher.description}</td>
                            <td className="py-2.5 px-3 text-right font-mono-num text-emerald-700 dark:text-emerald-400">
                              {row.debit > 0 ? formatDisplayPKR(row.debit, true) : '—'}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono-num text-rose-600">
                              {row.credit > 0 ? formatDisplayPKR(row.credit, true) : '—'}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono-num font-bold">
                              {row.runningNet >= 0
                                ? `${formatDisplayPKR(row.runningNet, true)} Dr`
                                : `${formatDisplayPKR(Math.abs(row.runningNet), true)} Cr`}
                            </td>
                          </tr>
                          );
                        })}
                        {khataRows.length === 0 && (
                          <tr>
                            <td colSpan={6} className="py-8 text-center text-[#787570]">
                              No posted ledger entries for this party yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {activeTab === 'properties' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    {relatedProperties.map((prop) => (
                      <div key={prop.id} className="p-4 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10">
                        <div className="font-bold">{prop.title}</div>
                        <div className="text-[#787570] mt-0.5">{prop.phase} · Sector {prop.sector} · Plot #{prop.plotNumber}</div>
                        <div className="mt-2 font-mono-num font-semibold text-[#A88624] dark:text-[#CAA733]">
                          Asking: {formatDisplayPKR(prop.askingPrice)} · Status: {prop.status}
                        </div>
                      </div>
                    ))}
                    {relatedProperties.length === 0 && (
                      <div className="text-xs text-[#787570] py-6">No property plots linked to this party ledger yet.</div>
                    )}
                  </div>
                )}

                {activeTab === 'payments' && (
                  <div className="space-y-2 text-xs">
                    {relatedPayments.map((v) => (
                      <div key={v.id} className="flex items-center justify-between p-3 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04]">
                        <div>
                          <div className="font-semibold">{v.voucherNo} · {v.type} ({v.paymentMethod})</div>
                          <div className="text-[#787570]">{v.date} · {v.description}</div>
                        </div>
                        <div className="font-mono-num font-bold">{formatDisplayPKR(v.amount, true)}</div>
                      </div>
                    ))}
                    {relatedPayments.length === 0 && (
                      <div className="text-[#787570] py-6">No cash/bank payments recorded for this party.</div>
                    )}
                  </div>
                )}

                {activeTab === 'commission' && (
                  <div className="space-y-2 text-xs">
                    {relatedCommissions.map((c) => (
                      <div key={c.id} className="flex items-center justify-between p-3 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04]">
                        <div>
                          <div className="font-semibold">{c.dealId} · Gross {formatDisplayPKR(c.grossCommission, true)}</div>
                          <div className="text-[#787570]">Agent Share ({c.agentSharePercent}%): {formatDisplayPKR(c.agentCommission, true)}</div>
                        </div>
                        <span className="font-semibold">{c.status}</span>
                      </div>
                    ))}
                    {relatedCommissions.length === 0 && (
                      <div className="text-[#787570] py-6">No commission records linked directly to this party.</div>
                    )}
                  </div>
                )}

                {activeTab === 'documents' && (
                  <div className="space-y-2 text-xs">
                    {relatedDocs.map((d) => (
                      <div key={d.id} className="flex items-center justify-between p-3 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04]">
                        <div>
                          <div className="font-semibold">{d.title}</div>
                          <div className="text-[#787570]">{d.category} · {d.date} · {d.summary}</div>
                        </div>
                        <span className="font-semibold text-emerald-600">{d.status}</span>
                      </div>
                    ))}
                    {relatedDocs.length === 0 && (
                      <div className="text-[#787570] py-6">No uploaded documents matched — click "Customer Statement" above to print a branded ledger statement.</div>
                    )}
                  </div>
                )}

                {activeTab === 'activity' && (
                  <div className="space-y-2 text-xs">
                    {relatedActivities.map((a) => (
                      <div key={a.id} className="p-3 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04]">
                        <div className="font-semibold">{a.title}</div>
                        <div className="text-[#787570]">{a.description}</div>
                        <div className="text-[10px] text-[#787570] mt-1">{formatKarachiDateTime(a.timestamp)} · {a.agentName}</div>
                      </div>
                    ))}
                    {relatedActivities.length === 0 && (
                      <div className="text-[#787570] py-6">No recent activity timeline logs for this party.</div>
                    )}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="p-10 text-center text-xs text-[#787570]">Select or create a party account to view its Khata.</div>
          )}
        </div>
      </div>

      {/* Customer-Facing Branded Statement Modal (Strictly Scoped to Selected Party Only) */}
      {showStatementModal && activeLedger && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto bg-white text-[#111111] rounded-2xl border border-[#E8E4DA] shadow-2xl p-6 sm:p-8 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-[#E8E4DA] pb-4">
              <div className="flex items-center gap-3">
                <BrandLogo size="sm" />
                <div>
                  <div className="font-display font-bold text-base">DIVINE PROPERTIES</div>
                  <div className="text-[11px] text-[#787570]">
                    {db.settings.officeAddress} · {db.settings.contactPhone}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setShowStatementModal(false)}
                className="p-1.5 rounded-lg hover:bg-[#F8F7F4] no-print cursor-pointer"
                aria-label="Close statement"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#787570]">Customer Account Statement</div>
                <div className="text-lg font-bold">{activeLedger.party.name}</div>
                <div className="text-[#787570]">
                  {activeLedger.party.partyType} · {activeLedger.party.phone}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] uppercase tracking-wider text-[#787570]">Statement Date</div>
                <div className="font-mono-num font-bold">{getISODateOffset(0)}</div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs bg-[#F8F7F4] p-4 rounded-xl border border-[#E8E4DA]">
              <div>
                <div className="text-[#787570]">Total Billed / Agreed</div>
                <div className="text-base font-bold font-mono-num mt-0.5">
                  {formatDisplayPKR(activeLedger.totalReceivableAdded, true)}
                </div>
              </div>
              <div>
                <div className="text-[#787570]">Total Paid / Collected</div>
                <div className="text-base font-bold font-mono-num text-emerald-700 mt-0.5">
                  {formatDisplayPKR(activeLedger.totalReceivableCollected, true)}
                </div>
              </div>
              <div>
                <div className="text-[#787570]">Net Balance Due</div>
                <div className="text-base font-bold font-mono-num text-[#A88624] mt-0.5">
                  {activeLedger.currentReceivable > 0
                    ? `${formatDisplayPKR(activeLedger.currentReceivable, true)} (Receivable)`
                    : activeLedger.currentPayable > 0
                    ? `${formatDisplayPKR(activeLedger.currentPayable, true)} (Payable)`
                    : 'PKR 0 (Settled)'}
                </div>
              </div>
            </div>

            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E8E4DA] text-[11px] text-[#787570] uppercase">
                  <th className="py-2">Date</th>
                  <th className="py-2">Voucher</th>
                  <th className="py-2">Description</th>
                  <th className="py-2 text-right">Billed (Dr)</th>
                  <th className="py-2 text-right">Paid (Cr)</th>
                  <th className="py-2 text-right">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E4DA]">
                {khataRows.map((r) => (
                  <tr key={r.voucher.id}>
                    <td className="py-2 font-mono-num">{r.voucher.date}</td>
                    <td className="py-2 font-mono-num">{r.voucher.voucherNo}</td>
                    <td className="py-2">{r.voucher.description}</td>
                    <td className="py-2 text-right font-mono-num">{r.debit > 0 ? formatDisplayPKR(r.debit, true) : '—'}</td>
                    <td className="py-2 text-right font-mono-num">{r.credit > 0 ? formatDisplayPKR(r.credit, true) : '—'}</td>
                    <td className="py-2 text-right font-mono-num font-bold">
                      {formatDisplayPKR(Math.abs(r.runningNet), true)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="text-[10px] text-[#787570] border-t border-[#E8E4DA] pt-3 flex flex-wrap items-center justify-between gap-2">
              <span>Demonstration Statement · Strictly limited to {activeLedger.party.name}'s account activity.</span>
              <div className="flex gap-2 no-print">
                <button
                  onClick={() => {
                    exportToCSV(
                      `statement-${activeLedger.party.name.replace(/\s+/g, '-').toLowerCase()}.csv`,
                      ['Date', 'Voucher', 'Description', 'Debit', 'Credit', 'Balance'],
                      khataRows.map((r) => [
                        r.voucher.date,
                        r.voucher.voucherNo,
                        r.voucher.description,
                        r.debit,
                        r.credit,
                        r.runningNet,
                      ])
                    );
                    pushToast({ type: 'success', title: 'Customer statement exported' });
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[#E8E4DA] flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> CSV
                </button>
                <button
                  onClick={() => window.print()}
                  className="px-4 py-1.5 rounded-lg bg-[#CAA733] text-[#111111] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> Print Statement
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
