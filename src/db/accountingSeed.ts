import {
  BusinessSettings,
  CRMDatabase,
  DailyClosingRecord,
  InstallmentScheduleItem,
  LedgerAccount,
  LedgerVoucher,
  PartyAccount,
  PropertyFinancialProfile,
  RecurringExpenseTemplate,
} from '../types/crm';
import { buildVoucherFromInput } from '../utils/accountingEngine';
import { getISODateOffset } from '../utils/currency';

export const DEFAULT_EXPENSE_CATEGORIES: string[] = [
  'Office Rent',
  'Employee Salaries',
  'Electricity',
  'Internet',
  'Fuel',
  'Property Marketing',
  'Facebook Advertising',
  'Portal Subscriptions',
  'Site Visits',
  'Office Maintenance',
  'Refreshments',
  'Agent Advances',
  'Miscellaneous',
];

export function upgradeSettingsToV2(settings: Partial<BusinessSettings>): BusinessSettings {
  return {
    ...(settings as BusinessSettings),
    introMode: settings.introMode || 'every_launch',
    motionPreset: settings.motionPreset || 'premium',
    privacyMode: settings.privacyMode ?? false,
    numberDisplayMode: settings.numberDisplayMode || 'compact',
    expenseCategories:
      settings.expenseCategories && settings.expenseCategories.length > 0
        ? settings.expenseCategories
        : [...DEFAULT_EXPENSE_CATEGORIES],
  };
}

export function createV2AccountingState(baseDb: CRMDatabase): Pick<
  CRMDatabase,
  | 'ledgerAccounts'
  | 'parties'
  | 'vouchers'
  | 'recurringExpenses'
  | 'dailyClosings'
  | 'propertyFinancials'
  | 'installmentSchedules'
> {
  const ledgerAccounts: LedgerAccount[] = [
    {
      id: 'ACC-CASH-OFFICE',
      name: 'Office Safe Cash',
      type: 'Cash',
      openingBalance: 1_850_000,
      openingDate: getISODateOffset(-45),
      active: true,
    },
    {
      id: 'ACC-CASH-PETTY',
      name: 'Petty Cash Drawer',
      type: 'Cash',
      openingBalance: 125_000,
      openingDate: getISODateOffset(-45),
      active: true,
    },
    {
      id: 'ACC-BANK-MEEZAN',
      name: 'Meezan Bank — DHA Phase 2',
      type: 'Bank',
      bankName: 'Meezan Bank',
      accountNumber: '0218-0104829103',
      openingBalance: 12_400_000,
      openingDate: getISODateOffset(-45),
      active: true,
    },
    {
      id: 'ACC-BANK-HBL',
      name: 'HBL Business Current',
      type: 'Bank',
      bankName: 'Habib Bank Limited',
      accountNumber: '1492-7901442801',
      openingBalance: 6_200_000,
      openingDate: getISODateOffset(-45),
      active: true,
    },
  ];

  const parties: PartyAccount[] = [
    {
      id: 'PARTY-HAMZA',
      name: 'Muhammad Hamza',
      partyType: 'Investor',
      phone: '+92 300 5558120',
      whatsapp: '+92 300 5558120',
      city: 'Islamabad',
      notes: 'Priority Property Investor — DHA Phase 2 & Phase 3 joint holdings and installment receivables.',
      openingReceivable: 0,
      openingPayable: 0,
      createdAt: getISODateOffset(-60),
    },
    {
      id: 'PARTY-ZAFAR',
      name: 'Zafar Iqbal Qureshi',
      partyType: 'Investor',
      phone: '+92 333 5120984',
      city: 'Islamabad',
      notes: 'Co-investor in DHA Phase 2 Sector C Commercial Joint Venture.',
      openingReceivable: 0,
      openingPayable: 0,
      createdAt: getISODateOffset(-60),
    },
    {
      id: 'PARTY-DIVINE-EQUITY',
      name: 'Divine Properties Equity Pool',
      partyType: 'Partner',
      phone: '+92 339 9113500',
      city: 'Islamabad',
      notes: 'Agency internal principal investment equity account.',
      openingReceivable: 0,
      openingPayable: 0,
      createdAt: getISODateOffset(-90),
    },
    {
      id: 'PARTY-DEALER-TARIQ',
      name: 'Malik Tariq Associates',
      partyType: 'Dealer',
      phone: '+92 321 5193340',
      city: 'Islamabad',
      notes: 'Partner real estate brokerage in DHA Phase 2 & 3.',
      openingReceivable: 0,
      openingPayable: 0,
      createdAt: getISODateOffset(-40),
    },
    {
      id: 'PARTY-DEALER-WAQAR',
      name: 'Waqar Estate & Builders',
      partyType: 'Dealer',
      phone: '+92 301 5842219',
      city: 'Rawalpindi',
      notes: 'Co-brokerage dealer — DHA Valley & AGOCHS files.',
      openingReceivable: 0,
      openingPayable: 0,
      createdAt: getISODateOffset(-35),
    },
    {
      id: 'PARTY-VENDOR-CHAUDHRY',
      name: 'Chaudhry Construction & Land Prep',
      partyType: 'Vendor',
      phone: '+92 345 5019283',
      city: 'Islamabad',
      notes: 'Plot leveling, boundary demarcation, and site maintenance contractor.',
      openingReceivable: 0,
      openingPayable: 0,
      createdAt: getISODateOffset(-30),
    },
    {
      id: 'PARTY-SELLER-REHMAN',
      name: 'Brig. (R) Abdur Rehman',
      partyType: 'Seller',
      phone: '+92 300 8514420',
      city: 'Islamabad',
      notes: 'Plot owner — DHA Phase 3 Sector L & Sector F.',
      openingReceivable: 0,
      openingPayable: 0,
      createdAt: getISODateOffset(-25),
    },
  ];

  // Link Employees as PartyAccounts so Agent Commissions & Advances appear cleanly in Party Khata
  for (const emp of baseDb.employees) {
    parties.push({
      id: `PARTY-${emp.id}`,
      name: emp.name,
      partyType: 'Employee',
      phone: emp.phone,
      city: 'Islamabad',
      notes: `${emp.designation} (${emp.role})`,
      linkedEmployeeId: emp.id,
      openingReceivable: 0,
      openingPayable: 0,
      createdAt: emp.joinedDate,
    });
  }

  // Link Sara Malik and first 18 active leads as PartyAccounts
  const featuredLeads = baseDb.leads.slice(0, 18);
  for (const lead of featuredLeads) {
    parties.push({
      id: `PARTY-${lead.id}`,
      name: lead.fullName,
      partyType:
        lead.category === 'Seller' || lead.category === 'Property Owner'
          ? 'Seller'
          : lead.category === 'Investor'
          ? 'Investor'
          : 'Buyer',
      phone: lead.phone,
      whatsapp: lead.whatsapp,
      city: lead.city,
      linkedLeadId: lead.id,
      notes: `${lead.category} · ${lead.preferredPhase} ${lead.preferredSector}`,
      openingReceivable: 0,
      openingPayable: 0,
      createdAt: lead.createdAt.slice(0, 10),
    });
  }

  const vouchers: LedgerVoucher[] = [];
  const pushV = (input: Parameters<typeof buildVoucherFromInput>[0]) => {
    const res = buildVoucherFromInput(input, vouchers);
    if (res.ok && res.voucher) {
      vouchers.push(res.voucher);
    }
  };

  // 1. Muhammad Hamza Demo Khata: Total Receivable PKR 2,500,000 | Received PKR 1,750,000 | Remaining PKR 750,000
  pushV({
    date: getISODateOffset(-28),
    type: 'Lena Hai',
    amount: 2_500_000,
    paymentMethod: 'Journal',
    partyId: 'PARTY-HAMZA',
    propertyId: 'PROP-005',
    notebookPageRef: 'NB-2026-P14',
    description: 'Muhammad Hamza agreed equity & plot allocation receivable (DHA Phase 2 Commercial JV)',
    createdBy: 'Abuzar Aneeq',
  });
  pushV({
    date: getISODateOffset(-16),
    type: 'Paisa Mila',
    amount: 1_250_000,
    paymentMethod: 'Bank Transfer',
    accountId: 'ACC-BANK-MEEZAN',
    partyId: 'PARTY-HAMZA',
    propertyId: 'PROP-005',
    notebookPageRef: 'NB-2026-P19',
    description: '1st payment received from Muhammad Hamza via Meezan IBFT',
    createdBy: 'Abuzar Aneeq',
    reducesReceivable: true,
  });
  pushV({
    date: getISODateOffset(0),
    type: 'Paisa Mila',
    amount: 500_000,
    paymentMethod: 'Bank Transfer',
    accountId: 'ACC-BANK-MEEZAN',
    partyId: 'PARTY-HAMZA',
    propertyId: 'PROP-005',
    description: "Today's installment received from Muhammad Hamza (Balance remaining: PKR 750,000)",
    createdBy: 'Abuzar Aneeq',
    reducesReceivable: true,
  });

  // Additional Active Receivables (Lena Hai)
  const leadBuyer1 = parties.find((p) => p.linkedLeadId === 'LEAD-014')?.id || 'PARTY-LEAD-002';
  pushV({
    date: getISODateOffset(-12),
    type: 'Lena Hai',
    amount: 1_850_000,
    paymentMethod: 'Journal',
    partyId: leadBuyer1,
    propertyId: 'PROP-015',
    description: 'Pending buyer balance settlement milestone — DHA Phase 3 Sector B',
    createdBy: 'Hamza Tariq',
  });
  pushV({
    date: getISODateOffset(-5),
    type: 'Paisa Mila',
    amount: 650_000,
    paymentMethod: 'Pay Order',
    accountId: 'ACC-BANK-HBL',
    partyId: leadBuyer1,
    propertyId: 'PROP-015',
    description: 'Partial settlement received against DHA Phase 3 Sector B milestone',
    createdBy: 'Abuzar Aneeq',
    reducesReceivable: true,
  });

  // 2. Payables (Dena Hai) to Dealers & Vendors
  pushV({
    date: getISODateOffset(-14),
    type: 'Dena Hai',
    amount: 620_000,
    paymentMethod: 'Journal',
    partyId: 'PARTY-DEALER-TARIQ',
    propertyId: 'PROP-001',
    notebookPageRef: 'NB-2026-P22',
    description: 'Co-brokerage commission share payable to Malik Tariq Associates',
    createdBy: 'Abuzar Aneeq',
  });
  pushV({
    date: getISODateOffset(-7),
    type: 'Paisa Diya',
    amount: 200_000,
    paymentMethod: 'Bank Transfer',
    accountId: 'ACC-BANK-HBL',
    partyId: 'PARTY-DEALER-TARIQ',
    description: 'Partial co-brokerage payout to Malik Tariq Associates (Remaining: PKR 420,000)',
    createdBy: 'Abuzar Aneeq',
    reducesPayable: true,
  });
  pushV({
    date: getISODateOffset(-9),
    type: 'Dena Hai',
    amount: 280_000,
    paymentMethod: 'Journal',
    partyId: 'PARTY-VENDOR-CHAUDHRY',
    propertyId: 'PROP-004',
    description: 'Plot boundary wall & site clearance contractor bill payable',
    createdBy: 'Hamza Tariq',
  });

  // 3. Client Funds Held (Amanat) for Brokerage Tokens
  pushV({
    date: getISODateOffset(-6),
    type: 'Token Received',
    amount: 500_000,
    paymentMethod: 'Pay Order',
    accountId: 'ACC-BANK-MEEZAN',
    partyId: 'PARTY-SELLER-REHMAN',
    propertyId: 'PROP-001',
    description: 'Bayana Token held as Client Amanat for Sector F 1 Kanal Seller (Brig. Abdur Rehman)',
    createdBy: 'Abuzar Aneeq',
    heldAsAmanat: true,
  });
  pushV({
    date: getISODateOffset(-2),
    type: 'Token Received',
    amount: 500_000,
    paymentMethod: 'Cash',
    accountId: 'ACC-CASH-OFFICE',
    partyId: 'PARTY-DEALER-WAQAR',
    propertyId: 'PROP-002',
    description: 'Cash token held in Office Safe as Amanat pending NDC transfer',
    createdBy: 'Abuzar Aneeq',
    heldAsAmanat: true,
  });

  // 4. Investor Capital Contributions (Equity Pool — NOT agency revenue)
  pushV({
    date: getISODateOffset(-35),
    type: 'Investment',
    amount: 9_000_000,
    paymentMethod: 'Bank Transfer',
    accountId: 'ACC-BANK-MEEZAN',
    partyId: 'PARTY-HAMZA',
    propertyId: 'PROP-005',
    notebookPageRef: 'NB-2026-P05',
    description: 'Investor capital pool contribution by Muhammad Hamza for Sector C Joint Venture',
    createdBy: 'Abuzar Aneeq',
  });
  pushV({
    date: getISODateOffset(-34),
    type: 'Investment',
    amount: 6_000_000,
    paymentMethod: 'Bank Transfer',
    accountId: 'ACC-BANK-MEEZAN',
    partyId: 'PARTY-ZAFAR',
    propertyId: 'PROP-005',
    notebookPageRef: 'NB-2026-P06',
    description: 'Investor capital contribution by Zafar Iqbal Qureshi for Sector C Joint Venture',
    createdBy: 'Abuzar Aneeq',
  });

  // 5. Realized Commissions Collected & Agent Commission Splits
  pushV({
    date: getISODateOffset(-20),
    type: 'Commission',
    amount: 450_000,
    paymentMethod: 'Bank Transfer',
    accountId: 'ACC-BANK-HBL',
    partyId: 'PARTY-LEAD-002',
    counterPartyId: 'PARTY-EMP-03',
    employeeId: 'EMP-03',
    propertyId: 'PROP-014',
    dealId: 'DEAL-001',
    commissionId: 'COM-001',
    agentShareAmount: 180_000,
    description: 'Agency commission collected on DHA Phase 3 closed transaction (40% split to Ayesha Siddiqui)',
    createdBy: 'Abuzar Aneeq',
  });
  pushV({
    date: getISODateOffset(-15),
    type: 'Paisa Diya',
    amount: 180_000,
    paymentMethod: 'Bank Transfer',
    accountId: 'ACC-BANK-HBL',
    partyId: 'PARTY-EMP-03',
    employeeId: 'EMP-03',
    description: 'Commission payout released to Ayesha Siddiqui for DEAL-001',
    createdBy: 'Abuzar Aneeq',
    reducesPayable: true,
  });

  pushV({
    date: getISODateOffset(-10),
    type: 'Commission',
    amount: 320_000,
    paymentMethod: 'Bank Transfer',
    accountId: 'ACC-BANK-MEEZAN',
    partyId: 'PARTY-LEAD-003',
    counterPartyId: 'PARTY-EMP-04',
    employeeId: 'EMP-04',
    propertyId: 'PROP-015',
    dealId: 'DEAL-002',
    commissionId: 'COM-002',
    agentShareAmount: 128_000,
    description: 'Commission collected on DEAL-002 (40% split accrued to Bilal Qureshi)',
    createdBy: 'Abuzar Aneeq',
  });

  pushV({
    date: getISODateOffset(0),
    type: 'Commission',
    amount: 265_000,
    paymentMethod: 'Bank Transfer',
    accountId: 'ACC-BANK-HBL',
    partyId: 'PARTY-LEAD-004',
    counterPartyId: 'PARTY-EMP-03',
    employeeId: 'EMP-03',
    propertyId: 'PROP-016',
    dealId: 'DEAL-003',
    commissionId: 'COM-003',
    agentShareAmount: 106_000,
    description: "Today's commission collected on DEAL-003 (60% Agency Net PKR 159,000 · 40% Ayesha PKR 106,000)",
    createdBy: 'Abuzar Aneeq',
  });

  // Realized profit from Sold Company-Owned Property PROP-006 (bought/improved for 5.4M, sold for 6.35M)
  pushV({
    date: getISODateOffset(-8),
    type: 'Owned Property Sale',
    amount: 6_350_000,
    paymentMethod: 'Pay Order',
    accountId: 'ACC-BANK-MEEZAN',
    propertyId: 'PROP-006',
    costBasisDivested: 5_400_000,
    realizedProfitDelta: 950_000,
    description: 'Full proceeds from Company-Owned 5 Marla plot sale (Realized Net Profit: PKR 950,000)',
    createdBy: 'Abuzar Aneeq',
  });

  // 6. Operating Office Expenses (Kharcha) across realistic categories
  const expenseSeeds: {
    daysAgo: number;
    cat: string;
    amt: number;
    acc: string;
    method: 'Cash' | 'Bank Transfer';
    desc: string;
  }[] = [
    { daysAgo: -25, cat: 'Office Rent', amt: 220_000, acc: 'ACC-BANK-MEEZAN', method: 'Bank Transfer', desc: 'Monthly Plaza #10 DHA Phase 2 office rent' },
    { daysAgo: -22, cat: 'Employee Salaries', amt: 480_000, acc: 'ACC-BANK-MEEZAN', method: 'Bank Transfer', desc: 'Monthly base payroll & office staff salaries' },
    { daysAgo: -19, cat: 'Portal Subscriptions', amt: 65_000, acc: 'ACC-BANK-HBL', method: 'Bank Transfer', desc: 'Zameen.com Titanium & featured listings subscription' },
    { daysAgo: -14, cat: 'Electricity', amt: 42_000, acc: 'ACC-BANK-HBL', method: 'Bank Transfer', desc: 'IESCO commercial electricity bill' },
    { daysAgo: -11, cat: 'Internet', amt: 14_500, acc: 'ACC-CASH-OFFICE', method: 'Cash', desc: 'Nayatel fiber business internet & VoIP line' },
    { daysAgo: -7, cat: 'Property Marketing', amt: 85_000, acc: 'ACC-BANK-HBL', method: 'Bank Transfer', desc: 'Drone shoot & Sector L brochure printing' },
    { daysAgo: -4, cat: 'Office Maintenance', amt: 24_000, acc: 'ACC-CASH-OFFICE', method: 'Cash', desc: 'Conference room AC servicing & lighting' },
    { daysAgo: -2, cat: 'Site Visits', amt: 18_000, acc: 'ACC-CASH-PETTY', method: 'Cash', desc: 'Client inspection hospitality & field transport' },
    { daysAgo: 0, cat: 'Facebook Advertising', amt: 25_000, acc: 'ACC-BANK-MEEZAN', method: 'Bank Transfer', desc: "Today's DHA Phase 3 investor lead campaign spend" },
    { daysAgo: 0, cat: 'Fuel', amt: 8_500, acc: 'ACC-CASH-OFFICE', method: 'Cash', desc: "Today's field inspection fuel allowance" },
    { daysAgo: 0, cat: 'Refreshments', amt: 3_200, acc: 'ACC-CASH-PETTY', method: 'Cash', desc: "Today's client meeting tea & refreshments" },
  ];

  for (const exp of expenseSeeds) {
    pushV({
      date: getISODateOffset(exp.daysAgo),
      type: 'Kharcha',
      amount: exp.amt,
      paymentMethod: exp.method,
      accountId: exp.acc,
      expenseCategory: exp.cat,
      description: exp.desc,
      createdBy: 'Abuzar Aneeq',
    });
  }

  // 7. Agent Advances (separate from earned commission)
  pushV({
    date: getISODateOffset(-13),
    type: 'Agent Advance',
    amount: 45_000,
    paymentMethod: 'Cash',
    accountId: 'ACC-CASH-OFFICE',
    partyId: 'PARTY-EMP-04',
    employeeId: 'EMP-04',
    description: 'Salary/commission advance issued to Bilal Qureshi',
    createdBy: 'Abuzar Aneeq',
  });
  pushV({
    date: getISODateOffset(-5),
    type: 'Agent Advance',
    amount: 25_000,
    paymentMethod: 'Cash',
    accountId: 'ACC-CASH-OFFICE',
    partyId: 'PARTY-EMP-06',
    employeeId: 'EMP-06',
    description: 'Field advance issued to Usman Farooq',
    createdBy: 'Abuzar Aneeq',
  });

  // 8. Cash <-> Bank Contra Transfers & Historical Notebook Entry
  pushV({
    date: getISODateOffset(-6),
    type: 'Bank to Cash',
    amount: 250_000,
    paymentMethod: 'Cash',
    accountId: 'ACC-BANK-MEEZAN',
    toAccountId: 'ACC-CASH-OFFICE',
    description: 'Withdrawn from Meezan Bank to replenish Office Safe Cash',
    createdBy: 'Abuzar Aneeq',
  });
  pushV({
    date: getISODateOffset(-32),
    type: 'Paisa Mila',
    amount: 180_000,
    paymentMethod: 'Cash',
    accountId: 'ACC-CASH-OFFICE',
    partyId: 'PARTY-LEAD-005',
    notebookPageRef: 'NB-2025-P42',
    isHistorical: true,
    isCommissionReceipt: true,
    description: 'Historical advisory fee digitized from physical register (Page 42)',
    createdBy: 'Abuzar Aneeq',
  });

  // Property Financial Profiles (Brokerage, Company-Owned, Joint Investment)
  const propertyFinancials: PropertyFinancialProfile[] = [
    {
      propertyId: 'PROP-004',
      model: 'Company-Owned',
      purchasePrice: 31_500_000,
      targetSellingPrice: 36_500_000,
      isSold: false,
      heldByAgencyAmanat: 0,
      expenses: [
        { id: 'PEXP-1', date: getISODateOffset(-40), category: 'Registration', description: 'DHA Transfer & Stamp Duty', amount: 480_000 },
        { id: 'PEXP-2', date: getISODateOffset(-30), category: 'Development Charges', description: 'Utility & possession clearance dues', amount: 350_000 },
        { id: 'PEXP-3', date: getISODateOffset(-18), category: 'Marketing', description: 'Architectural signage & aerial shoot', amount: 120_000 },
        { id: 'PEXP-4', date: getISODateOffset(-10), category: 'Maintenance', description: 'Boundary wall & plot leveling', amount: 75_000 },
      ],
      investors: [],
      notes: 'Wholly owned by Divine Properties for Q1 appreciation resale.',
    },
    {
      propertyId: 'PROP-005',
      model: 'Joint Investment',
      purchasePrice: 18_000_000,
      targetSellingPrice: 22_800_000,
      isSold: false,
      heldByAgencyAmanat: 0,
      expenses: [
        { id: 'PEXP-5', date: getISODateOffset(-32), category: 'Transfer Fee', description: 'DHA NDC & Joint Allotment Fee', amount: 420_000 },
        { id: 'PEXP-6', date: getISODateOffset(-15), category: 'Marketing', description: 'Commercial investor deck & hoarding', amount: 180_000 },
      ],
      investors: [
        {
          id: 'INV-ALLOC-1',
          partyId: 'PARTY-HAMZA',
          investorName: 'Muhammad Hamza',
          investedCapital: 9_000_000,
          ownershipPercent: 48.39,
          profitSharePercent: 45,
          distributedProfit: 0,
          withdrawnCapital: 0,
        },
        {
          id: 'INV-ALLOC-2',
          partyId: 'PARTY-ZAFAR',
          investorName: 'Zafar Iqbal Qureshi',
          investedCapital: 6_000_000,
          ownershipPercent: 32.26,
          profitSharePercent: 30,
          distributedProfit: 0,
          withdrawnCapital: 0,
        },
        {
          id: 'INV-ALLOC-3',
          partyId: 'PARTY-DIVINE-EQUITY',
          investorName: 'Divine Properties (Managing Partner)',
          investedCapital: 3_600_000,
          ownershipPercent: 19.35,
          profitSharePercent: 25,
          distributedProfit: 0,
          withdrawnCapital: 0,
        },
      ],
      notes: '3-partner syndicate on commercial parcel; ownership % reflects capital while profit share rewards agency sourcing & management.',
    },
    {
      propertyId: 'PROP-006',
      model: 'Company-Owned',
      purchasePrice: 5_100_000,
      targetSellingPrice: 6_200_000,
      actualSellingPrice: 6_350_000,
      isSold: true,
      heldByAgencyAmanat: 0,
      expenses: [
        { id: 'PEXP-7', date: getISODateOffset(-50), category: 'Registration', description: 'Allotment & verification charges', amount: 180_000 },
        { id: 'PEXP-8', date: getISODateOffset(-20), category: 'Transfer Fee', description: 'Final transfer clearance', amount: 120_000 },
      ],
      investors: [],
      notes: 'Completed short-term company flip with PKR 950,000 realized net profit.',
    },
    {
      propertyId: 'PROP-001',
      model: 'Brokerage',
      purchasePrice: 0,
      targetSellingPrice: 26_500_000,
      isSold: false,
      heldByAgencyAmanat: 500_000,
      expenses: [],
      investors: [],
      notes: 'Brokerage listing — PKR 500,000 bayana token currently held as Amanat for Seller.',
    },
    {
      propertyId: 'PROP-002',
      model: 'Brokerage',
      purchasePrice: 0,
      targetSellingPrice: 10_000_000,
      isSold: false,
      heldByAgencyAmanat: 500_000,
      expenses: [],
      investors: [],
      notes: 'Brokerage listing — PKR 500,000 cash token held in Office Safe Amanat.',
    },
    {
      propertyId: 'PROP-003',
      model: 'Brokerage',
      purchasePrice: 0,
      targetSellingPrice: 9_200_000,
      isSold: false,
      heldByAgencyAmanat: 0,
      expenses: [],
      investors: [],
      notes: '10 Marla Sector L brokerage plot (1% commission arrangement).',
    },
  ];

  const recurringExpenses: RecurringExpenseTemplate[] = [
    {
      id: 'REC-01',
      title: 'DHA Phase 2 Plaza #10 Office Rent',
      category: 'Office Rent',
      amount: 220_000,
      accountId: 'ACC-BANK-MEEZAN',
      paymentMethod: 'Bank Transfer',
      dayOfMonth: 5,
      lastGeneratedMonth: getISODateOffset(0).slice(0, 7),
      active: true,
    },
    {
      id: 'REC-02',
      title: 'Core Staff Monthly Salaries',
      category: 'Employee Salaries',
      amount: 480_000,
      accountId: 'ACC-BANK-MEEZAN',
      paymentMethod: 'Bank Transfer',
      dayOfMonth: 1,
      lastGeneratedMonth: getISODateOffset(0).slice(0, 7),
      active: true,
    },
    {
      id: 'REC-03',
      title: 'Zameen.com Titanium Portal Package',
      category: 'Portal Subscriptions',
      amount: 65_000,
      accountId: 'ACC-BANK-HBL',
      paymentMethod: 'Bank Transfer',
      dayOfMonth: 10,
      lastGeneratedMonth: getISODateOffset(0).slice(0, 7),
      active: true,
    },
    {
      id: 'REC-04',
      title: 'Nayatel Business Fiber Internet',
      category: 'Internet',
      amount: 14_500,
      accountId: 'ACC-CASH-OFFICE',
      paymentMethod: 'Cash',
      dayOfMonth: 15,
      active: true,
    },
  ];

  const dailyClosings: DailyClosingRecord[] = [
    {
      id: 'DCL-01',
      date: getISODateOffset(-1),
      accountId: 'ACC-CASH-OFFICE',
      expectedCash: 2_385_500,
      countedCash: 2_385_500,
      discrepancy: 0,
      notes: 'Evening safe count verified against Roznamcha register — zero variance.',
      closedBy: 'Abuzar Aneeq',
      closedAt: `${getISODateOffset(-1)}T19:15:00`,
    },
    {
      id: 'DCL-02',
      date: getISODateOffset(-2),
      accountId: 'ACC-CASH-OFFICE',
      expectedCash: 1_885_500,
      countedCash: 1_885_000,
      discrepancy: -500,
      notes: 'PKR 500 minor courier tip adjusted in Petty Cash.',
      closedBy: 'Hamza Tariq',
      closedAt: `${getISODateOffset(-2)}T19:30:00`,
    },
  ];

  const installmentSchedules: InstallmentScheduleItem[] = [
    {
      id: 'INST-01',
      dealId: 'DEAL-013',
      partyId: 'PARTY-HAMZA',
      propertyId: 'PROP-005',
      title: 'Muhammad Hamza — Final Equity Balance Tranche',
      dueDate: getISODateOffset(7),
      amountDue: 750_000,
      amountPaid: 0,
      status: 'Scheduled',
    },
    {
      id: 'INST-02',
      dealId: 'DEAL-014',
      partyId: leadBuyer1,
      propertyId: 'PROP-015',
      title: 'Sector B Plot — 2nd Installment Milestone (Overdue)',
      dueDate: getISODateOffset(-4),
      amountDue: 1_200_000,
      amountPaid: 0,
      status: 'Overdue',
    },
    {
      id: 'INST-03',
      dealId: 'DEAL-015',
      partyId: 'PARTY-LEAD-015',
      propertyId: 'PROP-028',
      title: 'DHA Phase 2 Possession Dues Installment (Overdue)',
      dueDate: getISODateOffset(-2),
      amountDue: 850_000,
      amountPaid: 250_000,
      status: 'Overdue',
    },
    {
      id: 'INST-04',
      dealId: 'DEAL-016',
      partyId: 'PARTY-LEAD-016',
      propertyId: 'PROP-029',
      title: 'Transfer Settlement Installment #3',
      dueDate: getISODateOffset(12),
      amountDue: 2_400_000,
      amountPaid: 0,
      status: 'Scheduled',
    },
  ];

  return {
    ledgerAccounts,
    parties,
    vouchers,
    recurringExpenses,
    dailyClosings,
    propertyFinancials,
    installmentSchedules,
  };
}
