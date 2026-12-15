export type UserRole = 'Managing Director' | 'Sales Manager' | 'Sales Agent';

export type WorkspaceMode = 'crm' | 'hisaab';

export type MotionPreset = 'premium' | 'minimal' | 'reduced';

export type NavSectionId =
  // Workspace A: Real Estate CRM
  | 'dashboard'
  | 'my-day'
  | 'business-insights'
  | 'leads'
  | 'pipeline'
  | 'buyers'
  | 'sellers'
  | 'investors'
  | 'follow-ups'
  | 'calls'
  | 'inventory'
  | 'divine-match'
  | 'plot-explorer'
  | 'comparisons'
  | 'site-visits'
  | 'negotiations'
  | 'deals'
  | 'transfers'
  | 'closed-deals'
  | 'payments'
  | 'commissions'
  | 'team'
  | 'agent-performance'
  | 'marketing'
  | 'communications'
  | 'automations'
  | 'documents'
  | 'reports'
  | 'activity-history'
  | 'notifications'
  | 'settings'
  // Workspace B: Hisaab Kitaab (Private Digital Bahi Khata)
  | 'bahi-overview'
  | 'aaj-ka-hisaab'
  | 'roznamcha'
  | 'party-khata'
  | 'receivables'
  | 'payables'
  | 'cash-book'
  | 'bank-book'
  | 'property-accounts'
  | 'token-payments'
  | 'installments'
  | 'investor-accounts'
  | 'partner-accounts'
  | 'office-expenses'
  | 'commission-register'
  | 'advance-payments'
  | 'profit-distribution'
  | 'financial-reports'
  | 'daily-closing'
  | 'transaction-history'
  | 'backup-restore';

export const WORKSPACE_NAV_HISAAB: ReadonlySet<NavSectionId> = new Set<NavSectionId>([
  'bahi-overview',
  'aaj-ka-hisaab',
  'roznamcha',
  'party-khata',
  'receivables',
  'payables',
  'cash-book',
  'bank-book',
  'property-accounts',
  'token-payments',
  'installments',
  'investor-accounts',
  'partner-accounts',
  'office-expenses',
  'commission-register',
  'advance-payments',
  'profit-distribution',
  'financial-reports',
  'daily-closing',
  'transaction-history',
  'backup-restore',
]);

export function getWorkspaceForNav(nav: NavSectionId): WorkspaceMode {
  return WORKSPACE_NAV_HISAAB.has(nav) ? 'hisaab' : 'crm';
}

export type PipelineStage =
  | 'New Enquiry'
  | 'Contacted'
  | 'Qualified'
  | 'Property Shared'
  | 'Visit Scheduled'
  | 'Visit Completed'
  | 'Negotiation'
  | 'Token Pending'
  | 'Token Received'
  | 'Transfer Pending'
  | 'Deal Closed'
  | 'Lost';

export type LeadCategory =
  | 'Buyer'
  | 'Seller'
  | 'Investor'
  | 'Tenant'
  | 'Property Owner'
  | 'Builder';

export type LeadSource =
  | 'WhatsApp'
  | 'Facebook'
  | 'Instagram'
  | 'Zameen.com'
  | 'YouTube'
  | 'Website'
  | 'Referral'
  | 'Walk-in'
  | 'Cold Calling'
  | 'Phone Enquiry';

export type LeadPriority = 'Hot' | 'Warm' | 'Cold';

export type PropertyCategory =
  | 'Residential Plot'
  | 'Commercial Plot'
  | 'House'
  | 'Apartment'
  | 'Shop'
  | 'Office'
  | 'Plot File'
  | 'Farmhouse';

export type PropertyStatus =
  | 'Available'
  | 'Reserved'
  | 'On Hold'
  | 'Under Negotiation'
  | 'Sold'
  | 'Rented'
  | 'Withdrawn'
  | 'Verification Required';

export type CallOutcome =
  | 'Connected'
  | 'Interested'
  | 'Not Interested'
  | 'Busy'
  | 'No Answer'
  | 'Callback Requested'
  | 'Wrong Number'
  | 'Meeting Booked'
  | 'Do Not Contact';

export type AppointmentType =
  | 'Physical Property Visit'
  | 'Virtual Property Tour'
  | 'Office Meeting'
  | 'Investment Consultation'
  | 'Seller Meeting'
  | 'Transfer Appointment';

export type AppointmentStatus = 'Scheduled' | 'Confirmed' | 'Completed' | 'Cancelled' | 'Rescheduled';

export interface ActivityEntry {
  id: string;
  timestamp: string;
  agentId: string;
  agentName: string;
  entityType: 'lead' | 'property' | 'deal' | 'appointment' | 'payment' | 'commission' | 'system';
  entityId: string;
  title: string;
  description: string;
}

export interface Lead {
  id: string;
  fullName: string;
  phone: string;
  whatsapp: string;
  email: string;
  city: string;
  country: string;
  residencyType: 'Local' | 'Overseas';
  timezone?: string;
  preferredCallbackTime?: string;
  virtualViewingPreference?: boolean;
  localRepresentative?: string;
  category: LeadCategory;
  source: LeadSource;
  sourceDetail?: string;
  preferredArea: string;
  preferredPhase: string;
  preferredSector: string;
  minBudget: number;
  maxBudget: number;
  requiredPlotSize: string;
  propertyType: PropertyCategory;
  purpose: 'Investment' | 'End-Use' | 'Trading' | 'Rental Yield';
  possessionPreference: 'Possession Ready' | 'Developing' | 'Flexible';
  timeline: 'Immediate' | '1-3 Months' | '3-6 Months' | '6+ Months';
  priority: LeadPriority;
  assignedAgentId: string;
  lastContact: string;
  nextFollowUp: string;
  stage: PipelineStage;
  status: 'Active' | 'Converted' | 'Lost' | 'Do Not Contact';
  lostReason?: string;
  notes: string;
  shortlistedPropertyIds: string[];
  sharedPropertyIds: string[];
  doNotContact?: boolean;
  archived: boolean;
  createdAt: string;
  stageUpdatedAt: string;
  campaignId?: string;
  // Investor portfolio fields
  portfolioItems?: {
    propertyTitle: string;
    society: string;
    acquisitionCost: number;
    estimatedCurrentValue: number;
    acquiredYear: string;
  }[];
  // Seller valuation request
  valuationRequest?: {
    requested: boolean;
    expectedValue: number;
    notes: string;
  };
}

export interface PriceHistoryEntry {
  date: string;
  price: number;
  note: string;
  changedBy: string;
}

export interface Property {
  id: string;
  title: string;
  category: PropertyCategory;
  purpose: 'Sale' | 'Investment' | 'Rent' | 'Joint Venture';
  description: string;
  listingDate: string;
  assignedAgentId: string;
  status: PropertyStatus;
  city: string;
  society: string;
  phase: string;
  sector: string;
  block: string;
  streetNumber: string;
  plotNumber: string;
  mapCoords: { x: number; y: number };
  dimensions?: string;
  landmarks: string;
  areaMarla: number;
  areaKanal: number;
  sqYards: number;
  streetWidth: string;
  corner: boolean;
  parkFacing: boolean;
  mainBoulevard: boolean;
  heighted: boolean;
  possessionStatus: 'Possession Ready' | 'Developing' | 'Non-Possession' | 'Under Construction';
  developmentStatus: 'Developed' | 'Partially Developed' | 'Undeveloped';
  ballotingStatus: 'Balloted' | 'Unballoted' | 'File';
  transferAvailable: boolean;
  outstandingDues: number;
  askingPrice: number;
  ownerExpectedPrice: number;
  minAcceptablePrice: number;
  negotiableAmount: number;
  priceHistory: PriceHistoryEntry[];
  commissionArrangement: string;
  paymentTerms: string;
  ownerId: string;
  ownerName: string;
  ownerPhone: string;
  ownershipNotes: string;
  verificationStatus: 'Verified' | 'Pending Verification' | 'Needs Renewal';
  documents: string[];
  hasVideoWalkthrough: boolean;
  hasDroneFootage: boolean;
  featuredExample?: boolean;
  archived: boolean;
}

export interface Employee {
  id: string;
  name: string;
  role: UserRole;
  designation: string;
  phone: string;
  email: string;
  joinedDate: string;
  monthlyTargetVolume: number;
  monthlyTargetDeals: number;
  defaultSplitPercent: number;
  active: boolean;
  specialties: string[];
}

export interface Appointment {
  id: string;
  leadId: string;
  propertyId: string;
  agentId: string;
  type: AppointmentType;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  durationMinutes: number;
  location: string;
  status: AppointmentStatus;
  notes: string;
  feedback?: string;
  interestLevel?: 'High' | 'Medium' | 'Low';
  nextAction?: string;
  createdAt: string;
}

export interface NegotiationEntry {
  id: string;
  date: string;
  by: 'Buyer' | 'Seller' | 'Agent' | 'Management';
  authorName: string;
  amount: number;
  note: string;
}

export interface TransferChecklistItem {
  id: string;
  label: string;
  status: 'Pending' | 'In Progress' | 'Completed';
  responsiblePerson: string;
  approvedBy?: string;
  completedDate?: string;
}

export interface Deal {
  id: string;
  leadId: string;
  propertyId: string;
  sellerId?: string;
  agentId: string;
  secondaryAgentId?: string;
  askingPrice: number;
  buyerOffer: number;
  sellerCounterOffer: number;
  finalAgreedPrice: number;
  negotiationHistory: NegotiationEntry[];
  tokenAmount: number;
  tokenApproved: boolean;
  tokenApprovedBy?: string;
  discountApproved: boolean;
  remainingBalance: number;
  expectedTransferDate: string;
  stage: 'Negotiation' | 'Token Pending' | 'Token Received' | 'Transfer Pending' | 'Closed' | 'Cancelled';
  commissionSide: 'Buyer' | 'Seller' | 'Both';
  commissionType: 'Percentage' | 'Fixed';
  commissionRatePercent: number;
  fixedCommissionAmount: number;
  agentSplitPercent: number;
  secondaryAgentSplitPercent?: number;
  grossCommission: number;
  agentCommission: number;
  agencyNetShare: number;
  commissionApproved: boolean;
  transferChecklist: TransferChecklistItem[];
  createdAt: string;
  closedAt?: string;
  notes: string;
}

export interface Payment {
  id: string;
  dealId: string;
  leadId: string;
  propertyId: string;
  type: 'Token' | 'Advance' | 'Partial' | 'Installment' | 'Final Settlement' | 'Commission Receipt';
  amount: number;
  dueDate: string;
  paidDate?: string;
  status: 'Pending Approval' | 'Approved' | 'Overdue' | 'Scheduled' | 'Reversed';
  method: 'Bank Transfer' | 'Pay Order' | 'Cheque' | 'Cash (Demo)';
  referenceNo: string;
  recordedBy: string;
  approvedBy?: string;
  reversalReason?: string;
  notes: string;
}

export interface CommissionRecord {
  id: string;
  dealId: string;
  propertyId: string;
  leadId: string;
  agentId: string;
  dealValue: number;
  ratePercent: number;
  grossCommission: number;
  agentSharePercent: number;
  agentCommission: number;
  agencyNetShare: number;
  collectedAmount: number;
  agentPaidOut: number;
  status: 'Pending' | 'Partially Collected' | 'Collected' | 'Paid Out';
  approved: boolean;
  createdAt: string;
}

export interface CallLog {
  id: string;
  leadId: string;
  agentId: string;
  timestamp: string;
  durationSeconds: number;
  outcome: CallOutcome;
  notes: string;
  nextAction: string;
  nextFollowUpDate?: string;
}

export interface FollowUpTask {
  id: string;
  leadId: string;
  propertyId?: string;
  agentId: string;
  title: string;
  dueDate: string;
  priority: LeadPriority;
  status: 'Pending' | 'Completed' | 'Overdue';
  type: 'Callback' | 'Follow-up' | 'Verification' | 'Document' | 'Payment Reminder';
}

export interface MarketingCampaign {
  id: string;
  name: string;
  channel: 'Instagram' | 'Facebook' | 'YouTube' | 'WhatsApp' | 'Zameen.com' | 'Google Ads' | 'Organic' | 'Referrals';
  propertyId: string;
  creativeVariant: 'Creative A' | 'Creative B' | 'Standard';
  creativeTitle: string;
  creativeSubtitle: string;
  spend: number;
  views: number;
  enquiries: number;
  qualifiedCount: number;
  siteVisits: number;
  convertedDeals: number;
  attributedCommission: number;
  status: 'Active' | 'Paused' | 'Completed';
  startDate: string;
}

export interface WhatsAppMessage {
  id: string;
  sender: 'Agent' | 'Customer';
  text: string;
  timestamp: string;
  attachedPropertyId?: string;
}

export interface ConversationThread {
  id: string;
  leadId: string;
  agentId: string;
  language: 'English' | 'Roman Urdu';
  unreadCount: number;
  messages: WhatsAppMessage[];
}

export interface MessageTemplate {
  id: string;
  name: string;
  category: string;
  language: 'English' | 'Roman Urdu';
  content: string;
}

export interface AutomationRule {
  id: string;
  name: string;
  trigger: string;
  steps: string[];
  enabled: boolean;
  executionsCount: number;
  lastExecutedAt?: string;
}

export interface AutomationLog {
  id: string;
  ruleId: string;
  ruleName: string;
  triggerEvent: string;
  actionSummary: string;
  result: 'Success' | 'Skipped';
  timestamp: string;
}

export interface SampleDocument {
  id: string;
  title: string;
  category: 'Allotment Letter' | 'NDC' | 'Bayana Agreement' | 'Transfer Checklist' | 'Payment Receipt' | 'Valuation Report' | 'Property Proposal';
  leadId?: string;
  propertyId?: string;
  dealId?: string;
  uploadedBy: string;
  date: string;
  status: 'Verified' | 'Draft' | 'Pending Review';
  summary: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  category: 'Match' | 'Payment' | 'Visit' | 'Lead' | 'Approval' | 'System';
  timestamp: string;
  read: boolean;
  targetNav?: NavSectionId;
  targetEntityId?: string;
}

export interface RolePermissions {
  viewSellerContact: boolean;
  viewMinPrices: boolean;
  accessFinancialReports: boolean;
  assignLeads: boolean;
  approveDiscounts: boolean;
  approveTokens: boolean;
  approveCommissions: boolean;
  closeDeals: boolean;
  exportCustomerData: boolean;
}

export interface BusinessSettings {
  companyName: string;
  managingDirector: string;
  officeAddress: string;
  contactPhone: string;
  establishedYear: number;
  businessHours: string;
  currency: 'PKR';
  timezone: 'Asia/Karachi';
  customLogoDataUrl?: string;
  theme: 'light' | 'dark';
  introMode: 'every_launch' | 'once_per_session' | 'disabled';
  motionPreset: MotionPreset;
  privacyMode: boolean;
  numberDisplayMode: 'compact' | 'exact';
  assignmentMode: 'Manual' | 'Round-Robin';
  defaultFollowUpHours: number;
  reservationDurationDays: number;
  verificationReminderDays: number;
  defaultCommissionRatePercent: number;
  defaultAgentSplitPercent: number;
  defaultAgencySharePercent: number;
  requireTokenApproval: boolean;
  paymentReminderDaysBefore: number;
  expenseCategories: string[];
  permissions: Record<UserRole, RolePermissions>;
}

// ==================================================
// HISAAB KITAAB (DIGITAL BAHI KHATA & ACCOUNTING)
// ==================================================

export type LedgerAccountType = 'Cash' | 'Bank';

export interface LedgerAccount {
  id: string;
  name: string;
  type: LedgerAccountType;
  bankName?: string;
  accountNumber?: string;
  openingBalance: number;
  openingDate: string;
  active: boolean;
}

export type PartyType =
  | 'Buyer'
  | 'Seller'
  | 'Owner'
  | 'Investor'
  | 'Partner'
  | 'Dealer'
  | 'Employee'
  | 'Vendor'
  | 'Other';

export interface PartyAccount {
  id: string;
  name: string;
  partyType: PartyType;
  phone: string;
  whatsapp?: string;
  city?: string;
  notes?: string;
  linkedLeadId?: string;
  linkedEmployeeId?: string;
  openingReceivable: number;
  openingPayable: number;
  createdAt: string;
}

export type VoucherType =
  | 'Paisa Mila'
  | 'Paisa Diya'
  | 'Lena Hai'
  | 'Dena Hai'
  | 'Kharcha'
  | 'Token Received'
  | 'Seller Amanat Release'
  | 'Direct Buyer-Seller'
  | 'Investment'
  | 'Investor Distribution'
  | 'Commission'
  | 'Agent Advance'
  | 'Cash to Bank'
  | 'Bank to Cash'
  | 'Owned Property Purchase'
  | 'Owned Property Sale';

export type VoucherStatus = 'Draft' | 'Posted' | 'Reversed';

export type LedgerPaymentMethod =
  | 'Cash'
  | 'Bank Transfer'
  | 'Cheque'
  | 'Pay Order'
  | 'Direct Settlement'
  | 'Journal';

export interface LedgerVoucher {
  id: string;
  voucherNo: string;
  date: string; // YYYY-MM-DD
  timestamp: string;
  type: VoucherType;
  status: VoucherStatus;
  amount: number;
  paymentMethod: LedgerPaymentMethod;
  accountId?: string; // Source or primary cash/bank account
  toAccountId?: string; // Target account for Cash <-> Bank transfers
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
  isReversal?: boolean;
  isCommissionReceipt?: boolean;
  linkedVoucherId?: string;
  reversedByVoucherId?: string;
  reversalReason?: string;
  submissionKey?: string;
  // Deterministic accounting effects (signed deltas)
  cashInDelta: number; // + into accountId
  cashOutDelta: number; // + out of accountId (or from accountId in transfer)
  receivableDelta: number; // + increases party receivable (Lena Hai), - decreases
  payableDelta: number; // + increases party payable (Dena Hai), - decreases
  counterPartyPayableDelta?: number; // + increases counterParty (e.g. Agent) payable without affecting client party
  amanatDelta: number; // + increases client/seller funds held (Amanat), - releases
  agencyRevenueDelta: number; // + realized agency commission share / owned property realized profit
  agencyExpenseDelta: number; // + posted operating office expense
  agentAdvanceDelta: number; // + advance given to agent, - recovered
  propertyInvestmentDelta: number; // + invested in company-owned/joint property, - divested
  investorCapitalDelta: number; // + investor pool capital contribution, - capital returned
}

export interface RecurringExpenseTemplate {
  id: string;
  title: string;
  category: string;
  amount: number;
  accountId: string;
  paymentMethod: LedgerPaymentMethod;
  dayOfMonth: number;
  lastGeneratedMonth?: string;
  active: boolean;
}

export interface DailyClosingRecord {
  id: string;
  date: string; // YYYY-MM-DD
  accountId: string;
  expectedCash: number;
  countedCash: number;
  discrepancy: number;
  notes: string;
  closedBy: string;
  closedAt: string;
}

export type PropertyAccountingModel = 'Brokerage' | 'Company-Owned' | 'Joint Investment';

export interface PropertyExpenseItem {
  id: string;
  date: string;
  category: 'Purchase Price' | 'Registration' | 'Development Charges' | 'Transfer Fee' | 'Marketing' | 'Maintenance' | 'Other';
  description: string;
  amount: number;
  voucherId?: string;
}

export interface InvestorAllocation {
  id: string;
  partyId: string;
  investorName: string;
  investedCapital: number;
  ownershipPercent: number;
  profitSharePercent: number;
  distributedProfit: number;
  withdrawnCapital: number;
}

export interface PropertyFinancialProfile {
  propertyId: string;
  model: PropertyAccountingModel;
  purchasePrice: number;
  targetSellingPrice: number;
  actualSellingPrice?: number;
  isSold: boolean;
  heldByAgencyAmanat: number;
  expenses: PropertyExpenseItem[];
  investors: InvestorAllocation[];
  agencyCarryPercent?: number;
  notes: string;
}

export interface InstallmentScheduleItem {
  id: string;
  dealId: string;
  partyId?: string;
  propertyId: string;
  title: string;
  dueDate: string;
  amountDue: number;
  amountPaid: number;
  status: 'Scheduled' | 'Partial' | 'Paid' | 'Overdue';
  lastReminderSentAt?: string;
}

export interface CRMDatabase {
  seeded: boolean;
  version: number;
  leads: Lead[];
  properties: Property[];
  employees: Employee[];
  appointments: Appointment[];
  deals: Deal[];
  payments: Payment[];
  commissions: CommissionRecord[];
  callLogs: CallLog[];
  tasks: FollowUpTask[];
  campaigns: MarketingCampaign[];
  conversations: ConversationThread[];
  templates: MessageTemplate[];
  automations: AutomationRule[];
  automationLogs: AutomationLog[];
  documents: SampleDocument[];
  notifications: NotificationItem[];
  activities: ActivityEntry[];
  settings: BusinessSettings;
  // v2 Accounting / Bahi Khata State
  ledgerAccounts: LedgerAccount[];
  parties: PartyAccount[];
  vouchers: LedgerVoucher[];
  recurringExpenses: RecurringExpenseTemplate[];
  dailyClosings: DailyClosingRecord[];
  propertyFinancials: PropertyFinancialProfile[];
  installmentSchedules: InstallmentScheduleItem[];
}
