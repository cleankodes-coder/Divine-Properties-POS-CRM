import React, { useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Lock,
  PiggyBank,
  Plus,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import {
  InvestorAllocation,
  PropertyAccountingModel,
  PropertyExpenseItem,
  PropertyFinancialProfile,
} from '../../types/crm';
import { computePropertyFinancialSummary } from '../../utils/accountingEngine';
import { generateId, getISODateOffset } from '../../utils/currency';

export function PropertyAndInvestorAccountsView({
  mode = 'property',
}: {
  mode?: 'property' | 'investor' | 'partner' | 'profit-distribution';
}) {
  const {
    db,
    permissions,
    openNayiEntry,
    upsertPropertyFinancials,
    addPropertyExpenseItem,
    distributeInvestorProfit,
    postVoucher,
    setSelectedPartyId,
    setActiveNav,
    formatDisplayPKR,
    pushToast,
  } = useCRM();

  const [modelFilter, setModelFilter] = useState<'All' | PropertyAccountingModel>('All');
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>(
    db.propertyFinancials[0]?.propertyId || 'PROP-005'
  );
  const [enrollPropId, setEnrollPropId] = useState('');
  const [enrollModel, setEnrollModel] = useState<PropertyAccountingModel>('Company-Owned');

  // Property expense item form
  const [expCategory, setExpCategory] = useState<PropertyExpenseItem['category']>('Development Charges');
  const [expDesc, setExpDesc] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expAccountId, setExpAccountId] = useState(db.ledgerAccounts[0]?.id || '');

  // Investor allocation form
  const [invPartyId, setInvPartyId] = useState(
    db.parties.find((p) => p.partyType === 'Investor')?.id || ''
  );
  const [invAmount, setInvAmount] = useState('');
  const [invOwnPct, setInvOwnPct] = useState('');
  const [invProfitPct, setInvProfitPct] = useState('');
  const [invAccountId, setInvAccountId] = useState(
    db.ledgerAccounts.find((a) => a.type === 'Bank')?.id || db.ledgerAccounts[0]?.id || ''
  );

  // Sale price editor for marking property sold / updating target
  const [actualSaleInput, setActualSaleInput] = useState('');
  const [distAccountId, setDistAccountId] = useState(
    db.ledgerAccounts.find((a) => a.type === 'Bank')?.id || db.ledgerAccounts[0]?.id || ''
  );

  const profiles = db.propertyFinancials || [];
  const filteredProfiles = useMemo(() => {
    if (mode === 'profit-distribution') {
      return profiles.filter((pf) => pf.model === 'Joint Investment' || pf.model === 'Company-Owned');
    }
    if (modelFilter === 'All') return profiles;
    return profiles.filter((pf) => pf.model === modelFilter);
  }, [profiles, modelFilter, mode]);

  const activeProfile =
    (mode === 'profit-distribution'
      ? filteredProfiles.find((p) => p.propertyId === selectedPropertyId) || filteredProfiles[0]
      : profiles.find((p) => p.propertyId === selectedPropertyId)) ||
    filteredProfiles[0] ||
    profiles[0];

  const activeSummary = activeProfile ? computePropertyFinancialSummary(activeProfile) : null;
  const activeProperty = activeProfile
    ? db.properties.find((p) => p.id === activeProfile.propertyId)
    : undefined;

  const unenrolledProperties = db.properties.filter(
    (p) => !p.archived && !profiles.some((pf) => pf.propertyId === p.id)
  );

  // Investor & Partner Directory summary for 'investor' or 'partner' mode
  const investorSummary = useMemo(() => {
    const investorParties = (db.parties || []).filter((p) =>
      mode === 'partner'
        ? p.partyType === 'Partner'
        : p.partyType === 'Investor' || p.partyType === 'Partner'
    );
    return investorParties.map((party) => {
      const holdings = profiles
        .map((pf) => {
          const alloc = pf.investors.find((i) => i.partyId === party.id);
          if (!alloc) return null;
          const prop = db.properties.find((pr) => pr.id === pf.propertyId);
          return { pf, alloc, prop };
        })
        .filter(Boolean) as {
        pf: PropertyFinancialProfile;
        alloc: InvestorAllocation;
        prop: (typeof db.properties)[number] | undefined;
      }[];

      const totalCapital = holdings.reduce((s, h) => s + h.alloc.investedCapital, 0);
      const totalDistributed = holdings.reduce((s, h) => s + h.alloc.distributedProfit, 0);
      return { party, holdings, totalCapital, totalDistributed };
    });
  }, [db.parties, profiles, db.properties, mode]);

  if (!permissions.accessFinancialReports) {
    return (
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-10 text-center max-w-lg mx-auto my-12">
        <Lock className="w-8 h-8 text-[#CAA733] mx-auto mb-3" />
        <h2 className="text-base font-semibold">Property &amp; Investor Accounting Restricted</h2>
        <p className="text-xs text-[#787570] mt-2">
          Switch to Managing Director or Sales Manager to view property cost sheets, ROI, and investor equity pools.
        </p>
      </div>
    );
  }

  const handleEnrollProperty = () => {
    const prop = db.properties.find((p) => p.id === enrollPropId);
    if (!prop) return;
    const profile: PropertyFinancialProfile = {
      propertyId: prop.id,
      model: enrollModel,
      purchasePrice: enrollModel === 'Brokerage' ? 0 : Math.round(prop.askingPrice * 0.88),
      targetSellingPrice: prop.askingPrice,
      isSold: prop.status === 'Sold',
      heldByAgencyAmanat: 0,
      expenses: [],
      investors: [],
      notes: `${enrollModel} accounting profile initialized.`,
    };
    upsertPropertyFinancials(profile);
    setSelectedPropertyId(prop.id);
    setEnrollPropId('');
  };

  const handleAddCost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProfile) return;
    const amt = Math.round(Number(expAmount) || 0);
    if (amt <= 0 || !expDesc.trim()) return;
    addPropertyExpenseItem(
      activeProfile.propertyId,
      {
        date: getISODateOffset(0),
        category: expCategory,
        description: expDesc.trim(),
        amount: amt,
      },
      expAccountId || undefined
    );
    setExpDesc('');
    setExpAmount('');
  };

  const handleAddInvestorCapital = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProfile || !invPartyId) return;
    const amt = Math.round(Number(invAmount) || 0);
    const ownPct = Number(invOwnPct) || 0;
    const profitPct = Number(invProfitPct) || ownPct;
    const party = db.parties.find((p) => p.id === invPartyId);
    if (!party || amt <= 0) return;

    const vRes = postVoucher({
      date: getISODateOffset(0),
      type: 'Investment',
      amount: amt,
      paymentMethod: invAccountId.includes('CASH') ? 'Cash' : 'Bank Transfer',
      accountId: invAccountId,
      partyId: party.id,
      propertyId: activeProfile.propertyId,
      description: `Capital investment by ${party.name} in ${activeProperty?.title || activeProfile.propertyId}`,
    });
    if (!vRes.ok) {
      pushToast({ type: 'error', title: vRes.error || 'Failed to record capital investment' });
      return;
    }

    const existing = activeProfile.investors.find((i) => i.partyId === party.id);
    const updatedInvestors: InvestorAllocation[] = existing
      ? activeProfile.investors.map((i) =>
          i.partyId === party.id
            ? {
                ...i,
                investedCapital: i.investedCapital + amt,
                ownershipPercent: ownPct || i.ownershipPercent,
                profitSharePercent: profitPct || i.profitSharePercent,
              }
            : i
        )
      : [
          ...activeProfile.investors,
          {
            id: generateId('INV'),
            partyId: party.id,
            investorName: party.name,
            investedCapital: amt,
            ownershipPercent: ownPct,
            profitSharePercent: profitPct,
            distributedProfit: 0,
            withdrawnCapital: 0,
          },
        ];

    upsertPropertyFinancials({
      ...activeProfile,
      model: 'Joint Investment',
      investors: updatedInvestors,
    });
    setInvAmount('');
    setInvOwnPct('');
    setInvProfitPct('');
  };

  const handleMarkSoldAndRealize = () => {
    if (!activeProfile) return;
    const salePrice = Math.round(Number(actualSaleInput) || activeProfile.targetSellingPrice);
    if (salePrice <= 0) return;
    const costBasis = activeSummary?.totalInvestedCapital || activeProfile.purchasePrice;
    const realized = salePrice - costBasis;

    postVoucher({
      date: getISODateOffset(0),
      type: 'Owned Property Sale',
      amount: salePrice,
      paymentMethod: 'Bank Transfer',
      accountId: distAccountId,
      propertyId: activeProfile.propertyId,
      costBasisDivested: costBasis,
      realizedProfitDelta: realized,
      description: `Final sale realized on ${activeProperty?.title || activeProfile.propertyId} (Net Profit: PKR ${realized.toLocaleString('en-PK')})`,
    });

    upsertPropertyFinancials({
      ...activeProfile,
      isSold: true,
      actualSellingPrice: salePrice,
    });
  };

  if (mode === 'investor' || mode === 'partner') {
    const isPartnerMode = mode === 'partner';
    const totalPool = investorSummary.reduce((s, i) => s + i.totalCapital, 0);
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold flex items-center gap-2">
              <PiggyBank className="w-5 h-5 text-[#CAA733]" />{' '}
              {isPartnerMode ? 'Partner Equity & Joint Venture Accounts' : 'Investor & Partner Capital Accounts'}
            </h1>
            <p className="text-xs text-[#787570] mt-0.5">
              {isPartnerMode
                ? 'Active equity partner stakes, ownership splits, and profit distributions across joint plots'
                : 'Investor capital contributions remain strictly separate from agency brokerage revenue until property profit is realized'}
            </p>
          </div>
          <button
            onClick={() => openNayiEntry({ type: 'Investment' })}
            className="px-4 py-2 rounded-xl bg-[#CAA733] text-[#111111] text-xs font-bold cursor-pointer"
          >
            + Record Capital Contribution
          </button>
        </div>

        <div className="rounded-2xl bg-[#111111] text-white border border-[#CAA733]/40 p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs text-[#CAA733]">
              {isPartnerMode ? 'Total Partner Capital Pool' : 'Total Active Syndicate & Partner Capital'}
            </div>
            <div className="text-2xl font-bold font-mono-num mt-1">{formatDisplayPKR(totalPool, true)}</div>
          </div>
          <div className="text-xs text-[#D6D2C9]">
            {investorSummary.length} {isPartnerMode ? 'partner' : 'investor & equity partner'} accounts tracked
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {investorSummary.map((item) => (
            <div
              key={item.party.id}
              className="p-5 rounded-2xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 space-y-3 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-bold">{item.party.name}</div>
                  <div className="text-[#787570]">{item.party.partyType} · {item.party.phone}</div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-[#787570]">Invested Capital</div>
                  <div className="text-base font-bold font-mono-num text-[#A88624] dark:text-[#CAA733]">
                    {formatDisplayPKR(item.totalCapital, true)}
                  </div>
                </div>
              </div>

              {item.holdings.length > 0 ? (
                <div className="space-y-2 pt-2 border-t border-[#E8E4DA] dark:border-white/10">
                  {item.holdings.map(({ pf, alloc, prop }) => (
                    <div key={pf.propertyId} className="p-3 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] flex items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold">{prop?.title || pf.propertyId}</div>
                        <div className="text-[11px] text-[#787570]">
                          Ownership: {alloc.ownershipPercent}% · Profit Share: {alloc.profitSharePercent}%
                        </div>
                      </div>
                      <div className="text-right font-mono-num">
                        <div className="font-bold">{formatDisplayPKR(alloc.investedCapital)}</div>
                        <div className="text-[11px] text-emerald-600">
                          Distributed: {formatDisplayPKR(alloc.distributedProfit)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-[#787570] py-2">No joint property allocations assigned yet.</div>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => {
                    setSelectedPartyId(item.party.id);
                    setActiveNav('party-khata');
                  }}
                  className="px-3 py-1.5 rounded-xl bg-[#CAA733] text-[#111111] font-bold cursor-pointer"
                >
                  Open Khata Statement
                </button>
                <button
                  onClick={() => openNayiEntry({ type: 'Investment', partyId: item.party.id })}
                  className="px-3 py-1.5 rounded-xl border border-[#E8E4DA] dark:border-white/10 font-semibold cursor-pointer"
                >
                  + Add Capital
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // PROPERTY-WISE ACCOUNTING MODE
  const ownershipSum = (activeProfile?.investors || []).reduce((s, i) => s + i.ownershipPercent, 0);
  const profitShareSum = (activeProfile?.investors || []).reduce((s, i) => s + i.profitSharePercent, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <Building2 className="w-5 h-5 text-[#CAA733]" />{' '}
            {mode === 'profit-distribution' ? 'Profit Distribution & Deal Settlements' : 'Property-Wise Accounting'}
          </h1>
          <p className="text-xs text-[#787570] mt-0.5">
            {mode === 'profit-distribution'
              ? 'Realized sale profit calculations, joint syndicate splits, and investor profit payouts'
              : 'Track Brokerage Amanat, Company-Owned acquisition cost & ROI, and Joint Investment syndicates per plot'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {(['All', 'Brokerage', 'Company-Owned', 'Joint Investment'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setModelFilter(m)}
              className={`px-3 py-1.5 rounded-xl font-semibold cursor-pointer ${
                modelFilter === m
                  ? 'bg-[#CAA733] text-[#111111]'
                  : 'bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 text-[#787570]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Enroll another property from CRM inventory */}
      {unenrolledProperties.length > 0 && (
        <div className="p-3.5 rounded-2xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-[#787570]">Initialize Accounting Profile:</span>
          <select
            value={enrollPropId}
            onChange={(e) => setEnrollPropId(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
          >
            <option value="">Select inventory property...</option>
            {unenrolledProperties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} ({p.phase})
              </option>
            ))}
          </select>
          <select
            value={enrollModel}
            onChange={(e) => setEnrollModel(e.target.value as PropertyAccountingModel)}
            className="px-3 py-1.5 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
          >
            <option value="Brokerage">Brokerage</option>
            <option value="Company-Owned">Company-Owned</option>
            <option value="Joint Investment">Joint Investment</option>
          </select>
          <button
            onClick={handleEnrollProperty}
            disabled={!enrollPropId}
            className="px-3.5 py-1.5 rounded-xl bg-[#CAA733] text-[#111111] font-bold disabled:opacity-50 cursor-pointer"
          >
            + Enable Property Ledger
          </button>
        </div>
      )}

      {/* Property Cards Selector */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredProfiles.map((pf) => {
          const prop = db.properties.find((p) => p.id === pf.propertyId);
          const summary = computePropertyFinancialSummary(pf);
          const selected = activeProfile?.propertyId === pf.propertyId;
          return (
            <button
              key={pf.propertyId}
              onClick={() => {
                setSelectedPropertyId(pf.propertyId);
                setActualSaleInput(String(pf.actualSellingPrice || pf.targetSellingPrice));
              }}
              className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                selected
                  ? 'bg-[#111111] text-white border-[#CAA733] shadow-md'
                  : 'bg-white dark:bg-[#161618] border-[#E8E4DA] dark:border-white/10 hover:border-[#CAA733]/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-[#CAA733]">{pf.model}</span>
                <span>{pf.isSold ? 'Sold / Realized' : 'Active'}</span>
              </div>
              <div className="text-sm font-bold mt-1 truncate">{prop?.title || pf.propertyId}</div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] font-mono-num">
                {pf.model === 'Brokerage' ? (
                  <>
                    <div>
                      <div className={selected ? 'text-[#D6D2C9]' : 'text-[#787570]'}>Target Value</div>
                      <div className="font-bold">{formatDisplayPKR(pf.targetSellingPrice)}</div>
                    </div>
                    <div>
                      <div className={selected ? 'text-[#D6D2C9]' : 'text-[#787570]'}>Amanat Held</div>
                      <div className="font-bold text-[#CAA733]">{formatDisplayPKR(pf.heldByAgencyAmanat)}</div>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <div className={selected ? 'text-[#D6D2C9]' : 'text-[#787570]'}>Total Cost</div>
                      <div className="font-bold">{formatDisplayPKR(summary.totalInvestedCapital)}</div>
                    </div>
                    <div>
                      <div className={selected ? 'text-[#D6D2C9]' : 'text-[#787570]'}>
                        {pf.isSold ? 'Realized Profit' : 'Projected Profit'}
                      </div>
                      <div className="font-bold text-emerald-500">
                        {formatDisplayPKR(pf.isSold ? summary.realizedProfit : summary.projectedProfit)} ({summary.roiPercent.toFixed(1)}%)
                      </div>
                    </div>
                  </>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Property Detailed Cost & Investor Sheet */}
      {activeProfile && activeSummary && (
        <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8E4DA] dark:border-white/10 pb-4">
            <div>
              <div className="text-xs font-semibold text-[#A88624] dark:text-[#CAA733]">
                {activeProfile.model} Accounting Ledger
              </div>
              <h2 className="font-display text-xl font-bold mt-0.5">
                {activeProperty?.title || activeProfile.propertyId}
              </h2>
              <p className="text-xs text-[#787570]">{activeProfile.notes}</p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <select
                value={activeProfile.model}
                onChange={(e) =>
                  upsertPropertyFinancials({
                    ...activeProfile,
                    model: e.target.value as PropertyAccountingModel,
                  })
                }
                className="px-3 py-1.5 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 font-semibold"
              >
                <option value="Brokerage">Model: Brokerage</option>
                <option value="Company-Owned">Model: Company-Owned</option>
                <option value="Joint Investment">Model: Joint Investment</option>
              </select>
            </div>
          </div>

          {activeProfile.model === 'Brokerage' ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04]">
                <div className="text-[#787570]">Listing Asking Value</div>
                <div className="text-xl font-bold font-mono-num mt-1">
                  {formatDisplayPKR(activeProfile.targetSellingPrice, true)}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#111111] text-white border border-[#CAA733]/40">
                <div className="text-[#CAA733] flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> Seller Amanat Held
                </div>
                <div className="text-xl font-bold font-mono-num mt-1">
                  {formatDisplayPKR(activeProfile.heldByAgencyAmanat, true)}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] flex flex-col justify-between gap-2">
                <div className="text-[#787570]">Release Token / Amanat to Seller</div>
                <button
                  onClick={() =>
                    openNayiEntry({
                      type: 'Seller Amanat Release',
                      propertyId: activeProfile.propertyId,
                      amount: activeProfile.heldByAgencyAmanat || undefined,
                      description: `Release Seller Amanat for ${activeProperty?.title || activeProfile.propertyId}`,
                    })
                  }
                  className="px-4 py-2 rounded-xl bg-[#CAA733] text-[#111111] font-bold cursor-pointer"
                >
                  Release Amanat
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Cost & ROI Summary Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04]">
                  <div className="text-[#787570]">Purchase Price</div>
                  <div className="text-base font-bold font-mono-num mt-0.5">
                    {formatDisplayPKR(activeProfile.purchasePrice, true)}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04]">
                  <div className="text-[#787570]">Other Costs</div>
                  <div className="text-base font-bold font-mono-num mt-0.5">
                    {formatDisplayPKR(activeSummary.totalExpenses, true)}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04]">
                  <div className="text-[#787570]">Total Invested Capital</div>
                  <div className="text-base font-bold font-mono-num mt-0.5">
                    {formatDisplayPKR(activeSummary.totalInvestedCapital, true)}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04]">
                  <div className="text-[#787570]">{activeProfile.isSold ? 'Actual Sale' : 'Target Sale'}</div>
                  <div className="text-base font-bold font-mono-num mt-0.5">
                    {formatDisplayPKR(activeSummary.grossSaleValue, true)}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#111111] text-white border border-[#CAA733]/40">
                  <div className="text-[#CAA733] flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5" /> {activeProfile.isSold ? 'Realized Profit' : 'Projected ROI'}
                  </div>
                  <div className="text-base font-bold font-mono-num text-emerald-400 mt-0.5">
                    {formatDisplayPKR(
                      activeProfile.isSold ? activeSummary.realizedProfit : activeSummary.projectedProfit,
                      true
                    )}{' '}
                    ({activeSummary.roiPercent.toFixed(1)}%)
                  </div>
                </div>
              </div>

              {/* Property Cost Breakdown & + Add Cost */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
                <div className="space-y-3">
                  <div className="font-bold text-sm">Itemized Property Costs</div>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {activeProfile.expenses.map((exp) => (
                      <div key={exp.id} className="flex items-center justify-between p-3 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04]">
                        <div>
                          <div className="font-semibold">{exp.category}</div>
                          <div className="text-[#787570]">{exp.date} · {exp.description}</div>
                        </div>
                        <div className="font-mono-num font-bold">{formatDisplayPKR(exp.amount, true)}</div>
                      </div>
                    ))}
                  </div>

                  <form onSubmit={handleAddCost} className="p-3.5 rounded-xl border border-[#E8E4DA] dark:border-white/10 space-y-2">
                    <div className="font-semibold">+ Add Property Cost (Registration / Development / Maintenance)</div>
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={expCategory}
                        onChange={(e) => setExpCategory(e.target.value as PropertyExpenseItem['category'])}
                        className="px-2.5 py-1.5 rounded-lg bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
                      >
                        <option>Registration</option>
                        <option>Development Charges</option>
                        <option>Transfer Fee</option>
                        <option>Marketing</option>
                        <option>Maintenance</option>
                        <option>Other</option>
                      </select>
                      <input
                        type="number"
                        required
                        value={expAmount}
                        onChange={(e) => setExpAmount(e.target.value)}
                        placeholder="Amount (PKR)"
                        className="px-2.5 py-1.5 rounded-lg bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 font-mono-num"
                      />
                    </div>
                    <div className="flex gap-2">
                      <input
                        required
                        value={expDesc}
                        onChange={(e) => setExpDesc(e.target.value)}
                        placeholder="Cost description..."
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
                      />
                      <select
                        value={expAccountId}
                        onChange={(e) => setExpAccountId(e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
                      >
                        <option value="">Cost Log Only</option>
                        {db.ledgerAccounts.map((a) => (
                          <option key={a.id} value={a.id}>
                            Pay from {a.name}
                          </option>
                        ))}
                      </select>
                      <button type="submit" className="px-3 py-1.5 rounded-lg bg-[#CAA733] text-[#111111] font-bold cursor-pointer">
                        Add
                      </button>
                    </div>
                  </form>
                </div>

                {/* Sale Realization & Profit Distribution */}
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10 space-y-3">
                    <div className="font-bold text-sm flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#CAA733]" /> Sale &amp; Realized Profit Settlement
                    </div>
                    {!activeProfile.isSold ? (
                      <div className="flex flex-wrap gap-2">
                        <input
                          type="number"
                          value={actualSaleInput || activeProfile.targetSellingPrice}
                          onChange={(e) => setActualSaleInput(e.target.value)}
                          className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 font-mono-num"
                        />
                        <select
                          value={distAccountId}
                          onChange={(e) => setDistAccountId(e.target.value)}
                          className="px-3 py-2 rounded-xl bg-white dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
                        >
                          {db.ledgerAccounts.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name}
                            </option>
                          ))}
                        </select>
                        <button
                          onClick={handleMarkSoldAndRealize}
                          className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer"
                        >
                          Mark Sold &amp; Realize Profit
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="text-emerald-700 dark:text-emerald-400 font-semibold">
                          Sold for {formatDisplayPKR(activeProfile.actualSellingPrice || 0, true)} · Realized Net Profit:{' '}
                          {formatDisplayPKR(activeSummary.realizedProfit, true)}
                        </div>
                        {activeProfile.investors.length > 0 && activeSummary.realizedProfit > 0 && (
                          <button
                            onClick={() => {
                              const res = distributeInvestorProfit(
                                activeProfile.propertyId,
                                activeSummary.realizedProfit,
                                distAccountId,
                                getISODateOffset(0)
                              );
                              if (!res.ok && res.error) pushToast({ type: 'error', title: res.error });
                            }}
                            className="px-4 py-2 rounded-xl bg-[#CAA733] text-[#111111] font-bold cursor-pointer"
                          >
                            Distribute Realized Profit to Investors
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Syndicate / Joint Investor Table */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm">Joint Investors &amp; Profit Splits</span>
                      <span className="text-[11px] font-mono-num text-[#787570]">
                        Ownership: {ownershipSum.toFixed(1)}% · Profit Share: {profitShareSum.toFixed(1)}%
                      </span>
                    </div>

                    {activeProfile.investors.map((inv) => (
                      <div key={inv.id} className="p-3 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] flex items-center justify-between">
                        <div>
                          <div className="font-bold">{inv.investorName}</div>
                          <div className="text-[11px] text-[#787570]">
                            Ownership: {inv.ownershipPercent}% · Profit Share: {inv.profitSharePercent}%
                          </div>
                        </div>
                        <div className="text-right font-mono-num">
                          <div className="font-bold">{formatDisplayPKR(inv.investedCapital, true)}</div>
                          <div className="text-[11px] text-emerald-600">
                            Profit Distributed: {formatDisplayPKR(inv.distributedProfit)}
                          </div>
                        </div>
                      </div>
                    ))}

                    <form onSubmit={handleAddInvestorCapital} className="p-3.5 rounded-xl border border-[#E8E4DA] dark:border-white/10 space-y-2">
                      <div className="font-semibold flex items-center gap-1">
                        <Plus className="w-3.5 h-3.5 text-[#CAA733]" /> Add Investor / Capital Contribution
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={invPartyId}
                          onChange={(e) => setInvPartyId(e.target.value)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
                        >
                          {db.parties.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({p.partyType})
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          required
                          value={invAmount}
                          onChange={(e) => setInvAmount(e.target.value)}
                          placeholder="Capital Amount (PKR)"
                          className="px-2.5 py-1.5 rounded-lg bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 font-mono-num"
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="number"
                          step="0.1"
                          value={invOwnPct}
                          onChange={(e) => setInvOwnPct(e.target.value)}
                          placeholder="Ownership %"
                          className="px-2.5 py-1.5 rounded-lg bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 font-mono-num"
                        />
                        <input
                          type="number"
                          step="0.1"
                          value={invProfitPct}
                          onChange={(e) => setInvProfitPct(e.target.value)}
                          placeholder="Profit Share %"
                          className="px-2.5 py-1.5 rounded-lg bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 font-mono-num"
                        />
                        <button type="submit" className="px-3 py-1.5 rounded-lg bg-[#CAA733] text-[#111111] font-bold cursor-pointer">
                          Invest Capital
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
