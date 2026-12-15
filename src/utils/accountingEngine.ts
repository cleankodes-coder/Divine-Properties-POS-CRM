import {
  CRMDatabase,
  LedgerAccount,
  LedgerPaymentMethod,
  LedgerVoucher,
  PartyAccount,
  PropertyFinancialProfile,
  VoucherStatus,
  VoucherType,
} from '../types/crm';

export interface CreateVoucherInput {
  date: string;
  type: VoucherType;
  amount: number;
  paymentMethod: LedgerPaymentMethod;
  accountId?: string;
  toAccountId?: string;
  partyId?: string;
  counterPartyId?: string;
  propertyId?: string;
  dealId?: string;
  paymentId?: string;
  commissionId?: string;
  employeeId?: string;
  expenseCategory?: string;
  notebookPageRef?: string;
  isHistorical?: boolean;
  description: string;
  createdBy: string;
  approvedBy?: string;
  status?: VoucherStatus;
  submissionKey?: string;
  // Behavioral flags
  reducesReceivable?: boolean; // For Paisa Mila / Direct Buyer-Seller
  reducesPayable?: boolean; // For Paisa Diya
  heldAsAmanat?: boolean; // For Token Received / Paisa Mila held on behalf of Seller
  isCommissionReceipt?: boolean; // For Paisa Mila / Commission collection
  agentShareAmount?: number; // For Commission collection split to counterParty (agent)
  isAdvanceRecovery?: boolean; // For Agent Advance deduction/return
  isCapitalReturn?: boolean; // For Investor Distribution returning principal vs profit
  costBasisDivested?: number; // For Owned Property Sale
  realizedProfitDelta?: number; // For Owned Property Sale
}

export interface VoucherBuildResult {
  ok: boolean;
  voucher?: LedgerVoucher;
  error?: string;
}

export function generateNextVoucherNo(vouchers: LedgerVoucher[], dateStr: string): string {
  const year = (dateStr || new Date().toISOString().slice(0, 10)).slice(0, 4);
  const prefix = `VCH-${year}-`;
  let maxSeq = 0;
  for (const v of vouchers) {
    if (v.voucherNo?.startsWith(prefix)) {
      const n = parseInt(v.voucherNo.slice(prefix.length), 10);
      if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(4, '0')}`;
}

export function buildVoucherFromInput(
  input: CreateVoucherInput,
  existingVouchers: LedgerVoucher[]
): VoucherBuildResult {
  const amount = Math.round(input.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, error: 'Amount must be greater than PKR 0.' };
  }

  if (input.submissionKey) {
    const dup = existingVouchers.find(
      (v) => v.submissionKey === input.submissionKey && v.status !== 'Reversed'
    );
    if (dup) {
      return {
        ok: false,
        error: `Duplicate submission prevented (${dup.voucherNo} already recorded).`,
      };
    }
  }

  if (input.type === 'Cash to Bank' || input.type === 'Bank to Cash') {
    if (!input.accountId || !input.toAccountId) {
      return { ok: false, error: 'Select both source and destination accounts for transfer.' };
    }
    if (input.accountId === input.toAccountId) {
      return { ok: false, error: 'Source and destination accounts cannot be the same.' };
    }
  }

  let cashInDelta = 0;
  let cashOutDelta = 0;
  let receivableDelta = 0;
  let payableDelta = 0;
  let counterPartyPayableDelta = 0;
  let amanatDelta = 0;
  let agencyRevenueDelta = 0;
  let agencyExpenseDelta = 0;
  let agentAdvanceDelta = 0;
  let propertyInvestmentDelta = 0;
  let investorCapitalDelta = 0;

  switch (input.type) {
    case 'Paisa Mila': {
      cashInDelta = amount;
      if (input.heldAsAmanat) {
        amanatDelta = amount;
        if (input.reducesReceivable) receivableDelta = -amount;
      } else if (input.isCommissionReceipt) {
        const agentShare = Math.min(amount, Math.max(0, Math.round(input.agentShareAmount || 0)));
        agencyRevenueDelta = amount - agentShare;
        counterPartyPayableDelta = agentShare;
        if (input.reducesReceivable) receivableDelta = -amount;
      } else if (input.reducesReceivable !== false && input.partyId) {
        // Default collecting money from a party reduces their receivable (Lena Hai) without double-counting revenue
        receivableDelta = -amount;
      } else {
        // General agency receipt if no party receivable selected
        agencyRevenueDelta = amount;
      }
      break;
    }

    case 'Paisa Diya': {
      cashOutDelta = amount;
      if (input.reducesPayable !== false && input.partyId) {
        payableDelta = -amount;
      }
      break;
    }

    case 'Lena Hai': {
      // Receivable due created: NO cash movement!
      receivableDelta = amount;
      break;
    }

    case 'Dena Hai': {
      // Payable due created: NO cash movement!
      payableDelta = amount;
      break;
    }

    case 'Kharcha': {
      cashOutDelta = amount;
      agencyExpenseDelta = amount;
      break;
    }

    case 'Token Received': {
      cashInDelta = amount;
      // Brokerage tokens held on behalf of seller are Client Funds Held (Amanat) by default
      if (input.heldAsAmanat !== false) {
        amanatDelta = amount;
      }
      if (input.reducesReceivable) {
        receivableDelta = -amount;
      }
      break;
    }

    case 'Seller Amanat Release': {
      // Releasing held seller funds reduces Cash/Bank and reduces Amanat without touching buyer balance
      cashOutDelta = amount;
      amanatDelta = -amount;
      break;
    }

    case 'Direct Buyer-Seller': {
      // Direct settlement between buyer and seller: ZERO agency cash/bank movement!
      if (input.reducesReceivable !== false && input.partyId) {
        receivableDelta = -amount;
      }
      break;
    }

    case 'Investment': {
      // Investor capital contribution is equity/pool capital, NEVER agency revenue!
      cashInDelta = amount;
      investorCapitalDelta = amount;
      if (input.propertyId) {
        propertyInvestmentDelta = amount;
      }
      break;
    }

    case 'Investor Distribution': {
      cashOutDelta = amount;
      if (input.isCapitalReturn) {
        investorCapitalDelta = -amount;
      }
      break;
    }

    case 'Commission': {
      cashInDelta = amount;
      const agentShare = Math.min(amount, Math.max(0, Math.round(input.agentShareAmount || 0)));
      agencyRevenueDelta = amount - agentShare;
      if (agentShare > 0) {
        if (input.counterPartyId) {
          counterPartyPayableDelta = agentShare;
        } else {
          // If no separate agent party passed, still deduct agent share from agency net profit
          // and track via commission register
        }
      }
      break;
    }

    case 'Agent Advance': {
      if (input.isAdvanceRecovery) {
        cashInDelta = input.paymentMethod === 'Journal' ? 0 : amount;
        agentAdvanceDelta = -amount;
      } else {
        cashOutDelta = amount;
        agentAdvanceDelta = amount;
      }
      break;
    }

    case 'Cash to Bank':
    case 'Bank to Cash': {
      // Contra transfer: moves funds from accountId -> toAccountId with ZERO profit/loss impact
      cashOutDelta = amount;
      cashInDelta = amount;
      break;
    }

    case 'Owned Property Purchase': {
      cashOutDelta = amount;
      propertyInvestmentDelta = amount;
      break;
    }

    case 'Owned Property Sale': {
      cashInDelta = amount;
      propertyInvestmentDelta = -(input.costBasisDivested || 0);
      agencyRevenueDelta = input.realizedProfitDelta || 0;
      break;
    }
  }

  const nowIso = new Date().toISOString();
  const voucherNo = generateNextVoucherNo(existingVouchers, input.date);
  const voucher: LedgerVoucher = {
    id: `VCHID-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`,
    voucherNo,
    date: input.date,
    timestamp: `${input.date}T${nowIso.slice(11)}`,
    type: input.type,
    status: input.status || 'Posted',
    amount,
    paymentMethod: input.paymentMethod,
    accountId: input.accountId,
    toAccountId: input.toAccountId,
    partyId: input.partyId,
    counterPartyId: input.counterPartyId,
    propertyId: input.propertyId,
    dealId: input.dealId,
    paymentId: input.paymentId,
    commissionId: input.commissionId,
    employeeId: input.employeeId,
    expenseCategory: input.expenseCategory,
    notebookPageRef: input.notebookPageRef,
    isHistorical: input.isHistorical,
    isCommissionReceipt: input.isCommissionReceipt,
    description: input.description,
    createdBy: input.createdBy,
    approvedBy: input.approvedBy || (input.status === 'Draft' ? undefined : input.createdBy),
    submissionKey: input.submissionKey,
    cashInDelta,
    cashOutDelta,
    receivableDelta,
    payableDelta,
    counterPartyPayableDelta,
    amanatDelta,
    agencyRevenueDelta,
    agencyExpenseDelta,
    agentAdvanceDelta,
    propertyInvestmentDelta,
    investorCapitalDelta,
  };

  return { ok: true, voucher };
}

export function createReversalVoucher(
  original: LedgerVoucher,
  reason: string,
  actorName: string,
  existingVouchers: LedgerVoucher[],
  reversalDate?: string
): { ok: boolean; updatedOriginal?: LedgerVoucher; reversalVoucher?: LedgerVoucher; error?: string } {
  if (original.status === 'Draft') {
    return { ok: false, error: 'Draft vouchers have not been posted and can be edited or discarded directly.' };
  }
  if (original.status === 'Reversed' || original.reversedByVoucherId) {
    return { ok: false, error: `Voucher ${original.voucherNo} has already been reversed.` };
  }
  if (original.isReversal) {
    return { ok: false, error: 'Cannot reverse a reversal voucher.' };
  }

  const date = reversalDate || new Date().toISOString().slice(0, 10);
  const voucherNo = generateNextVoucherNo(existingVouchers, date);
  const reversalVoucher: LedgerVoucher = {
    ...original,
    id: `REV-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`,
    voucherNo,
    date,
    timestamp: new Date().toISOString(),
    status: 'Posted',
    isReversal: true,
    linkedVoucherId: original.id,
    reversedByVoucherId: undefined,
    reversalReason: reason,
    submissionKey: undefined,
    description: `REVERSAL of ${original.voucherNo}: ${reason}`,
    createdBy: actorName,
    approvedBy: actorName,
    cashInDelta: -original.cashInDelta,
    cashOutDelta: -original.cashOutDelta,
    receivableDelta: -original.receivableDelta,
    payableDelta: -original.payableDelta,
    counterPartyPayableDelta: -(original.counterPartyPayableDelta || 0),
    amanatDelta: -original.amanatDelta,
    agencyRevenueDelta: -original.agencyRevenueDelta,
    agencyExpenseDelta: -original.agencyExpenseDelta,
    agentAdvanceDelta: -original.agentAdvanceDelta,
    propertyInvestmentDelta: -original.propertyInvestmentDelta,
    investorCapitalDelta: -original.investorCapitalDelta,
  };

  const updatedOriginal: LedgerVoucher = {
    ...original,
    status: 'Reversed',
    reversedByVoucherId: reversalVoucher.id,
    reversalReason: reason,
  };

  return { ok: true, updatedOriginal, reversalVoucher };
}

export interface ComputedAccountBalance {
  account: LedgerAccount;
  openingBalance: number;
  totalIn: number;
  totalOut: number;
  closingBalance: number;
}

export function computeAccountBalances(
  accounts: LedgerAccount[],
  vouchers: LedgerVoucher[],
  asOfDate?: string
): ComputedAccountBalance[] {
  const activeVouchers = vouchers.filter(
    (v) => v.status !== 'Draft' && (!asOfDate || v.date <= asOfDate)
  );

  return accounts.map((account) => {
    let totalIn = 0;
    let totalOut = 0;

    for (const v of activeVouchers) {
      const isTransfer = v.type === 'Cash to Bank' || v.type === 'Bank to Cash';
      if (isTransfer) {
        if (v.toAccountId === account.id) totalIn += v.cashInDelta;
        if (v.accountId === account.id) totalOut += v.cashOutDelta;
      } else if (v.accountId === account.id) {
        totalIn += v.cashInDelta;
        totalOut += v.cashOutDelta;
      }
    }

    const closingBalance = account.openingBalance + totalIn - totalOut;
    return {
      account,
      openingBalance: account.openingBalance,
      totalIn,
      totalOut,
      closingBalance,
    };
  });
}

export interface ComputedPartyLedger {
  party: PartyAccount;
  openingReceivable: number;
  openingPayable: number;
  totalReceivableAdded: number;
  totalReceivableCollected: number;
  totalPayableAdded: number;
  totalPayablePaid: number;
  currentReceivable: number; // Lena Hai (>0)
  currentPayable: number; // Dena Hai (>0)
  netPosition: number; // positive = party owes us, negative = we owe party
  vouchers: LedgerVoucher[];
  lastActivityDate?: string;
}

export function computePartyLedgers(
  parties: PartyAccount[],
  vouchers: LedgerVoucher[],
  asOfDate?: string
): ComputedPartyLedger[] {
  const posted = vouchers.filter(
    (v) => v.status !== 'Draft' && (!asOfDate || v.date <= asOfDate)
  );

  return parties.map((party) => {
    let recBalance = party.openingReceivable;
    let payBalance = party.openingPayable;
    let totalReceivableAdded = party.openingReceivable;
    let totalReceivableCollected = 0;
    let totalPayableAdded = party.openingPayable;
    let totalPayablePaid = 0;
    const partyVouchers: LedgerVoucher[] = [];

    for (const v of posted) {
      const isPrimary = v.partyId === party.id;
      const isCounter = v.counterPartyId === party.id;
      if (!isPrimary && !isCounter) continue;
      partyVouchers.push(v);

      if (isPrimary) {
        recBalance += v.receivableDelta;
        if (v.receivableDelta > 0) totalReceivableAdded += v.receivableDelta;
        if (v.receivableDelta < 0) totalReceivableCollected += Math.abs(v.receivableDelta);

        payBalance += v.payableDelta;
        if (v.payableDelta > 0) totalPayableAdded += v.payableDelta;
        if (v.payableDelta < 0) totalPayablePaid += Math.abs(v.payableDelta);
      }

      if (isCounter && v.counterPartyPayableDelta) {
        payBalance += v.counterPartyPayableDelta;
        if (v.counterPartyPayableDelta > 0) totalPayableAdded += v.counterPartyPayableDelta;
        if (v.counterPartyPayableDelta < 0) totalPayablePaid += Math.abs(v.counterPartyPayableDelta);
      }
    }

    // Net offset if party has both receivable and payable? Keep explicit Lena Hai vs Dena Hai clamped cleanly:
    const currentReceivable = Math.max(0, recBalance);
    const currentPayable = Math.max(0, payBalance);
    const sortedDates = partyVouchers.map((x) => x.date).sort();

    return {
      party,
      openingReceivable: party.openingReceivable,
      openingPayable: party.openingPayable,
      totalReceivableAdded,
      totalReceivableCollected,
      totalPayableAdded,
      totalPayablePaid,
      currentReceivable,
      currentPayable,
      netPosition: currentReceivable - currentPayable,
      vouchers: partyVouchers.sort((a, b) => (a.date === b.date ? b.timestamp.localeCompare(a.timestamp) : b.date.localeCompare(a.date))),
      lastActivityDate: sortedDates[sortedDates.length - 1],
    };
  });
}

export interface RoznamchaRow {
  voucher: LedgerVoucher;
  moneyIn: number;
  moneyOut: number;
  runningBalance: number;
  isNonCashNote: boolean;
}

export function computeRoznamchaRows(
  accounts: LedgerAccount[],
  vouchers: LedgerVoucher[],
  options?: {
    dateStart?: string;
    dateEnd?: string;
    accountIdFilter?: string;
    accountTypeFilter?: 'All' | 'Cash' | 'Bank';
    includeNonCash?: boolean;
  }
): {
  openingBalance: number;
  closingBalance: number;
  totalIn: number;
  totalOut: number;
  rows: RoznamchaRow[];
} {
  const matchingAccountIds = new Set(
    accounts
      .filter((a) => {
        if (options?.accountIdFilter && a.id !== options.accountIdFilter) return false;
        if (options?.accountTypeFilter && options.accountTypeFilter !== 'All' && a.type !== options.accountTypeFilter) return false;
        return true;
      })
      .map((a) => a.id)
  );

  const initialOpening = accounts
    .filter((a) => matchingAccountIds.has(a.id))
    .reduce((sum, a) => sum + a.openingBalance, 0);

  const sortedPosted = [...vouchers]
    .filter((v) => v.status !== 'Draft')
    .sort((a, b) => (a.date === b.date ? a.timestamp.localeCompare(b.timestamp) : a.date.localeCompare(b.date)));

  let openingBalance = initialOpening;
  let running = initialOpening;
  let totalIn = 0;
  let totalOut = 0;
  const rows: RoznamchaRow[] = [];

  for (const v of sortedPosted) {
    const isTransfer = v.type === 'Cash to Bank' || v.type === 'Bank to Cash';
    let inAmt = 0;
    let outAmt = 0;

    if (isTransfer) {
      if (v.toAccountId && matchingAccountIds.has(v.toAccountId)) inAmt = v.cashInDelta;
      if (v.accountId && matchingAccountIds.has(v.accountId)) outAmt = v.cashOutDelta;
    } else if (v.accountId && matchingAccountIds.has(v.accountId)) {
      inAmt = v.cashInDelta;
      outAmt = v.cashOutDelta;
    }

    const touchesSelectedAccounts = inAmt !== 0 || outAmt !== 0;
    const isNonCash = v.cashInDelta === 0 && v.cashOutDelta === 0;

    if (options?.dateStart && v.date < options.dateStart) {
      openingBalance += inAmt - outAmt;
      running = openingBalance;
      continue;
    }
    if (options?.dateEnd && v.date > options.dateEnd) {
      continue;
    }

    if (!touchesSelectedAccounts && !(options?.includeNonCash && isNonCash && !options?.accountIdFilter && (!options?.accountTypeFilter || options.accountTypeFilter === 'All'))) {
      continue;
    }

    running += inAmt - outAmt;
    totalIn += inAmt;
    totalOut += outAmt;

    rows.push({
      voucher: v,
      moneyIn: inAmt,
      moneyOut: outAmt,
      runningBalance: running,
      isNonCashNote: isNonCash,
    });
  }

  return {
    openingBalance,
    closingBalance: running,
    totalIn,
    totalOut,
    rows,
  };
}

export interface PropertyFinancialSummary {
  profile: PropertyFinancialProfile;
  totalExpenses: number;
  totalInvestedCapital: number;
  grossSaleValue: number;
  projectedProfit: number;
  realizedProfit: number;
  roiPercent: number;
  totalInvestorCapital: number;
  totalDistributedProfit: number;
}

export function computePropertyFinancialSummary(profile: PropertyFinancialProfile): PropertyFinancialSummary {
  const totalExpenses = profile.expenses.reduce((s, e) => s + e.amount, 0);
  const totalInvestedCapital = profile.purchasePrice + totalExpenses;
  const saleBase = profile.isSold && profile.actualSellingPrice ? profile.actualSellingPrice : profile.targetSellingPrice;
  const projectedProfit = saleBase - totalInvestedCapital;
  const realizedProfit = profile.isSold && profile.actualSellingPrice ? profile.actualSellingPrice - totalInvestedCapital : 0;
  const roiPercent = totalInvestedCapital > 0 ? (projectedProfit / totalInvestedCapital) * 100 : 0;
  const totalInvestorCapital = profile.investors.reduce((s, inv) => s + inv.investedCapital, 0);
  const totalDistributedProfit = profile.investors.reduce((s, inv) => s + inv.distributedProfit, 0);

  return {
    profile,
    totalExpenses,
    totalInvestedCapital,
    grossSaleValue: saleBase,
    projectedProfit,
    realizedProfit,
    roiPercent,
    totalInvestorCapital,
    totalDistributedProfit,
  };
}

export interface ExecutiveFinancialOverview {
  totalCashAvailable: number;
  totalBankBalance: number;
  totalFunds: number;
  spendableAgencyFunds: number;
  clientFundsHeldAmanat: number;
  investorPoolCapitalHeld: number;
  periodCollections: number;
  periodPayments: number;
  todaysCollections: number;
  todaysPayments: number;
  totalReceivablesLenaHai: number;
  totalPayablesDenaHai: number;
  investmentInProperties: number;
  commissionEarnedGross: number;
  commissionCollected: number;
  commissionPending: number;
  periodOfficeExpenses: number;
  totalOfficeExpensesAllTime: number;
  netBusinessProfitAllTime: number;
  netBusinessProfitPeriod: number;
  totalAgentAdvancesOutstanding: number;
  accountBalances: ComputedAccountBalance[];
  partyLedgers: ComputedPartyLedger[];
}

export function computeExecutiveFinancials(
  db: Pick<
    CRMDatabase,
    'ledgerAccounts' | 'parties' | 'vouchers' | 'propertyFinancials' | 'commissions' | 'deals'
  >,
  rangeStart: string,
  rangeEnd: string,
  todayStr: string
): ExecutiveFinancialOverview {
  const accounts = db.ledgerAccounts || [];
  const parties = db.parties || [];
  const vouchers = db.vouchers || [];
  const propertyFinancials = db.propertyFinancials || [];

  const accountBalances = computeAccountBalances(accounts, vouchers);
  const totalCashAvailable = accountBalances
    .filter((a) => a.account.type === 'Cash')
    .reduce((s, a) => s + a.closingBalance, 0);
  const totalBankBalance = accountBalances
    .filter((a) => a.account.type === 'Bank')
    .reduce((s, a) => s + a.closingBalance, 0);
  const totalFunds = totalCashAvailable + totalBankBalance;

  const posted = vouchers.filter((v) => v.status !== 'Draft');

  let clientFundsHeldAmanat = 0;
  let investorPoolCapitalHeld = 0;
  let periodCollections = 0;
  let periodPayments = 0;
  let todaysCollections = 0;
  let todaysPayments = 0;
  let totalOfficeExpensesAllTime = 0;
  let periodOfficeExpenses = 0;
  let netBusinessProfitAllTime = 0;
  let netBusinessProfitPeriod = 0;
  let totalAgentAdvancesOutstanding = 0;

  for (const v of posted) {
    clientFundsHeldAmanat += v.amanatDelta;
    investorPoolCapitalHeld += v.investorCapitalDelta;
    totalOfficeExpensesAllTime += v.agencyExpenseDelta;
    totalAgentAdvancesOutstanding += v.agentAdvanceDelta;
    netBusinessProfitAllTime += v.agencyRevenueDelta - v.agencyExpenseDelta;

    const isContra = v.type === 'Cash to Bank' || v.type === 'Bank to Cash';
    if (v.date === todayStr && !isContra) {
      todaysCollections += v.cashInDelta;
      todaysPayments += v.cashOutDelta;
    }

    if (v.date >= rangeStart && v.date <= rangeEnd) {
      if (!isContra) {
        periodCollections += v.cashInDelta;
        periodPayments += v.cashOutDelta;
      }
      periodOfficeExpenses += v.agencyExpenseDelta;
      netBusinessProfitPeriod += v.agencyRevenueDelta - v.agencyExpenseDelta;
    }
  }

  clientFundsHeldAmanat = Math.max(0, clientFundsHeldAmanat);
  investorPoolCapitalHeld = Math.max(0, investorPoolCapitalHeld);
  totalAgentAdvancesOutstanding = Math.max(0, totalAgentAdvancesOutstanding);
  const spendableAgencyFunds = totalFunds - clientFundsHeldAmanat;

  const partyLedgers = computePartyLedgers(parties, vouchers);
  const totalReceivablesLenaHai = partyLedgers.reduce((s, p) => s + p.currentReceivable, 0);
  const totalPayablesDenaHai = partyLedgers.reduce((s, p) => s + p.currentPayable, 0);

  // Investment in active (unsold) Company-Owned & Joint Investment properties
  const investmentInProperties = propertyFinancials
    .filter((pf) => pf.model !== 'Brokerage' && !pf.isSold)
    .reduce((s, pf) => s + computePropertyFinancialSummary(pf).totalInvestedCapital, 0);

  // Commission totals from both CRM commissions and unlinked voucher commissions (zero double-counting)
  const unlinkedVoucherCommissions = posted
    .filter((v) => (v.type === 'Commission' || v.isCommissionReceipt) && !v.commissionId)
    .reduce((s, v) => s + v.cashInDelta, 0);
  const commissionEarnedGross =
    db.commissions.reduce((s, c) => s + c.grossCommission, 0) + unlinkedVoucherCommissions;
  const commissionCollected =
    db.commissions.reduce((s, c) => s + c.collectedAmount, 0) + unlinkedVoucherCommissions;
  const commissionPending = Math.max(0, commissionEarnedGross - commissionCollected);

  return {
    totalCashAvailable,
    totalBankBalance,
    totalFunds,
    spendableAgencyFunds,
    clientFundsHeldAmanat,
    investorPoolCapitalHeld,
    periodCollections,
    periodPayments,
    todaysCollections,
    todaysPayments,
    totalReceivablesLenaHai,
    totalPayablesDenaHai,
    investmentInProperties,
    commissionEarnedGross,
    commissionCollected,
    commissionPending,
    periodOfficeExpenses,
    totalOfficeExpensesAllTime,
    netBusinessProfitAllTime,
    netBusinessProfitPeriod,
    totalAgentAdvancesOutstanding,
    accountBalances,
    partyLedgers,
  };
}
