import assert from 'node:assert/strict';
import {
  buildVoucherFromInput,
  computeExecutiveFinancials,
  computePartyLedgers,
  createReversalVoucher,
} from './accountingEngine';
import { parsePKRInput } from './currency';
import { createSeedDatabase } from '../db/seed';
import { migrateDatabaseToV2 } from '../db/storage';
import { LedgerAccount, LedgerVoucher, PartyAccount } from '../types/crm';

function runAccountingSelfTests() {
  const today = '2026-12-15';

  // 1. PKR Natural Input Parser
  assert.equal(parsePKRInput('500000').value, 500_000);
  assert.equal(parsePKRInput('5,00,000').value, 500_000);
  assert.equal(parsePKRInput('5 lakh').value, 500_000);
  assert.equal(parsePKRInput('5 lac').value, 500_000);
  assert.equal(parsePKRInput('1.5 crore').value, 15_000_000);
  assert.equal(parsePKRInput('1.5 cr').value, 15_000_000);
  assert.equal(parsePKRInput('25k').value, 25_000);

  // 2. Zero-Balance End-to-End Reconciliation Scenario (Section 19)
  const accounts: LedgerAccount[] = [
    { id: 'ACC-CASH', name: 'Office Safe Cash', type: 'Cash', openingBalance: 0, openingDate: today, active: true },
    { id: 'ACC-BANK', name: 'Meezan Bank', type: 'Bank', openingBalance: 0, openingDate: today, active: true },
  ];
  const parties: PartyAccount[] = [
    { id: 'P-BUYER', name: 'Sara Malik', partyType: 'Buyer', phone: '0300-1', openingReceivable: 0, openingPayable: 0, createdAt: today },
    { id: 'P-AGENT', name: 'Ayesha Siddiqui', partyType: 'Employee', phone: '0300-2', openingReceivable: 0, openingPayable: 0, createdAt: today },
    { id: 'P-INV', name: 'Muhammad Hamza', partyType: 'Investor', phone: '0300-3', openingReceivable: 0, openingPayable: 0, createdAt: today },
  ];
  const vouchers: LedgerVoucher[] = [];

  const post = (input: Parameters<typeof buildVoucherFromInput>[0]) => {
    const res = buildVoucherFromInput(input, vouchers);
    assert.equal(res.ok, true, res.error || 'Expected voucher build ok');
    vouchers.push(res.voucher!);
    return res.voucher!;
  };

  const snap = () =>
    computeExecutiveFinancials(
      {
        ledgerAccounts: accounts,
        parties,
        vouchers,
        propertyFinancials: [],
        commissions: [],
        deals: [],
      },
      today,
      today,
      today
    );

  // Step A: Deal agreed at PKR 9,000,000 -> record buyer receivable Lena Hai (no cash movement, no profit)
  post({
    date: today,
    type: 'Lena Hai',
    amount: 9_000_000,
    paymentMethod: 'Journal',
    partyId: 'P-BUYER',
    description: 'Deal agreed at PKR 9,000,000',
    createdBy: 'Abuzar Aneeq',
  });
  let s = snap();
  assert.equal(s.totalCashAvailable, 0);
  assert.equal(s.totalBankBalance, 0);
  assert.equal(s.netBusinessProfitAllTime, 0);
  assert.equal(s.totalReceivablesLenaHai, 9_000_000);

  // Step B: Token PKR 500,000 received into Bank as Client Amanat (reduces buyer receivable to 8,500,000)
  post({
    date: today,
    type: 'Token Received',
    amount: 500_000,
    paymentMethod: 'Pay Order',
    accountId: 'ACC-BANK',
    partyId: 'P-BUYER',
    heldAsAmanat: true,
    reducesReceivable: true,
    description: 'Token received in Bank held as Amanat',
    createdBy: 'Abuzar Aneeq',
  });
  s = snap();
  assert.equal(s.totalBankBalance, 500_000);
  assert.equal(s.clientFundsHeldAmanat, 500_000);
  assert.equal(s.spendableAgencyFunds, 0);
  assert.equal(s.totalReceivablesLenaHai, 8_500_000);
  assert.equal(s.netBusinessProfitAllTime, 0);

  // Step C: Direct buyer-to-seller payment PKR 8,500,000 -> ZERO agency cash/bank change, buyer rem = 0
  post({
    date: today,
    type: 'Direct Buyer-Seller',
    amount: 8_500_000,
    paymentMethod: 'Direct Settlement',
    partyId: 'P-BUYER',
    reducesReceivable: true,
    description: 'Direct settlement paid by buyer to seller',
    createdBy: 'Abuzar Aneeq',
  });
  s = snap();
  assert.equal(s.totalBankBalance, 500_000);
  assert.equal(s.totalCashAvailable, 0);
  assert.equal(s.totalReceivablesLenaHai, 0);
  assert.equal(s.clientFundsHeldAmanat, 500_000);
  assert.equal(s.netBusinessProfitAllTime, 0);

  // Step D: Release Seller Amanat PKR 500,000 from Bank -> Bank = 0, Amanat = 0, Profit = 0
  post({
    date: today,
    type: 'Seller Amanat Release',
    amount: 500_000,
    paymentMethod: 'Bank Transfer',
    accountId: 'ACC-BANK',
    description: 'Release Amanat token to Seller',
    createdBy: 'Abuzar Aneeq',
  });
  s = snap();
  assert.equal(s.totalBankBalance, 0);
  assert.equal(s.clientFundsHeldAmanat, 0);
  assert.equal(s.totalReceivablesLenaHai, 0);
  assert.equal(s.netBusinessProfitAllTime, 0);

  // Step E: Receive PKR 90,000 Commission into Bank (40% Agent Share = PKR 36,000 payable to Agent)
  post({
    date: today,
    type: 'Commission',
    amount: 90_000,
    paymentMethod: 'Bank Transfer',
    accountId: 'ACC-BANK',
    partyId: 'P-BUYER',
    counterPartyId: 'P-AGENT',
    agentShareAmount: 36_000,
    description: 'Gross commission collected with 40% agent split',
    createdBy: 'Abuzar Aneeq',
  });
  s = snap();
  assert.equal(s.totalBankBalance, 90_000);
  assert.equal(s.netBusinessProfitAllTime, 54_000);
  assert.equal(s.totalPayablesDenaHai, 36_000);

  // Step F: Pay PKR 36,000 Agent Commission Share from Bank -> Bank = 54,000, Payable = 0, Net Profit = 54,000
  post({
    date: today,
    type: 'Paisa Diya',
    amount: 36_000,
    paymentMethod: 'Bank Transfer',
    accountId: 'ACC-BANK',
    partyId: 'P-AGENT',
    reducesPayable: true,
    description: 'Paid agent commission split',
    createdBy: 'Abuzar Aneeq',
  });
  s = snap();
  assert.equal(s.totalBankBalance, 54_000);
  assert.equal(s.totalPayablesDenaHai, 0);
  assert.equal(s.netBusinessProfitAllTime, 54_000);

  // Step G: Record PKR 4,000 Office Expense from Bank -> Bank = 50,000, Net Profit = 50,000
  post({
    date: today,
    type: 'Kharcha',
    amount: 4_000,
    paymentMethod: 'Bank Transfer',
    accountId: 'ACC-BANK',
    expenseCategory: 'Fuel',
    description: 'Office fuel expense',
    createdBy: 'Abuzar Aneeq',
  });
  s = snap();
  assert.equal(s.totalBankBalance, 50_000);
  assert.equal(s.netBusinessProfitAllTime, 50_000);

  // Step H: Transfer PKR 10,000 Bank -> Cash -> Bank = 40,000, Cash = 10,000, Total Funds = 50,000, Net Profit = 50,000
  post({
    date: today,
    type: 'Bank to Cash',
    amount: 10_000,
    paymentMethod: 'Cash',
    accountId: 'ACC-BANK',
    toAccountId: 'ACC-CASH',
    description: 'Replenish safe cash from bank',
    createdBy: 'Abuzar Aneeq',
  });
  s = snap();
  assert.equal(s.totalBankBalance, 40_000);
  assert.equal(s.totalCashAvailable, 10_000);
  assert.equal(s.totalFunds, 50_000);
  assert.equal(s.netBusinessProfitAllTime, 50_000);

  // 3. Edge Cases: Investor Capital does NOT inflate Net Profit
  post({
    date: today,
    type: 'Investment',
    amount: 2_000_000,
    paymentMethod: 'Bank Transfer',
    accountId: 'ACC-BANK',
    partyId: 'P-INV',
    description: 'Investor capital deposit',
    createdBy: 'Abuzar Aneeq',
  });
  s = snap();
  assert.equal(s.totalBankBalance, 2_040_000);
  assert.equal(s.investorPoolCapitalHeld, 2_000_000);
  assert.equal(s.netBusinessProfitAllTime, 50_000);

  // 4. Duplicate submissionKey protection
  post({
    date: today,
    type: 'Kharcha',
    amount: 1_000,
    paymentMethod: 'Cash',
    accountId: 'ACC-CASH',
    expenseCategory: 'Refreshments',
    submissionKey: 'UNIQUE-TEST-KEY',
    description: 'First expense',
    createdBy: 'Abuzar Aneeq',
  });
  const dupAttempt = buildVoucherFromInput(
    {
      date: today,
      type: 'Kharcha',
      amount: 1_000,
      paymentMethod: 'Cash',
      accountId: 'ACC-CASH',
      expenseCategory: 'Refreshments',
      submissionKey: 'UNIQUE-TEST-KEY',
      description: 'Duplicate click',
      createdBy: 'Abuzar Aneeq',
    },
    vouchers
  );
  assert.equal(dupAttempt.ok, false);

  // 5. Reversal Zero-Sum Audit Trail
  const lastKharcha = vouchers[vouchers.length - 1];
  const rev = createReversalVoucher(lastKharcha, 'Entered in error', 'Abuzar Aneeq', vouchers, today);
  assert.equal(rev.ok, true);
  vouchers[vouchers.length - 1] = rev.updatedOriginal!;
  vouchers.push(rev.reversalVoucher!);
  s = snap();
  assert.equal(s.totalCashAvailable, 10_000);
  assert.equal(s.netBusinessProfitAllTime, 50_000);

  // 6. Seeded Demo Verification: Muhammad Hamza (2.5M billed, 1.75M received, 750k remaining)
  const seed = createSeedDatabase();
  const seedLedgers = computePartyLedgers(seed.parties, seed.vouchers);
  const hamza = seedLedgers.find((p) => p.party.id === 'PARTY-HAMZA');
  assert.ok(hamza, 'Muhammad Hamza ledger should exist');
  assert.equal(hamza!.totalReceivableAdded, 2_500_000);
  assert.equal(hamza!.totalReceivableCollected, 1_750_000);
  assert.equal(hamza!.currentReceivable, 750_000);

  // 7. v1 -> v2 Migration Preservation Test
  const v1Mock = {
    ...seed,
    version: 1,
    leads: seed.leads.map((l) => (l.id === 'LEAD-SARA' ? { ...l, notes: 'Custom v1 edited note' } : l)),
    ledgerAccounts: undefined as unknown as LedgerAccount[],
    parties: undefined as unknown as PartyAccount[],
    vouchers: undefined as unknown as LedgerVoucher[],
  };
  const migrated = migrateDatabaseToV2(v1Mock);
  assert.equal(migrated.migrated, true);
  assert.equal(migrated.db.version, 2);
  assert.equal(migrated.db.leads.find((l) => l.id === 'LEAD-SARA')?.notes, 'Custom v1 edited note');
  assert.ok(migrated.db.ledgerAccounts.length >= 4);

  console.log('ALL_ACCOUNTING_SELF_TESTS_PASSED');
}

runAccountingSelfTests();
