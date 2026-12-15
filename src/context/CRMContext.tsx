import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityEntry,
  Appointment,
  AppointmentStatus,
  BusinessSettings,
  CRMDatabase,
  CallLog,
  CommissionRecord,
  DailyClosingRecord,
  Deal,
  Employee,
  FollowUpTask,
  InstallmentScheduleItem,
  Lead,
  LedgerAccount,
  LedgerVoucher,
  MotionPreset,
  NavSectionId,
  NotificationItem,
  PartyAccount,
  Payment,
  PipelineStage,
  Property,
  PropertyExpenseItem,
  PropertyFinancialProfile,
  RecurringExpenseTemplate,
  RolePermissions,
  UserRole,
  VoucherType,
  WorkspaceMode,
  getWorkspaceForNav,
} from '../types/crm';
import { createSeedDatabase } from '../db/seed';
import { loadDatabase, migrateDatabaseToV2, resetDatabaseToSeed, saveDatabase } from '../db/storage';
import { buildVoucherFromInput, createReversalVoucher, CreateVoucherInput } from '../utils/accountingEngine';
import { formatPKRWithMode, generateId, getISODateOffset } from '../utils/currency';
import { calculateCommissionBreakdown, calculateDealPaidAndRemaining } from '../utils/financials';
import { findMatchingBuyersForProperty } from '../utils/matching';
import { getActivePermissions } from '../utils/permissions';
import { resolveEffectiveMotionTier, usePrefersReducedMotion } from '../components/motion/MotionPrimitives';

export interface NayiEntryPrefill {
  initialMode?: 'entry' | 'new-party';
  type?: VoucherType;
  partyId?: string;
  propertyId?: string;
  dealId?: string;
  accountId?: string;
  amount?: number;
  description?: string;
  expenseCategory?: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  title: string;
  description?: string;
}

export interface PresentationState {
  active: boolean;
  step: number; // 1..14
  saraDealId?: string;
  saraVisitId?: string;
}

interface CRMContextValue {
  db: CRMDatabase;
  loading: boolean;
  activeWorkspace: WorkspaceMode;
  switchWorkspace: (workspace: WorkspaceMode) => void;
  activeNav: NavSectionId;
  setActiveNav: (nav: NavSectionId) => void;
  navFilterHint: string | null;
  setNavFilterHint: (hint: string | null) => void;
  motionTier: MotionPreset;
  recentVoucherId: string | null;
  recentlyClosedDealId: string | null;
  dismissClosedDealBanner: () => void;
  currentRole: UserRole;
  setCurrentRole: (role: UserRole) => void;
  currentUser: Employee;
  permissions: RolePermissions;
  selectedLeadId: string | null;
  setSelectedLeadId: (id: string | null) => void;
  selectedLeadTab: string;
  setSelectedLeadTab: (tab: string) => void;
  selectedPropertyId: string | null;
  setSelectedPropertyId: (id: string | null) => void;
  selectedDealId: string | null;
  setSelectedDealId: (id: string | null) => void;
  comparePropertyIds: string[];
  toggleCompareProperty: (id: string) => void;
  setComparePropertyIds: (ids: string[]) => void;
  showIntro: boolean;
  setShowIntro: (show: boolean) => void;
  replayIntro: () => void;
  intelligenceOpen: boolean;
  setIntelligenceOpen: (open: boolean) => void;
  quickAddType: 'lead' | 'property' | 'appointment' | 'call' | null;
  setQuickAddType: (type: 'lead' | 'property' | 'appointment' | 'call' | null) => void;
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  toggleTheme: () => void;
  // Presentation mode
  presentation: PresentationState;
  startPresentation: () => void;
  exitPresentation: () => void;
  goToPresentationStep: (step: number) => void;
  executePresentationStep: (step: number) => void;
  resetPresentationScenario: () => void;
  // CRUD & Domain Actions
  addLead: (lead: Omit<Lead, 'id' | 'createdAt' | 'stageUpdatedAt'>) => { ok: boolean; lead?: Lead; error?: string };
  updateLead: (id: string, patch: Partial<Lead>) => void;
  archiveLead: (id: string, archived: boolean) => void;
  assignLead: (leadId: string, agentId: string) => void;
  moveLeadStage: (leadId: string, stage: PipelineStage, meta?: { lostReason?: string }) => { ok: boolean; error?: string };
  toggleShortlistProperty: (leadId: string, propertyId: string) => void;
  sendWhatsAppMessage: (leadId: string, text: string, attachedPropertyId?: string) => void;
  addProperty: (prop: Omit<Property, 'id'>) => { ok: boolean; property?: Property; error?: string };
  updateProperty: (id: string, patch: Partial<Property>, priceNote?: string) => void;
  archiveProperty: (id: string, archived: boolean) => void;
  scheduleAppointment: (appt: Omit<Appointment, 'id' | 'createdAt'>) => { ok: boolean; appointment?: Appointment; error?: string };
  updateAppointmentStatus: (id: string, status: AppointmentStatus, completionData?: { feedback?: string; interestLevel?: 'High' | 'Medium' | 'Low'; nextAction?: string }) => void;
  rescheduleAppointment: (id: string, date: string, time: string) => { ok: boolean; error?: string };
  logCall: (call: Omit<CallLog, 'id' | 'timestamp'>) => void;
  toggleTaskStatus: (taskId: string) => void;
  addTask: (task: Omit<FollowUpTask, 'id'>) => void;
  createDeal: (params: { leadId: string; propertyId: string; buyerOffer?: number; agentId?: string }) => { ok: boolean; deal?: Deal; error?: string };
  recordNegotiationOffer: (dealId: string, by: 'Buyer' | 'Seller' | 'Agent' | 'Management', amount: number, note: string, setAsFinal?: boolean) => void;
  recordPayment: (payment: Omit<Payment, 'id'>) => { ok: boolean; payment?: Payment; error?: string };
  approvePayment: (paymentId: string) => { ok: boolean; error?: string };
  reversePayment: (paymentId: string, reason: string) => void;
  updateChecklistItem: (dealId: string, itemId: string, status: 'Pending' | 'In Progress' | 'Completed') => void;
  updateDealCommission: (dealId: string, patch: { commissionType?: 'Percentage' | 'Fixed'; commissionRatePercent?: number; fixedCommissionAmount?: number; agentSplitPercent?: number; approve?: boolean }) => void;
  closeDeal: (dealId: string) => { ok: boolean; error?: string };
  markCommissionPaidOut: (commissionId: string) => void;
  updateEmployeeTarget: (empId: string, volume: number, deals: number) => void;
  toggleAutomation: (ruleId: string) => void;
  updateTemplate: (id: string, content: string) => void;
  updateSettings: (patch: Partial<BusinessSettings>) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  resetAllData: () => Promise<void>;
  restoreDatabaseBackup: (data: CRMDatabase) => void;
  // v2 Accounting & Bahi Khata Actions
  nayiEntryOpen: boolean;
  nayiEntryPrefill: NayiEntryPrefill | null;
  openNayiEntry: (prefill?: NayiEntryPrefill) => void;
  closeNayiEntry: () => void;
  selectedPartyId: string | null;
  setSelectedPartyId: (id: string | null) => void;
  accountingFullscreen: boolean;
  setAccountingFullscreen: (v: boolean) => void;
  toggleAccountingFullscreen: () => void;
  togglePrivacyMode: () => void;
  toggleNumberDisplayMode: () => void;
  formatDisplayPKR: (amount: number, forceExact?: boolean) => string;
  postVoucher: (input: Omit<CreateVoucherInput, 'createdBy'>) => { ok: boolean; voucher?: LedgerVoucher; error?: string };
  reverseVoucher: (voucherId: string, reason: string) => { ok: boolean; error?: string };
  postDraftVoucher: (voucherId: string) => void;
  discardDraftVoucher: (voucherId: string) => void;
  upsertParty: (party: Omit<PartyAccount, 'id' | 'createdAt'> & { id?: string }) => PartyAccount;
  updateAccountOpeningBalance: (accountId: string, openingBalance: number, openingDate?: string) => void;
  addLedgerAccount: (account: Omit<LedgerAccount, 'id'>) => void;
  recordDailyClosing: (closing: Omit<DailyClosingRecord, 'id' | 'closedBy' | 'closedAt' | 'discrepancy'>) => void;
  upsertPropertyFinancials: (profile: PropertyFinancialProfile) => void;
  addPropertyExpenseItem: (propertyId: string, item: Omit<PropertyExpenseItem, 'id'>, payFromAccountId?: string) => void;
  distributeInvestorProfit: (propertyId: string, totalProfitAmount: number, accountId: string, date: string) => { ok: boolean; error?: string };
  addRecurringExpenseTemplate: (tpl: Omit<RecurringExpenseTemplate, 'id'>) => void;
  runRecurringExpenseNow: (tplId: string) => void;
  toggleRecurringExpense: (tplId: string) => void;
  upsertInstallmentSchedule: (item: Omit<InstallmentScheduleItem, 'id'> & { id?: string }) => void;
  sendInstallmentReminder: (itemId: string) => void;
}

const CRMContext = createContext<CRMContextValue | null>(null);

export function CRMProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<CRMDatabase>(() => createSeedDatabase());
  const [loading, setLoading] = useState(true);
  const [activeWorkspace, setActiveWorkspace] = useState<WorkspaceMode>(() => {
    try {
      const saved = localStorage.getItem('dp_active_workspace');
      return saved === 'hisaab' ? 'hisaab' : 'crm';
    } catch {
      return 'crm';
    }
  });
  const [lastNavByWorkspace, setLastNavByWorkspace] = useState<Record<WorkspaceMode, NavSectionId>>(() => {
    let crmNav: NavSectionId = 'dashboard';
    let bahiNav: NavSectionId = 'bahi-overview';
    try {
      const savedCrm = localStorage.getItem('dp_last_crm_nav') as NavSectionId | null;
      const savedBahi = localStorage.getItem('dp_last_bahi_nav') as NavSectionId | null;
      if (savedCrm && getWorkspaceForNav(savedCrm) === 'crm') crmNav = savedCrm;
      if (savedBahi && getWorkspaceForNav(savedBahi) === 'hisaab') bahiNav = savedBahi;
    } catch {
      // ignore
    }
    return { crm: crmNav, hisaab: bahiNav };
  });
  const [activeNav, setActiveNavState] = useState<NavSectionId>(() => {
    try {
      const ws = localStorage.getItem('dp_active_workspace') === 'hisaab' ? 'hisaab' : 'crm';
      const saved = localStorage.getItem(ws === 'hisaab' ? 'dp_last_bahi_nav' : 'dp_last_crm_nav') as NavSectionId | null;
      if (saved && getWorkspaceForNav(saved) === ws) return saved;
      return ws === 'hisaab' ? 'bahi-overview' : 'dashboard';
    } catch {
      return 'dashboard';
    }
  });
  const [navFilterHint, setNavFilterHint] = useState<string | null>(null);
  const [currentRole, setCurrentRole] = useState<UserRole>('Managing Director');
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [selectedLeadTab, setSelectedLeadTab] = useState<string>('overview');
  const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(null);
  const [selectedDealId, setSelectedDealId] = useState<string | null>(null);
  const [comparePropertyIds, setComparePropertyIds] = useState<string[]>(['PROP-003', 'PROP-012', 'PROP-013']);
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    try {
      const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      return !prefersReduced;
    } catch {
      return false;
    }
  });
  const [intelligenceOpen, setIntelligenceOpen] = useState(false);
  const [quickAddType, setQuickAddType] = useState<'lead' | 'property' | 'appointment' | 'call' | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [presentation, setPresentation] = useState<PresentationState>({ active: false, step: 1 });
  const [nayiEntryOpen, setNayiEntryOpen] = useState(false);
  const [nayiEntryPrefill, setNayiEntryPrefill] = useState<NayiEntryPrefill | null>(null);
  const [selectedPartyId, setSelectedPartyId] = useState<string | null>('PARTY-HAMZA');
  const [accountingFullscreen, setAccountingFullscreen] = useState(false);
  const [recentVoucherId, setRecentVoucherId] = useState<string | null>(null);
  const [recentlyClosedDealId, setRecentlyClosedDealId] = useState<string | null>(null);
  const recentVoucherTimerRef = useRef<number | null>(null);
  const osReducedMotion = usePrefersReducedMotion();
  const motionTier = useMemo(
    () => resolveEffectiveMotionTier(db.settings.motionPreset, osReducedMotion),
    [db.settings.motionPreset, osReducedMotion]
  );

  const roundRobinIndex = useRef(0);

  useEffect(() => {
    let mounted = true;
    loadDatabase().then((loaded) => {
      if (!mounted) return;
      setDb(loaded);
      const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const mode = loaded.settings.introMode || 'every_launch';
      if (prefersReduced || mode === 'disabled') {
        setShowIntro(false);
      } else if (mode === 'once_per_session') {
        try {
          setShowIntro(!sessionStorage.getItem('dp_intro_seen'));
        } catch {
          setShowIntro(true);
        }
      } else {
        setShowIntro(true);
      }
      setLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Sync theme to document root
  useEffect(() => {
    const root = document.documentElement;
    if (db.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [db.settings.theme]);

  const persist = useCallback((updater: (prev: CRMDatabase) => CRMDatabase) => {
    setDb((prev) => {
      const next = updater(prev);
      saveDatabase(next);
      return next;
    });
  }, []);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = generateId('TST');
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const triggerRecentVoucher = useCallback((voucherId: string) => {
    setRecentVoucherId(voucherId);
    if (recentVoucherTimerRef.current) {
      window.clearTimeout(recentVoucherTimerRef.current);
    }
    recentVoucherTimerRef.current = window.setTimeout(() => {
      setRecentVoucherId((curr) => (curr === voucherId ? null : curr));
    }, 3400);
  }, []);

  const dismissClosedDealBanner = useCallback(() => {
    setRecentlyClosedDealId(null);
  }, []);

  const setActiveNav = useCallback((nav: NavSectionId) => {
    const ws = getWorkspaceForNav(nav);
    setActiveNavState(nav);
    setActiveWorkspace(ws);
    setLastNavByWorkspace((prev) => ({ ...prev, [ws]: nav }));
    try {
      localStorage.setItem('dp_active_workspace', ws);
      localStorage.setItem(ws === 'hisaab' ? 'dp_last_bahi_nav' : 'dp_last_crm_nav', nav);
    } catch {
      // ignore
    }
  }, []);

  const switchWorkspace = useCallback(
    (workspace: WorkspaceMode) => {
      const targetNav = lastNavByWorkspace[workspace] || (workspace === 'hisaab' ? 'bahi-overview' : 'dashboard');
      setActiveWorkspace(workspace);
      setActiveNavState(targetNav);
      try {
        localStorage.setItem('dp_active_workspace', workspace);
      } catch {
        // ignore
      }
    },
    [lastNavByWorkspace]
  );

  const currentUser = useMemo(() => {
    if (currentRole === 'Managing Director') {
      return db.employees.find((e) => e.role === 'Managing Director') || db.employees[0];
    }
    if (currentRole === 'Sales Manager') {
      return db.employees.find((e) => e.role === 'Sales Manager') || db.employees[1];
    }
    return db.employees.find((e) => e.id === 'EMP-03') || db.employees[2];
  }, [currentRole, db.employees]);

  const permissions = useMemo(() => getActivePermissions(currentRole, db.settings), [currentRole, db.settings]);

  const replayIntro = useCallback(() => {
    setShowIntro(true);
  }, []);

  const toggleTheme = useCallback(() => {
    persist((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        theme: prev.settings.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  }, [persist]);

  const toggleCompareProperty = useCallback((id: string) => {
    setComparePropertyIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) {
        pushToast({ type: 'warning', title: 'Maximum 4 properties', description: 'Remove a property before adding another comparison.' });
        return prev;
      }
      return [...prev, id];
    });
  }, [pushToast]);

  const appendActivity = (
    prev: CRMDatabase,
    entry: Omit<ActivityEntry, 'id' | 'timestamp' | 'agentId' | 'agentName'>,
    agent?: Employee
  ): ActivityEntry[] => {
    const actor = agent || currentUser;
    const item: ActivityEntry = {
      id: generateId('ACT'),
      timestamp: new Date().toISOString(),
      agentId: actor.id,
      agentName: actor.name,
      ...entry,
    };
    return [item, ...prev.activities].slice(0, 80);
  };

  // --- LEAD ACTIONS ---
  const addLead: CRMContextValue['addLead'] = useCallback(
    (leadInput) => {
      const normalizedPhone = leadInput.phone.replace(/\s+/g, '');
      const duplicate = db.leads.find((l) => !l.archived && l.phone.replace(/\s+/g, '') === normalizedPhone);
      if (duplicate) {
        return {
          ok: false,
          error: `Duplicate phone detected: ${duplicate.fullName} (${duplicate.id}) already uses ${duplicate.phone}.`,
        };
      }

      let assignedAgentId = leadInput.assignedAgentId;
      if (!assignedAgentId && db.settings.assignmentMode === 'Round-Robin') {
        const agents = db.employees.filter((e) => e.active && e.role === 'Sales Agent');
        if (agents.length > 0) {
          assignedAgentId = agents[roundRobinIndex.current % agents.length].id;
          roundRobinIndex.current += 1;
        }
      }

      const now = new Date().toISOString();
      const newLead: Lead = {
        ...leadInput,
        id: generateId('LEAD'),
        assignedAgentId,
        createdAt: now,
        stageUpdatedAt: now,
      };

      const autoRule = db.automations.find((a) => a.id === 'AUTO-01' && a.enabled);
      const newTask: FollowUpTask | null = autoRule
        ? {
            id: generateId('TSK'),
            leadId: newLead.id,
            agentId: assignedAgentId || 'EMP-03',
            title: `Initial follow-up with ${newLead.fullName}`,
            dueDate: getISODateOffset(1),
            priority: newLead.priority,
            status: 'Pending',
            type: 'Callback',
          }
        : null;

      persist((prev) => ({
        ...prev,
        leads: [newLead, ...prev.leads],
        tasks: newTask ? [newTask, ...prev.tasks] : prev.tasks,
        activities: appendActivity(prev, {
          entityType: 'lead',
          entityId: newLead.id,
          title: `New ${newLead.category} added: ${newLead.fullName}`,
          description: `${newLead.requiredPlotSize} in ${newLead.preferredPhase} via ${newLead.source}`,
        }),
        automationLogs: autoRule
          ? [
              {
                id: generateId('ALOG'),
                ruleId: autoRule.id,
                ruleName: autoRule.name,
                triggerEvent: `New enquiry from ${newLead.fullName}`,
                actionSummary: `Lead ${newLead.id} created & first follow-up task queued.`,
                result: 'Success',
                timestamp: now,
              },
              ...prev.automationLogs,
            ]
          : prev.automationLogs,
      }));

      pushToast({ type: 'success', title: 'Lead created', description: `${newLead.fullName} added to CRM.` });
      return { ok: true, lead: newLead };
    },
    [db.leads, db.settings.assignmentMode, db.employees, db.automations, persist, pushToast, currentUser]
  );

  const updateLead = useCallback(
    (id: string, patch: Partial<Lead>) => {
      persist((prev) => ({
        ...prev,
        leads: prev.leads.map((l) => (l.id === id ? { ...l, ...patch } : l)),
      }));
    },
    [persist]
  );

  const archiveLead = useCallback(
    (id: string, archived: boolean) => {
      persist((prev) => ({
        ...prev,
        leads: prev.leads.map((l) => (l.id === id ? { ...l, archived } : l)),
      }));
      pushToast({ type: 'info', title: archived ? 'Lead archived' : 'Lead restored' });
    },
    [persist, pushToast]
  );

  const assignLead = useCallback(
    (leadId: string, agentId: string) => {
      const agent = db.employees.find((e) => e.id === agentId);
      const lead = db.leads.find((l) => l.id === leadId);
      if (!agent || !lead) return;
      persist((prev) => ({
        ...prev,
        leads: prev.leads.map((l) => (l.id === leadId ? { ...l, assignedAgentId: agentId } : l)),
        activities: appendActivity(prev, {
          entityType: 'lead',
          entityId: leadId,
          title: `Agent assigned: ${agent.name}`,
          description: `${lead.fullName} assigned to ${agent.name}.`,
        }),
      }));
      pushToast({ type: 'success', title: 'Agent assigned', description: `${lead.fullName} assigned to ${agent.name}.` });
    },
    [db.employees, db.leads, persist, pushToast, currentUser]
  );

  const moveLeadStage: CRMContextValue['moveLeadStage'] = useCallback(
    (leadId, stage, meta) => {
      const lead = db.leads.find((l) => l.id === leadId);
      if (!lead) return { ok: false, error: 'Lead not found' };

      if (stage === 'Visit Scheduled') {
        const hasAppt = db.appointments.some((a) => a.leadId === leadId && a.status !== 'Cancelled');
        if (!hasAppt) {
          return { ok: false, error: 'Schedule a site visit with date and time before moving to Visit Scheduled.' };
        }
      }
      if (stage === 'Token Received') {
        const hasToken = db.payments.some((p) => p.leadId === leadId && p.type === 'Token' && p.status !== 'Reversed');
        if (!hasToken) {
          return { ok: false, error: 'Record a token payment before moving to Token Received.' };
        }
      }
      if (stage === 'Deal Closed') {
        if (!permissions.closeDeals) {
          return { ok: false, error: `Role "${currentRole}" does not have permission to close deals.` };
        }
        const closedDeal = db.deals.find((d) => d.leadId === leadId && d.stage === 'Closed');
        if (!closedDeal) {
          return { ok: false, error: 'Complete the Deal Room checklist and close the transaction before moving to Deal Closed.' };
        }
      }
      if (stage === 'Lost' && !meta?.lostReason) {
        return { ok: false, error: 'Please specify a reason for marking this lead as Lost.' };
      }

      persist((prev) => ({
        ...prev,
        leads: prev.leads.map((l) =>
          l.id === leadId
            ? {
                ...l,
                stage,
                stageUpdatedAt: new Date().toISOString(),
                status: stage === 'Lost' ? 'Lost' : stage === 'Deal Closed' ? 'Converted' : 'Active',
                lostReason: stage === 'Lost' ? meta?.lostReason : undefined,
              }
            : l
        ),
        activities: appendActivity(prev, {
          entityType: 'lead',
          entityId: leadId,
          title: `Pipeline moved: ${lead.fullName} → ${stage}`,
          description: meta?.lostReason ? `Reason: ${meta.lostReason}` : `Moved from ${lead.stage} to ${stage}.`,
        }),
      }));

      pushToast({ type: 'success', title: 'Pipeline updated', description: `${lead.fullName} moved to ${stage}.` });
      return { ok: true };
    },
    [db.leads, db.appointments, db.payments, db.deals, permissions.closeDeals, currentRole, persist, pushToast, currentUser]
  );

  const toggleShortlistProperty = useCallback(
    (leadId: string, propertyId: string) => {
      persist((prev) => ({
        ...prev,
        leads: prev.leads.map((l) => {
          if (l.id !== leadId) return l;
          const exists = l.shortlistedPropertyIds.includes(propertyId);
          return {
            ...l,
            shortlistedPropertyIds: exists
              ? l.shortlistedPropertyIds.filter((p) => p !== propertyId)
              : [...l.shortlistedPropertyIds, propertyId],
          };
        }),
      }));
    },
    [persist]
  );

  const sendWhatsAppMessage = useCallback(
    (leadId: string, text: string, attachedPropertyId?: string) => {
      const lead = db.leads.find((l) => l.id === leadId);
      if (!lead) return;
      const now = new Date().toISOString();
      persist((prev) => {
        const existing = prev.conversations.find((c) => c.leadId === leadId);
        const newMsg = {
          id: generateId('MSG'),
          sender: 'Agent' as const,
          text,
          timestamp: now,
          attachedPropertyId,
        };
        const nextConversations = existing
          ? prev.conversations.map((c) =>
              c.id === existing.id ? { ...c, messages: [...c.messages, newMsg], unreadCount: 0 } : c
            )
          : [
              {
                id: generateId('CONV'),
                leadId,
                agentId: lead.assignedAgentId || currentUser.id,
                language: 'English' as const,
                unreadCount: 0,
                messages: [newMsg],
              },
              ...prev.conversations,
            ];

        const updatedLeads = prev.leads.map((l) => {
          if (l.id !== leadId) return l;
          const shared = attachedPropertyId && !l.sharedPropertyIds.includes(attachedPropertyId)
            ? [...l.sharedPropertyIds, attachedPropertyId]
            : l.sharedPropertyIds;
          const nextStage: PipelineStage =
            l.stage === 'New Enquiry' || l.stage === 'Contacted' || l.stage === 'Qualified'
              ? 'Property Shared'
              : l.stage;
          return {
            ...l,
            lastContact: now,
            sharedPropertyIds: shared,
            stage: nextStage,
          };
        });

        return {
          ...prev,
          conversations: nextConversations,
          leads: updatedLeads,
          activities: appendActivity(prev, {
            entityType: 'lead',
            entityId: leadId,
            title: `WhatsApp recommendation sent to ${lead.fullName}`,
            description: attachedPropertyId ? `Shared property ${attachedPropertyId} (Simulated WhatsApp)` : 'Message logged in communication centre.',
          }),
        };
      });
      pushToast({ type: 'success', title: 'WhatsApp message logged (Demo)', description: `Prepared & logged for ${lead.fullName}.` });
    },
    [db.leads, currentUser.id, persist, pushToast]
  );

  // --- PROPERTY ACTIONS ---
  const addProperty: CRMContextValue['addProperty'] = useCallback(
    (propInput) => {
      const dup = db.properties.find(
        (p) =>
          !p.archived &&
          p.society.toLowerCase() === propInput.society.toLowerCase() &&
          p.phase.toLowerCase() === propInput.phase.toLowerCase() &&
          p.sector.toLowerCase() === propInput.sector.toLowerCase() &&
          p.streetNumber.toLowerCase() === propInput.streetNumber.toLowerCase() &&
          p.plotNumber.toLowerCase() === propInput.plotNumber.toLowerCase()
      );
      if (dup) {
        return {
          ok: false,
          error: `Duplicate property detected: ${dup.id} (${dup.phase} Sector ${dup.sector}, St ${dup.streetNumber}, Plot ${dup.plotNumber}).`,
        };
      }

      const newProp: Property = {
        ...propInput,
        id: generateId('PROP'),
      };

      const buyerMatches = findMatchingBuyersForProperty(newProp, db.leads, 75);
      const matchNotifications: NotificationItem[] = buyerMatches.slice(0, 3).map((m) => ({
        id: generateId('NOTIF'),
        title: `New Inventory Match (${m.score}%)`,
        message: `${newProp.title} matches buyer ${m.lead.fullName}.`,
        category: 'Match',
        timestamp: new Date().toISOString(),
        read: false,
        targetNav: 'divine-match',
        targetEntityId: m.lead.id,
      }));

      persist((prev) => ({
        ...prev,
        properties: [newProp, ...prev.properties],
        notifications: [...matchNotifications, ...prev.notifications],
        activities: appendActivity(prev, {
          entityType: 'property',
          entityId: newProp.id,
          title: `Property listed: ${newProp.title}`,
          description: `${newProp.phase} Sector ${newProp.sector} · ${buyerMatches.length} matching buyers notified.`,
        }),
      }));

      pushToast({
        type: 'success',
        title: 'Property added to inventory',
        description: buyerMatches.length > 0 ? `Divine Match alerted ${buyerMatches.length} matching buyer(s).` : newProp.title,
      });
      return { ok: true, property: newProp };
    },
    [db.properties, db.leads, persist, pushToast, currentUser]
  );

  const updateProperty = useCallback(
    (id: string, patch: Partial<Property>, priceNote?: string) => {
      persist((prev) => ({
        ...prev,
        properties: prev.properties.map((p) => {
          if (p.id !== id) return p;
          const nextHistory =
            patch.askingPrice !== undefined && patch.askingPrice !== p.askingPrice
              ? [
                  ...p.priceHistory,
                  {
                    date: getISODateOffset(0),
                    price: patch.askingPrice,
                    note: priceNote || 'Updated asking price',
                    changedBy: currentUser.name,
                  },
                ]
              : p.priceHistory;
          return { ...p, ...patch, priceHistory: nextHistory };
        }),
      }));
      pushToast({ type: 'success', title: 'Property updated' });
    },
    [persist, currentUser.name, pushToast]
  );

  const archiveProperty = useCallback(
    (id: string, archived: boolean) => {
      persist((prev) => ({
        ...prev,
        properties: prev.properties.map((p) => (p.id === id ? { ...p, archived } : p)),
      }));
      pushToast({ type: 'info', title: archived ? 'Property archived' : 'Property restored' });
    },
    [persist, pushToast]
  );

  // --- APPOINTMENTS ---
  const scheduleAppointment: CRMContextValue['scheduleAppointment'] = useCallback(
    (apptInput) => {
      const overlap = db.appointments.find(
        (a) =>
          a.agentId === apptInput.agentId &&
          a.date === apptInput.date &&
          a.time === apptInput.time &&
          a.status !== 'Cancelled'
      );
      if (overlap) {
        const agentName = db.employees.find((e) => e.id === apptInput.agentId)?.name || 'Selected agent';
        return {
          ok: false,
          error: `Scheduling conflict: ${agentName} already has an appointment on ${apptInput.date} at ${apptInput.time}.`,
        };
      }

      const newAppt: Appointment = {
        ...apptInput,
        id: generateId('APT'),
        createdAt: new Date().toISOString(),
      };
      const lead = db.leads.find((l) => l.id === apptInput.leadId);
      const autoRule = db.automations.find((a) => a.id === 'AUTO-02' && a.enabled);

      persist((prev) => ({
        ...prev,
        appointments: [newAppt, ...prev.appointments],
        leads: prev.leads.map((l) =>
          l.id === apptInput.leadId
            ? {
                ...l,
                stage:
                  l.stage === 'New Enquiry' ||
                  l.stage === 'Contacted' ||
                  l.stage === 'Qualified' ||
                  l.stage === 'Property Shared'
                    ? 'Visit Scheduled'
                    : l.stage,
                stageUpdatedAt: new Date().toISOString(),
              }
            : l
        ),
        activities: appendActivity(prev, {
          entityType: 'appointment',
          entityId: newAppt.id,
          title: `${newAppt.type} booked for ${lead?.fullName || newAppt.leadId}`,
          description: `${newAppt.date} at ${newAppt.time} · ${newAppt.location}`,
        }),
        automationLogs: autoRule
          ? [
              {
                id: generateId('ALOG'),
                ruleId: autoRule.id,
                ruleName: autoRule.name,
                triggerEvent: `Site visit booked for ${lead?.fullName || newAppt.leadId}`,
                actionSummary: 'Timeline updated, WhatsApp confirmation drafted, internal reminder queued.',
                result: 'Success',
                timestamp: new Date().toISOString(),
              },
              ...prev.automationLogs,
            ]
          : prev.automationLogs,
      }));

      pushToast({ type: 'success', title: 'Appointment booked', description: `${newAppt.date} at ${newAppt.time}` });
      return { ok: true, appointment: newAppt };
    },
    [db.appointments, db.employees, db.leads, db.automations, persist, pushToast, currentUser]
  );

  const updateAppointmentStatus: CRMContextValue['updateAppointmentStatus'] = useCallback(
    (id, status, completionData) => {
      const appt = db.appointments.find((a) => a.id === id);
      if (!appt) return;
      const lead = db.leads.find((l) => l.id === appt.leadId);

      persist((prev) => ({
        ...prev,
        appointments: prev.appointments.map((a) =>
          a.id === id
            ? {
                ...a,
                status,
                feedback: completionData?.feedback ?? a.feedback,
                interestLevel: completionData?.interestLevel ?? a.interestLevel,
                nextAction: completionData?.nextAction ?? a.nextAction,
              }
            : a
        ),
        leads:
          status === 'Completed'
            ? prev.leads.map((l) =>
                l.id === appt.leadId
                  ? {
                      ...l,
                      stage: l.stage === 'Visit Scheduled' ? 'Visit Completed' : l.stage,
                      lastContact: new Date().toISOString(),
                      stageUpdatedAt: new Date().toISOString(),
                    }
                  : l
              )
            : prev.leads,
        activities: appendActivity(prev, {
          entityType: 'appointment',
          entityId: id,
          title: `Appointment ${status}: ${lead?.fullName || appt.leadId}`,
          description: completionData?.feedback || `${appt.type} on ${appt.date} at ${appt.time}.`,
        }),
      }));
      pushToast({ type: 'success', title: `Appointment ${status.toLowerCase()}` });
    },
    [db.appointments, db.leads, persist, pushToast, currentUser]
  );

  const rescheduleAppointment: CRMContextValue['rescheduleAppointment'] = useCallback(
    (id, date, time) => {
      const appt = db.appointments.find((a) => a.id === id);
      if (!appt) return { ok: false, error: 'Appointment not found' };
      const overlap = db.appointments.find(
        (a) => a.id !== id && a.agentId === appt.agentId && a.date === date && a.time === time && a.status !== 'Cancelled'
      );
      if (overlap) {
        return { ok: false, error: `Agent already has an appointment at ${time} on ${date}.` };
      }
      persist((prev) => ({
        ...prev,
        appointments: prev.appointments.map((a) => (a.id === id ? { ...a, date, time, status: 'Rescheduled' } : a)),
      }));
      pushToast({ type: 'info', title: 'Appointment rescheduled', description: `${date} at ${time}` });
      return { ok: true };
    },
    [db.appointments, persist, pushToast]
  );

  // --- CALL LOGGING & TASKS ---
  const logCall = useCallback(
    (callInput: Omit<CallLog, 'id' | 'timestamp'>) => {
      const now = new Date().toISOString();
      const call: CallLog = {
        ...callInput,
        id: generateId('CALL'),
        timestamp: now,
      };
      const lead = db.leads.find((l) => l.id === callInput.leadId);
      const isDNC = callInput.outcome === 'Do Not Contact';

      persist((prev) => ({
        ...prev,
        callLogs: [call, ...prev.callLogs],
        leads: prev.leads.map((l) =>
          l.id === callInput.leadId
            ? {
                ...l,
                lastContact: now,
                nextFollowUp: isDNC ? '' : callInput.nextFollowUpDate || l.nextFollowUp,
                doNotContact: isDNC ? true : l.doNotContact,
                status: isDNC ? 'Do Not Contact' : l.status,
                stage: l.stage === 'New Enquiry' && !isDNC ? 'Contacted' : l.stage,
              }
            : l
        ),
        tasks:
          !isDNC && callInput.nextFollowUpDate
            ? [
                {
                  id: generateId('TSK'),
                  leadId: callInput.leadId,
                  agentId: callInput.agentId,
                  title: callInput.nextAction || `Follow-up call with ${lead?.fullName || ''}`,
                  dueDate: callInput.nextFollowUpDate,
                  priority: lead?.priority || 'Warm',
                  status: 'Pending',
                  type: 'Callback',
                },
                ...prev.tasks,
              ]
            : prev.tasks,
        activities: appendActivity(prev, {
          entityType: 'lead',
          entityId: callInput.leadId,
          title: `Call logged (${callInput.outcome}) — ${lead?.fullName || ''}`,
          description: callInput.notes,
        }),
      }));

      pushToast({ type: 'success', title: 'Call logged', description: `Outcome: ${callInput.outcome}` });
    },
    [db.leads, persist, pushToast, currentUser]
  );

  const toggleTaskStatus = useCallback(
    (taskId: string) => {
      persist((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId ? { ...t, status: t.status === 'Completed' ? 'Pending' : 'Completed' } : t
        ),
      }));
    },
    [persist]
  );

  const addTask = useCallback(
    (taskInput: Omit<FollowUpTask, 'id'>) => {
      const task: FollowUpTask = { ...taskInput, id: generateId('TSK') };
      persist((prev) => ({ ...prev, tasks: [task, ...prev.tasks] }));
      pushToast({ type: 'success', title: 'Task added' });
    },
    [persist, pushToast]
  );

  // --- DEALS, PAYMENTS & COMMISSIONS ---
  const createDeal: CRMContextValue['createDeal'] = useCallback(
    ({ leadId, propertyId, buyerOffer, agentId }) => {
      const prop = db.properties.find((p) => p.id === propertyId);
      const lead = db.leads.find((l) => l.id === leadId);
      if (!prop || !lead) return { ok: false, error: 'Lead or property not found.' };
      if (prop.status === 'Sold') {
        return { ok: false, error: `${prop.title} is already Sold and cannot be entered into a new transaction.` };
      }
      const existingActive = db.deals.find((d) => d.propertyId === propertyId && d.stage !== 'Cancelled' && d.stage !== 'Closed');
      if (existingActive) {
        return { ok: true, deal: existingActive };
      }

      const assignedAgent = agentId || lead.assignedAgentId || prop.assignedAgentId || 'EMP-03';
      const offer = buyerOffer ?? Math.round(prop.askingPrice * 0.96);
      const calc = calculateCommissionBreakdown({
        finalPrice: offer,
        commissionType: 'Percentage',
        commissionRatePercent: db.settings.defaultCommissionRatePercent,
        fixedCommissionAmount: 0,
        agentSplitPercent: db.settings.defaultAgentSplitPercent,
      });

      const newDeal: Deal = {
        id: generateId('DEAL'),
        leadId,
        propertyId,
        agentId: assignedAgent,
        askingPrice: prop.askingPrice,
        buyerOffer: offer,
        sellerCounterOffer: prop.askingPrice,
        finalAgreedPrice: offer,
        negotiationHistory: [
          {
            id: generateId('NEG'),
            date: new Date().toISOString(),
            by: 'Buyer',
            authorName: lead.fullName,
            amount: offer,
            note: 'Initial negotiation opened from CRM.',
          },
        ],
        tokenAmount: 0,
        tokenApproved: false,
        discountApproved: true,
        remainingBalance: offer,
        expectedTransferDate: getISODateOffset(21),
        stage: 'Negotiation',
        commissionSide: 'Buyer',
        commissionType: 'Percentage',
        commissionRatePercent: db.settings.defaultCommissionRatePercent,
        fixedCommissionAmount: 0,
        agentSplitPercent: db.settings.defaultAgentSplitPercent,
        grossCommission: calc.grossCommission,
        agentCommission: calc.agentCommission,
        agencyNetShare: calc.agencyNetShare,
        commissionApproved: false,
        transferChecklist: [
          { id: 'CHK-1', label: 'Allotment & Title Verification (Demo)', status: 'Pending', responsiblePerson: 'Hamza Tariq' },
          { id: 'CHK-2', label: 'No Demand Certificate (NDC) Clearance', status: 'Pending', responsiblePerson: 'Usman Farooq' },
          { id: 'CHK-3', label: 'Bayana & Full Settlement Verification', status: 'Pending', responsiblePerson: 'Abuzar Aneeq' },
          { id: 'CHK-4', label: 'DHA Transfer Appointment Execution', status: 'Pending', responsiblePerson: 'Ayesha Siddiqui' },
        ],
        createdAt: new Date().toISOString(),
        notes: `Negotiation created for ${lead.fullName} on ${prop.title}.`,
      };

      persist((prev) => ({
        ...prev,
        deals: [newDeal, ...prev.deals],
        properties: prev.properties.map((p) => (p.id === propertyId ? { ...p, status: 'Under Negotiation' } : p)),
        leads: prev.leads.map((l) => (l.id === leadId ? { ...l, stage: 'Negotiation', stageUpdatedAt: new Date().toISOString() } : l)),
        activities: appendActivity(prev, {
          entityType: 'deal',
          entityId: newDeal.id,
          title: `Deal opened: ${lead.fullName} · ${prop.title}`,
          description: `Initial offer recorded at PKR ${offer.toLocaleString('en-PK')}.`,
        }),
      }));

      pushToast({ type: 'success', title: 'Deal room opened', description: `${lead.fullName} — ${prop.title}` });
      return { ok: true, deal: newDeal };
    },
    [db.properties, db.leads, db.deals, db.settings, persist, pushToast, currentUser]
  );

  const recordNegotiationOffer = useCallback(
    (dealId: string, by: 'Buyer' | 'Seller' | 'Agent' | 'Management', amount: number, note: string, setAsFinal = false) => {
      persist((prev) => {
        const target = prev.deals.find((d) => d.id === dealId);
        if (!target) return prev;
        const nextFinal = setAsFinal ? amount : target.finalAgreedPrice;
        const { approvedPaid } = calculateDealPaidAndRemaining({ ...target, finalAgreedPrice: nextFinal }, prev.payments);
        const calc = calculateCommissionBreakdown({
          finalPrice: nextFinal,
          commissionType: target.commissionType,
          commissionRatePercent: target.commissionRatePercent,
          fixedCommissionAmount: target.fixedCommissionAmount,
          agentSplitPercent: target.agentSplitPercent,
        });

        const entry = {
          id: generateId('NEG'),
          date: new Date().toISOString(),
          by,
          authorName: by === 'Management' ? currentUser.name : by,
          amount,
          note,
        };

        return {
          ...prev,
          deals: prev.deals.map((d) =>
            d.id === dealId
              ? {
                  ...d,
                  buyerOffer: by === 'Buyer' ? amount : d.buyerOffer,
                  sellerCounterOffer: by === 'Seller' ? amount : d.sellerCounterOffer,
                  finalAgreedPrice: nextFinal,
                  remainingBalance: Math.max(0, nextFinal - approvedPaid),
                  grossCommission: calc.grossCommission,
                  agentCommission: calc.agentCommission,
                  agencyNetShare: calc.agencyNetShare,
                  negotiationHistory: [...d.negotiationHistory, entry],
                }
              : d
          ),
          activities: appendActivity(prev, {
            entityType: 'deal',
            entityId: dealId,
            title: setAsFinal ? `Final agreed price set: PKR ${amount.toLocaleString('en-PK')}` : `${by} offer logged`,
            description: note,
          }),
        };
      });
      pushToast({ type: 'success', title: setAsFinal ? 'Final agreed price updated' : 'Offer logged' });
    },
    [persist, currentUser.name, pushToast]
  );

  const recordPayment: CRMContextValue['recordPayment'] = useCallback(
    (paymentInput) => {
      const deal = db.deals.find((d) => d.id === paymentInput.dealId);
      if (!deal) return { ok: false, error: 'Deal not found.' };
      if (paymentInput.amount <= 0) return { ok: false, error: 'Payment amount must be greater than zero.' };

      const autoApprove = !db.settings.requireTokenApproval && paymentInput.status !== 'Pending Approval';
      const status: Payment['status'] = autoApprove ? 'Approved' : paymentInput.status;

      const payment: Payment = {
        ...paymentInput,
        id: generateId('PAY'),
        status,
        approvedBy: status === 'Approved' ? currentUser.name : undefined,
      };

      persist((prev) => {
        const nextPayments = [payment, ...prev.payments];
        const { approvedPaid, remainingBalance } = calculateDealPaidAndRemaining(deal, nextPayments);
        const tokenTotal = nextPayments
          .filter((p) => p.dealId === deal.id && p.type === 'Token' && p.status === 'Approved')
          .reduce((s, p) => s + p.amount, 0);

        const syncVouchers = [...(prev.vouchers || [])];
        let syncedVoucherId: string | undefined;
        if (status === 'Approved') {
          const leadParty = prev.parties.find((p) => p.linkedLeadId === deal.leadId);
          const propProfile = prev.propertyFinancials.find((pf) => pf.propertyId === deal.propertyId);
          const isBrokerageToken = payment.type === 'Token' && (!propProfile || propProfile.model === 'Brokerage');
          const accId =
            payment.method === 'Cash (Demo)'
              ? prev.ledgerAccounts.find((a) => a.type === 'Cash')?.id || 'ACC-CASH-OFFICE'
              : prev.ledgerAccounts.find((a) => a.type === 'Bank')?.id || 'ACC-BANK-MEEZAN';
          const mappedMethod =
            payment.method === 'Cash (Demo)' ? 'Cash' : payment.method;
          const vRes = buildVoucherFromInput(
            {
              date: payment.paidDate || getISODateOffset(0),
              type: payment.type === 'Token' ? 'Token Received' : 'Paisa Mila',
              amount: payment.amount,
              paymentMethod: mappedMethod,
              accountId: accId,
              partyId: leadParty?.id,
              propertyId: deal.propertyId,
              dealId: deal.id,
              paymentId: payment.id,
              submissionKey: `CRM-PAY-${payment.id}`,
              heldAsAmanat: isBrokerageToken,
              reducesReceivable: Boolean(leadParty),
              description: `${payment.type} recorded via Deal Room (${deal.id}) — Ref ${payment.referenceNo}`,
              createdBy: currentUser.name,
            },
            syncVouchers
          );
          if (vRes.ok && vRes.voucher) {
            syncVouchers.unshift(vRes.voucher);
            syncedVoucherId = vRes.voucher.id;
          }
        }
        if (syncedVoucherId) {
          queueMicrotask(() => triggerRecentVoucher(syncedVoucherId!));
        }

        return {
          ...prev,
          payments: nextPayments,
          vouchers: syncVouchers,
          deals: prev.deals.map((d) =>
            d.id === deal.id
              ? {
                  ...d,
                  tokenAmount: tokenTotal || (payment.type === 'Token' ? payment.amount : d.tokenAmount),
                  tokenApproved: status === 'Approved' && payment.type === 'Token' ? true : d.tokenApproved,
                  remainingBalance,
                  stage:
                    payment.type === 'Token'
                      ? status === 'Approved'
                        ? 'Token Received'
                        : 'Token Pending'
                      : remainingBalance === 0
                      ? 'Transfer Pending'
                      : d.stage,
                }
              : d
          ),
          leads: prev.leads.map((l) =>
            l.id === deal.leadId
              ? {
                  ...l,
                  stage:
                    payment.type === 'Token'
                      ? status === 'Approved'
                        ? 'Token Received'
                        : 'Token Pending'
                      : remainingBalance === 0
                      ? 'Transfer Pending'
                      : l.stage,
                }
              : l
          ),
          properties:
            status === 'Approved' && payment.type === 'Token'
              ? prev.properties.map((p) => (p.id === deal.propertyId ? { ...p, status: 'Reserved' } : p))
              : prev.properties,
          activities: appendActivity(prev, {
            entityType: 'payment',
            entityId: payment.id,
            title: `${payment.type} payment recorded (${status})`,
            description: `Amount: PKR ${payment.amount.toLocaleString('en-PK')} · Paid approved total: PKR ${approvedPaid.toLocaleString('en-PK')}`,
          }),
        };
      });

      pushToast({ type: 'success', title: `${payment.type} payment recorded`, description: `Status: ${status}` });
      return { ok: true, payment };
    },
    [db.deals, db.settings.requireTokenApproval, currentUser.name, persist, pushToast]
  );

  const approvePayment: CRMContextValue['approvePayment'] = useCallback(
    (paymentId) => {
      const payment = db.payments.find((p) => p.id === paymentId);
      if (!payment) return { ok: false, error: 'Payment not found' };
      if (payment.type === 'Token' && !permissions.approveTokens) {
        return { ok: false, error: `Role "${currentRole}" cannot approve token payments.` };
      }

      persist((prev) => {
        const nextPayments = prev.payments.map((p) =>
          p.id === paymentId
            ? { ...p, status: 'Approved' as const, approvedBy: currentUser.name, paidDate: p.paidDate || getISODateOffset(0) }
            : p
        );
        const deal = prev.deals.find((d) => d.id === payment.dealId);
        if (!deal) return { ...prev, payments: nextPayments };

        const { remainingBalance } = calculateDealPaidAndRemaining(deal, nextPayments);
        const tokenTotal = nextPayments
          .filter((p) => p.dealId === deal.id && p.type === 'Token' && p.status === 'Approved')
          .reduce((s, p) => s + p.amount, 0);

        const syncVouchers = [...(prev.vouchers || [])];
        const leadParty = prev.parties.find((p) => p.linkedLeadId === deal.leadId);
        const propProfile = prev.propertyFinancials.find((pf) => pf.propertyId === deal.propertyId);
        const isBrokerageToken = payment.type === 'Token' && (!propProfile || propProfile.model === 'Brokerage');
        const accId =
          payment.method === 'Cash (Demo)'
            ? prev.ledgerAccounts.find((a) => a.type === 'Cash')?.id || 'ACC-CASH-OFFICE'
            : prev.ledgerAccounts.find((a) => a.type === 'Bank')?.id || 'ACC-BANK-MEEZAN';
        const vRes = buildVoucherFromInput(
          {
            date: payment.paidDate || getISODateOffset(0),
            type: payment.type === 'Token' ? 'Token Received' : 'Paisa Mila',
            amount: payment.amount,
            paymentMethod: payment.method === 'Cash (Demo)' ? 'Cash' : payment.method,
            accountId: accId,
            partyId: leadParty?.id,
            propertyId: deal.propertyId,
            dealId: deal.id,
            paymentId: payment.id,
            submissionKey: `CRM-PAY-${payment.id}`,
            heldAsAmanat: isBrokerageToken,
            reducesReceivable: Boolean(leadParty),
            description: `${payment.type} approved via Deal Room (${deal.id}) — Ref ${payment.referenceNo}`,
            createdBy: currentUser.name,
          },
          syncVouchers
        );
        if (vRes.ok && vRes.voucher) {
          syncVouchers.unshift(vRes.voucher);
          const vid = vRes.voucher.id;
          queueMicrotask(() => triggerRecentVoucher(vid));
        }

        return {
          ...prev,
          payments: nextPayments,
          vouchers: syncVouchers,
          deals: prev.deals.map((d) =>
            d.id === deal.id
              ? {
                  ...d,
                  tokenAmount: tokenTotal || d.tokenAmount,
                  tokenApproved: payment.type === 'Token' ? true : d.tokenApproved,
                  tokenApprovedBy: payment.type === 'Token' ? currentUser.name : d.tokenApprovedBy,
                  remainingBalance,
                  stage:
                    remainingBalance === 0
                      ? 'Transfer Pending'
                      : payment.type === 'Token'
                      ? 'Token Received'
                      : d.stage,
                }
              : d
          ),
          properties:
            payment.type === 'Token'
              ? prev.properties.map((p) => (p.id === deal.propertyId ? { ...p, status: 'Reserved' } : p))
              : prev.properties,
          leads: prev.leads.map((l) =>
            l.id === deal.leadId
              ? {
                  ...l,
                  stage:
                    remainingBalance === 0
                      ? 'Transfer Pending'
                      : payment.type === 'Token'
                      ? 'Token Received'
                      : l.stage,
                }
              : l
          ),
          activities: appendActivity(prev, {
            entityType: 'payment',
            entityId: paymentId,
            title: `${payment.type} payment approved by ${currentUser.name}`,
            description: `PKR ${payment.amount.toLocaleString('en-PK')} · Remaining balance: PKR ${remainingBalance.toLocaleString('en-PK')}`,
          }),
        };
      });

      pushToast({ type: 'success', title: 'Payment approved', description: 'Property status & balances updated.' });
      return { ok: true };
    },
    [db.payments, permissions.approveTokens, currentRole, currentUser.name, persist, pushToast]
  );

  const reversePayment = useCallback(
    (paymentId: string, reason: string) => {
      persist((prev) => {
        const payment = prev.payments.find((p) => p.id === paymentId);
        if (!payment) return prev;
        const nextPayments = prev.payments.map((p) =>
          p.id === paymentId ? { ...p, status: 'Reversed' as const, reversalReason: reason } : p
        );
        const deal = prev.deals.find((d) => d.id === payment.dealId);
        const remainingBalance = deal ? calculateDealPaidAndRemaining(deal, nextPayments).remainingBalance : 0;

        let nextVouchers = [...(prev.vouchers || [])];
        const linkedVoucher = nextVouchers.find((v) => v.paymentId === paymentId && v.status === 'Posted');
        if (linkedVoucher) {
          const revRes = createReversalVoucher(linkedVoucher, reason, currentUser.name, nextVouchers);
          if (revRes.ok && revRes.updatedOriginal && revRes.reversalVoucher) {
            nextVouchers = [
              revRes.reversalVoucher,
              ...nextVouchers.map((v) => (v.id === linkedVoucher.id ? revRes.updatedOriginal! : v)),
            ];
          }
        }

        return {
          ...prev,
          payments: nextPayments,
          vouchers: nextVouchers,
          deals: deal
            ? prev.deals.map((d) => (d.id === deal.id ? { ...d, remainingBalance } : d))
            : prev.deals,
          activities: appendActivity(prev, {
            entityType: 'payment',
            entityId: paymentId,
            title: `Payment reversed (${paymentId})`,
            description: `Reason: ${reason}`,
          }),
        };
      });
      pushToast({ type: 'warning', title: 'Payment reversed with audit note' });
    },
    [persist, pushToast, currentUser]
  );

  const updateChecklistItem = useCallback(
    (dealId: string, itemId: string, status: 'Pending' | 'In Progress' | 'Completed') => {
      persist((prev) => ({
        ...prev,
        deals: prev.deals.map((d) => {
          if (d.id !== dealId) return d;
          return {
            ...d,
            transferChecklist: d.transferChecklist.map((item) =>
              item.id === itemId
                ? {
                    ...item,
                    status,
                    approvedBy: status === 'Completed' ? currentUser.name : undefined,
                    completedDate: status === 'Completed' ? getISODateOffset(0) : undefined,
                  }
                : item
            ),
          };
        }),
      }));
    },
    [persist, currentUser.name]
  );

  const updateDealCommission: CRMContextValue['updateDealCommission'] = useCallback(
    (dealId, patch) => {
      persist((prev) => {
        const deal = prev.deals.find((d) => d.id === dealId);
        if (!deal) return prev;
        const commissionType = patch.commissionType ?? deal.commissionType;
        const commissionRatePercent = patch.commissionRatePercent ?? deal.commissionRatePercent;
        const fixedCommissionAmount = patch.fixedCommissionAmount ?? deal.fixedCommissionAmount;
        const agentSplitPercent = patch.agentSplitPercent ?? deal.agentSplitPercent;

        const calc = calculateCommissionBreakdown({
          finalPrice: deal.finalAgreedPrice,
          commissionType,
          commissionRatePercent,
          fixedCommissionAmount,
          agentSplitPercent,
        });

        const approved = patch.approve ?? deal.commissionApproved;

        const existingCom = prev.commissions.find((c) => c.dealId === dealId);
        const nextCommissions = existingCom
          ? prev.commissions.map((c) =>
              c.dealId === dealId
                ? {
                    ...c,
                    dealValue: deal.finalAgreedPrice,
                    ratePercent: commissionRatePercent,
                    grossCommission: calc.grossCommission,
                    agentSharePercent: agentSplitPercent,
                    agentCommission: calc.agentCommission,
                    agencyNetShare: calc.agencyNetShare,
                    approved,
                  }
                : c
            )
          : [
              {
                id: generateId('COM'),
                dealId,
                propertyId: deal.propertyId,
                leadId: deal.leadId,
                agentId: deal.agentId,
                dealValue: deal.finalAgreedPrice,
                ratePercent: commissionRatePercent,
                grossCommission: calc.grossCommission,
                agentSharePercent: agentSplitPercent,
                agentCommission: calc.agentCommission,
                agencyNetShare: calc.agencyNetShare,
                collectedAmount: 0,
                agentPaidOut: 0,
                status: 'Pending' as const,
                approved,
                createdAt: new Date().toISOString(),
              },
              ...prev.commissions,
            ];

        return {
          ...prev,
          deals: prev.deals.map((d) =>
            d.id === dealId
              ? {
                  ...d,
                  commissionType,
                  commissionRatePercent,
                  fixedCommissionAmount,
                  agentSplitPercent,
                  grossCommission: calc.grossCommission,
                  agentCommission: calc.agentCommission,
                  agencyNetShare: calc.agencyNetShare,
                  commissionApproved: approved,
                }
              : d
          ),
          commissions: nextCommissions,
        };
      });
      pushToast({ type: 'success', title: 'Commission structure reconciled' });
    },
    [persist, pushToast]
  );

  const closeDeal: CRMContextValue['closeDeal'] = useCallback(
    (dealId) => {
      if (!permissions.closeDeals) {
        return { ok: false, error: `Role "${currentRole}" does not have permission to close deals.` };
      }
      const deal = db.deals.find((d) => d.id === dealId);
      if (!deal) return { ok: false, error: 'Deal not found.' };
      if (deal.stage === 'Closed') return { ok: true };

      const prop = db.properties.find((p) => p.id === deal.propertyId);
      if (prop?.status === 'Sold') {
        return { ok: false, error: 'This property is already marked Sold and cannot be sold again.' };
      }

      const { remainingBalance } = calculateDealPaidAndRemaining(deal, db.payments);
      if (remainingBalance > 0) {
        return { ok: false, error: `Remaining balance of PKR ${remainingBalance.toLocaleString('en-PK')} must be cleared before closing.` };
      }

      const incompleteChecklist = deal.transferChecklist.some((c) => c.status !== 'Completed');
      if (incompleteChecklist) {
        return { ok: false, error: 'Complete all transfer checklist items before closing the deal.' };
      }

      const now = new Date().toISOString();
      const lead = db.leads.find((l) => l.id === deal.leadId);
      const calc = calculateCommissionBreakdown({
        finalPrice: deal.finalAgreedPrice,
        commissionType: deal.commissionType,
        commissionRatePercent: deal.commissionRatePercent,
        fixedCommissionAmount: deal.fixedCommissionAmount,
        agentSplitPercent: deal.agentSplitPercent,
      });

      const autoRule = db.automations.find((a) => a.id === 'AUTO-06' && a.enabled);

      persist((prev) => {
        const existingCom = prev.commissions.find((c) => c.dealId === dealId);
        const nextCommissions: CommissionRecord[] = existingCom
          ? prev.commissions.map((c) =>
              c.dealId === dealId
                ? {
                    ...c,
                    dealValue: deal.finalAgreedPrice,
                    grossCommission: calc.grossCommission,
                    agentCommission: calc.agentCommission,
                    agencyNetShare: calc.agencyNetShare,
                    collectedAmount: calc.grossCommission,
                    status: 'Collected',
                    approved: true,
                  }
                : c
            )
          : [
              {
                id: generateId('COM'),
                dealId,
                propertyId: deal.propertyId,
                leadId: deal.leadId,
                agentId: deal.agentId,
                dealValue: deal.finalAgreedPrice,
                ratePercent: deal.commissionRatePercent,
                grossCommission: calc.grossCommission,
                agentSharePercent: deal.agentSplitPercent,
                agentCommission: calc.agentCommission,
                agencyNetShare: calc.agencyNetShare,
                collectedAmount: calc.grossCommission,
                agentPaidOut: 0,
                status: 'Collected',
                approved: true,
                createdAt: now,
              },
              ...prev.commissions,
            ];

        const syncVouchers = [...(prev.vouchers || [])];
        if (calc.grossCommission > 0) {
          const leadParty = prev.parties.find((p) => p.linkedLeadId === deal.leadId);
          const agentParty = prev.parties.find((p) => p.linkedEmployeeId === deal.agentId);
          const bankAccId = prev.ledgerAccounts.find((a) => a.type === 'Bank')?.id || 'ACC-BANK-MEEZAN';
          const cRes = buildVoucherFromInput(
            {
              date: getISODateOffset(0),
              type: 'Commission',
              amount: calc.grossCommission,
              paymentMethod: 'Bank Transfer',
              accountId: bankAccId,
              partyId: leadParty?.id,
              counterPartyId: agentParty?.id,
              employeeId: deal.agentId,
              propertyId: deal.propertyId,
              dealId: deal.id,
              commissionId: nextCommissions.find((c) => c.dealId === dealId)?.id,
              agentShareAmount: calc.agentCommission,
              submissionKey: `CRM-COM-${deal.id}`,
              description: `Commission settled on Deal Close (${deal.id}) — ${prop?.title || deal.propertyId}`,
              createdBy: currentUser.name,
            },
            syncVouchers
          );
          if (cRes.ok && cRes.voucher) syncVouchers.unshift(cRes.voucher);
        }

        return {
          ...prev,
          deals: prev.deals.map((d) =>
            d.id === dealId
              ? {
                  ...d,
                  stage: 'Closed',
                  closedAt: now,
                  grossCommission: calc.grossCommission,
                  agentCommission: calc.agentCommission,
                  agencyNetShare: calc.agencyNetShare,
                  commissionApproved: true,
                }
              : d
          ),
          properties: prev.properties.map((p) => (p.id === deal.propertyId ? { ...p, status: 'Sold' } : p)),
          leads: prev.leads.map((l) =>
            l.id === deal.leadId ? { ...l, stage: 'Deal Closed', status: 'Converted', stageUpdatedAt: now } : l
          ),
          commissions: nextCommissions,
          vouchers: syncVouchers,
          activities: appendActivity(prev, {
            entityType: 'deal',
            entityId: dealId,
            title: `Deal Closed: ${lead?.fullName || deal.leadId} — ${prop?.title || deal.propertyId}`,
            description: `Final Price: PKR ${deal.finalAgreedPrice.toLocaleString('en-PK')} · Commission: PKR ${calc.grossCommission.toLocaleString('en-PK')}`,
          }),
          automationLogs: autoRule
            ? [
                {
                  id: generateId('ALOG'),
                  ruleId: autoRule.id,
                  ruleName: autoRule.name,
                  triggerEvent: `Deal ${dealId} closed`,
                  actionSummary: `Property ${deal.propertyId} marked Sold; commission PKR ${calc.grossCommission.toLocaleString('en-PK')} posted to ledger.`,
                  result: 'Success',
                  timestamp: now,
                },
                ...prev.automationLogs,
              ]
            : prev.automationLogs,
          notifications: [
            {
              id: generateId('NOTIF'),
              title: 'Transaction Closed Successfully',
              message: `${lead?.fullName || 'Client'} acquired ${prop?.title || 'property'} for PKR ${deal.finalAgreedPrice.toLocaleString('en-PK')}.`,
              category: 'Approval',
              timestamp: now,
              read: false,
              targetNav: 'dashboard',
            },
            ...prev.notifications,
          ],
        };
      });

      setRecentlyClosedDealId(dealId);
      pushToast({
        type: 'success',
        title: 'Deal Closed & Reconciled',
        description: `Inventory marked Sold and PKR ${calc.grossCommission.toLocaleString('en-PK')} commission recorded.`,
      });
      return { ok: true };
    },
    [permissions.closeDeals, currentRole, db.deals, db.properties, db.payments, db.leads, db.automations, persist, pushToast, currentUser]
  );

  const markCommissionPaidOut = useCallback(
    (commissionId: string) => {
      persist((prev) => {
        const target = prev.commissions.find((c) => c.id === commissionId);
        const syncVouchers = [...(prev.vouchers || [])];
        if (target && target.agentPaidOut < target.agentCommission) {
          const unpaid = target.agentCommission - target.agentPaidOut;
          const agentParty = prev.parties.find((p) => p.linkedEmployeeId === target.agentId);
          const bankAccId = prev.ledgerAccounts.find((a) => a.type === 'Bank')?.id || 'ACC-BANK-MEEZAN';
          const pRes = buildVoucherFromInput(
            {
              date: getISODateOffset(0),
              type: 'Paisa Diya',
              amount: unpaid,
              paymentMethod: 'Bank Transfer',
              accountId: bankAccId,
              partyId: agentParty?.id,
              employeeId: target.agentId,
              dealId: target.dealId,
              commissionId: target.id,
              reducesPayable: true,
              submissionKey: `CRM-PAYOUT-${target.id}`,
              description: `Agent commission payout for ${target.dealId}`,
              createdBy: currentUser.name,
            },
            syncVouchers
          );
          if (pRes.ok && pRes.voucher) syncVouchers.unshift(pRes.voucher);
        }

        return {
          ...prev,
          vouchers: syncVouchers,
          commissions: prev.commissions.map((c) =>
            c.id === commissionId
              ? { ...c, agentPaidOut: c.agentCommission, status: 'Paid Out', approved: true }
              : c
          ),
        };
      });
      pushToast({ type: 'success', title: 'Agent payout marked complete' });
    },
    [persist, pushToast, currentUser.name]
  );

  const updateEmployeeTarget = useCallback(
    (empId: string, volume: number, dealsCount: number) => {
      persist((prev) => ({
        ...prev,
        employees: prev.employees.map((e) =>
          e.id === empId ? { ...e, monthlyTargetVolume: volume, monthlyTargetDeals: dealsCount } : e
        ),
      }));
      pushToast({ type: 'success', title: 'Agent target updated' });
    },
    [persist, pushToast]
  );

  const toggleAutomation = useCallback(
    (ruleId: string) => {
      persist((prev) => ({
        ...prev,
        automations: prev.automations.map((a) => (a.id === ruleId ? { ...a, enabled: !a.enabled } : a)),
      }));
    },
    [persist]
  );

  const updateTemplate = useCallback(
    (id: string, content: string) => {
      persist((prev) => ({
        ...prev,
        templates: prev.templates.map((t) => (t.id === id ? { ...t, content } : t)),
      }));
      pushToast({ type: 'success', title: 'Template saved' });
    },
    [persist, pushToast]
  );

  const updateSettings = useCallback(
    (patch: Partial<BusinessSettings>) => {
      persist((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }));
      pushToast({ type: 'success', title: 'Business settings saved' });
    },
    [persist, pushToast]
  );

  const markNotificationRead = useCallback(
    (id: string) => {
      persist((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
      }));
    },
    [persist]
  );

  const markAllNotificationsRead = useCallback(() => {
    persist((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, [persist]);

  const resetAllData = useCallback(async () => {
    const fresh = await resetDatabaseToSeed();
    setDb(fresh);
    setSelectedLeadId(null);
    setSelectedPropertyId(null);
    setSelectedDealId(null);
    setPresentation({ active: false, step: 1 });
    pushToast({ type: 'info', title: 'Sample database reset', description: 'All demonstration records restored to default.' });
  }, [pushToast]);

  const restoreDatabaseBackup = useCallback(
    (data: CRMDatabase) => {
      const { db: migrated } = migrateDatabaseToV2(data);
      persist(() => migrated);
      pushToast({ type: 'success', title: 'Backup restored & verified' });
    },
    [persist, pushToast]
  );

  // --- v2 ACCOUNTING & BAHI KHATA ACTIONS ---
  const openNayiEntry = useCallback((prefill?: NayiEntryPrefill) => {
    setNayiEntryPrefill(prefill || null);
    setNayiEntryOpen(true);
  }, []);

  const closeNayiEntry = useCallback(() => {
    setNayiEntryOpen(false);
    setNayiEntryPrefill(null);
  }, []);

  const toggleAccountingFullscreen = useCallback(() => {
    setAccountingFullscreen((prev) => !prev);
  }, []);

  const togglePrivacyMode = useCallback(() => {
    persist((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        privacyMode: !prev.settings.privacyMode,
      },
    }));
  }, [persist]);

  const toggleNumberDisplayMode = useCallback(() => {
    persist((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        numberDisplayMode: prev.settings.numberDisplayMode === 'exact' ? 'compact' : 'exact',
      },
    }));
  }, [persist]);

  const formatDisplayPKR = useCallback(
    (amount: number, forceExact = false) =>
      formatPKRWithMode(amount, {
        compact: forceExact ? false : db.settings.numberDisplayMode !== 'exact',
        privacyMode: db.settings.privacyMode,
      }),
    [db.settings.numberDisplayMode, db.settings.privacyMode]
  );

  const postVoucher: CRMContextValue['postVoucher'] = useCallback(
    (input) => {
      const res = buildVoucherFromInput(
        {
          ...input,
          createdBy: currentUser.name,
        },
        db.vouchers || []
      );
      if (!res.ok || !res.voucher) {
        return { ok: false, error: res.error || 'Invalid voucher entry' };
      }
      const voucher = res.voucher;

      persist((prev) => {
        const nextProfiles =
          voucher.propertyId && voucher.status === 'Posted'
            ? prev.propertyFinancials.map((pf) => {
                if (pf.propertyId !== voucher.propertyId) return pf;
                return {
                  ...pf,
                  heldByAgencyAmanat: Math.max(0, pf.heldByAgencyAmanat + voucher.amanatDelta),
                };
              })
            : prev.propertyFinancials;

        return {
          ...prev,
          vouchers: [voucher, ...(prev.vouchers || [])],
          propertyFinancials: nextProfiles,
          activities: appendActivity(prev, {
            entityType: 'payment',
            entityId: voucher.id,
            title: `${voucher.type} (${voucher.voucherNo}) — ${voucher.status}`,
            description: `PKR ${voucher.amount.toLocaleString('en-PK')} · ${voucher.description}`,
          }),
        };
      });

      triggerRecentVoucher(voucher.id);
      pushToast({
        type: 'success',
        title: voucher.status === 'Draft' ? `Saved Draft (${voucher.voucherNo})` : `Entry Posted (${voucher.voucherNo})`,
        description: voucher.description,
      });
      return { ok: true, voucher };
    },
    [currentUser.name, db.vouchers, persist, pushToast, triggerRecentVoucher]
  );

  const reverseVoucher: CRMContextValue['reverseVoucher'] = useCallback(
    (voucherId, reason) => {
      const target = (db.vouchers || []).find((v) => v.id === voucherId);
      if (!target) return { ok: false, error: 'Voucher not found.' };
      const res = createReversalVoucher(target, reason || 'Manual reversal', currentUser.name, db.vouchers || []);
      if (!res.ok || !res.updatedOriginal || !res.reversalVoucher) {
        return { ok: false, error: res.error };
      }

      persist((prev) => ({
        ...prev,
        vouchers: [
          res.reversalVoucher!,
          ...prev.vouchers.map((v) => (v.id === voucherId ? res.updatedOriginal! : v)),
        ],
        activities: appendActivity(prev, {
          entityType: 'payment',
          entityId: voucherId,
          title: `Voucher Reversed: ${target.voucherNo}`,
          description: `Linked Reversal: ${res.reversalVoucher!.voucherNo} · Reason: ${reason}`,
        }),
      }));
      pushToast({ type: 'warning', title: `Reversed ${target.voucherNo}`, description: `Audit voucher ${res.reversalVoucher.voucherNo} created.` });
      return { ok: true };
    },
    [db.vouchers, currentUser.name, persist, pushToast]
  );

  const postDraftVoucher = useCallback(
    (voucherId: string) => {
      persist((prev) => ({
        ...prev,
        vouchers: prev.vouchers.map((v) =>
          v.id === voucherId && v.status === 'Draft'
            ? { ...v, status: 'Posted', approvedBy: currentUser.name }
            : v
        ),
      }));
      pushToast({ type: 'success', title: 'Draft voucher posted to ledger' });
    },
    [persist, currentUser.name, pushToast]
  );

  const discardDraftVoucher = useCallback(
    (voucherId: string) => {
      persist((prev) => ({
        ...prev,
        vouchers: prev.vouchers.filter((v) => !(v.id === voucherId && v.status === 'Draft')),
      }));
      pushToast({ type: 'info', title: 'Draft entry discarded' });
    },
    [persist, pushToast]
  );

  const upsertParty: CRMContextValue['upsertParty'] = useCallback(
    (partyInput) => {
      if (partyInput.id) {
        const updated: PartyAccount = {
          ...(db.parties.find((p) => p.id === partyInput.id) || {
            id: partyInput.id,
            createdAt: getISODateOffset(0),
          }),
          ...partyInput,
          id: partyInput.id,
          createdAt: db.parties.find((p) => p.id === partyInput.id)?.createdAt || getISODateOffset(0),
        };
        persist((prev) => ({
          ...prev,
          parties: prev.parties.map((p) => (p.id === updated.id ? updated : p)),
        }));
        pushToast({ type: 'success', title: `Party updated: ${updated.name}` });
        return updated;
      }

      const created: PartyAccount = {
        ...partyInput,
        id: generateId('PARTY'),
        createdAt: getISODateOffset(0),
      };
      persist((prev) => ({
        ...prev,
        parties: [created, ...(prev.parties || [])],
      }));
      pushToast({ type: 'success', title: `Party created: ${created.name}` });
      return created;
    },
    [db.parties, persist, pushToast]
  );

  const updateAccountOpeningBalance = useCallback(
    (accountId: string, openingBalance: number, openingDate?: string) => {
      persist((prev) => ({
        ...prev,
        ledgerAccounts: prev.ledgerAccounts.map((a) =>
          a.id === accountId
            ? { ...a, openingBalance, openingDate: openingDate || a.openingDate }
            : a
        ),
      }));
      pushToast({ type: 'success', title: 'Account opening balance updated' });
    },
    [persist, pushToast]
  );

  const addLedgerAccount = useCallback(
    (account: Omit<LedgerAccount, 'id'>) => {
      const created: LedgerAccount = { ...account, id: generateId('ACC') };
      persist((prev) => ({
        ...prev,
        ledgerAccounts: [...(prev.ledgerAccounts || []), created],
      }));
      pushToast({ type: 'success', title: `Account added: ${created.name}` });
    },
    [persist, pushToast]
  );

  const recordDailyClosing: CRMContextValue['recordDailyClosing'] = useCallback(
    (closing) => {
      const discrepancy = closing.countedCash - closing.expectedCash;
      const record: DailyClosingRecord = {
        ...closing,
        id: generateId('DCL'),
        discrepancy,
        closedBy: currentUser.name,
        closedAt: new Date().toISOString(),
      };
      persist((prev) => ({
        ...prev,
        dailyClosings: [record, ...(prev.dailyClosings || [])],
        activities: appendActivity(prev, {
          entityType: 'system',
          entityId: record.id,
          title: `Daily Cash Closing Recorded (${record.date})`,
          description: `Expected PKR ${record.expectedCash.toLocaleString('en-PK')} · Counted PKR ${record.countedCash.toLocaleString('en-PK')} · Variance PKR ${discrepancy.toLocaleString('en-PK')}`,
        }),
      }));
      pushToast({ type: 'success', title: 'Daily cash closing saved' });
    },
    [currentUser.name, persist, pushToast]
  );

  const upsertPropertyFinancials = useCallback(
    (profile: PropertyFinancialProfile) => {
      persist((prev) => {
        const exists = prev.propertyFinancials.some((pf) => pf.propertyId === profile.propertyId);
        return {
          ...prev,
          propertyFinancials: exists
            ? prev.propertyFinancials.map((pf) => (pf.propertyId === profile.propertyId ? profile : pf))
            : [profile, ...prev.propertyFinancials],
        };
      });
      pushToast({ type: 'success', title: 'Property financial profile saved' });
    },
    [persist, pushToast]
  );

  const addPropertyExpenseItem = useCallback(
    (propertyId: string, item: Omit<PropertyExpenseItem, 'id'>, payFromAccountId?: string) => {
      const expId = generateId('PEXP');
      let createdVoucher: LedgerVoucher | undefined;
      if (payFromAccountId) {
        const vRes = buildVoucherFromInput(
          {
            date: item.date,
            type: 'Owned Property Purchase',
            amount: item.amount,
            paymentMethod: payFromAccountId.includes('CASH') ? 'Cash' : 'Bank Transfer',
            accountId: payFromAccountId,
            propertyId,
            description: `${item.category}: ${item.description}`,
            createdBy: currentUser.name,
          },
          db.vouchers || []
        );
        if (vRes.ok && vRes.voucher) createdVoucher = vRes.voucher;
      }

      persist((prev) => ({
        ...prev,
        vouchers: createdVoucher ? [createdVoucher, ...prev.vouchers] : prev.vouchers,
        propertyFinancials: prev.propertyFinancials.map((pf) =>
          pf.propertyId === propertyId
            ? {
                ...pf,
                expenses: [...pf.expenses, { ...item, id: expId, voucherId: createdVoucher?.id }],
              }
            : pf
        ),
      }));
      pushToast({ type: 'success', title: 'Property cost item added' });
    },
    [currentUser.name, db.vouchers, persist, pushToast]
  );

  const distributeInvestorProfit: CRMContextValue['distributeInvestorProfit'] = useCallback(
    (propertyId, totalProfitAmount, accountId, date) => {
      const pf = db.propertyFinancials.find((p) => p.propertyId === propertyId);
      if (!pf) return { ok: false, error: 'Property financial profile not found.' };
      if (!pf.isSold) {
        return { ok: false, error: 'Profit distribution requires the joint property to be sold / profit realized.' };
      }
      if (totalProfitAmount <= 0) return { ok: false, error: 'Distribution amount must be greater than zero.' };

      const newVouchers: LedgerVoucher[] = [];
      const runningList = [...(db.vouchers || [])];
      const updatedInvestors = pf.investors.map((inv) => {
        const shareAmt = Math.round((totalProfitAmount * inv.profitSharePercent) / 100);
        if (shareAmt > 0 && inv.partyId !== 'PARTY-DIVINE-EQUITY') {
          const vRes = buildVoucherFromInput(
            {
              date,
              type: 'Investor Distribution',
              amount: shareAmt,
              paymentMethod: accountId.includes('CASH') ? 'Cash' : 'Bank Transfer',
              accountId,
              partyId: inv.partyId,
              propertyId,
              description: `Investor profit share (${inv.profitSharePercent}%) distributed from ${propertyId}`,
              createdBy: currentUser.name,
            },
            runningList
          );
          if (vRes.ok && vRes.voucher) {
            runningList.push(vRes.voucher);
            newVouchers.push(vRes.voucher);
          }
        }
        return {
          ...inv,
          distributedProfit: inv.distributedProfit + shareAmt,
        };
      });

      persist((prev) => ({
        ...prev,
        vouchers: [...newVouchers, ...prev.vouchers],
        propertyFinancials: prev.propertyFinancials.map((p) =>
          p.propertyId === propertyId ? { ...p, investors: updatedInvestors } : p
        ),
      }));
      pushToast({ type: 'success', title: 'Investor profit shares distributed' });
      return { ok: true };
    },
    [db.propertyFinancials, db.vouchers, currentUser.name, persist, pushToast]
  );

  const addRecurringExpenseTemplate = useCallback(
    (tpl: Omit<RecurringExpenseTemplate, 'id'>) => {
      const created: RecurringExpenseTemplate = { ...tpl, id: generateId('REC') };
      persist((prev) => ({
        ...prev,
        recurringExpenses: [created, ...(prev.recurringExpenses || [])],
      }));
      pushToast({ type: 'success', title: 'Recurring expense template added' });
    },
    [persist, pushToast]
  );

  const runRecurringExpenseNow = useCallback(
    (tplId: string) => {
      const tpl = (db.recurringExpenses || []).find((r) => r.id === tplId);
      if (!tpl) return;
      const today = getISODateOffset(0);
      const res = postVoucher({
        date: today,
        type: 'Kharcha',
        amount: tpl.amount,
        paymentMethod: tpl.paymentMethod,
        accountId: tpl.accountId,
        expenseCategory: tpl.category,
        description: `${tpl.title} (Recurring)`,
      });
      if (res.ok) {
        persist((prev) => ({
          ...prev,
          recurringExpenses: prev.recurringExpenses.map((r) =>
            r.id === tplId ? { ...r, lastGeneratedMonth: today.slice(0, 7) } : r
          ),
        }));
      }
    },
    [db.recurringExpenses, postVoucher, persist]
  );

  const toggleRecurringExpense = useCallback(
    (tplId: string) => {
      persist((prev) => ({
        ...prev,
        recurringExpenses: prev.recurringExpenses.map((r) =>
          r.id === tplId ? { ...r, active: !r.active } : r
        ),
      }));
    },
    [persist]
  );

  const upsertInstallmentSchedule = useCallback(
    (item: Omit<InstallmentScheduleItem, 'id'> & { id?: string }) => {
      persist((prev) => {
        if (item.id) {
          return {
            ...prev,
            installmentSchedules: prev.installmentSchedules.map((s) =>
              s.id === item.id ? ({ ...s, ...item, id: item.id } as InstallmentScheduleItem) : s
            ),
          };
        }
        const created: InstallmentScheduleItem = { ...item, id: generateId('INST') };
        return {
          ...prev,
          installmentSchedules: [...(prev.installmentSchedules || []), created],
        };
      });
      pushToast({ type: 'success', title: 'Installment schedule saved' });
    },
    [persist, pushToast]
  );

  const sendInstallmentReminder = useCallback(
    (itemId: string) => {
      persist((prev) => ({
        ...prev,
        installmentSchedules: prev.installmentSchedules.map((s) =>
          s.id === itemId ? { ...s, lastReminderSentAt: new Date().toISOString() } : s
        ),
      }));
      pushToast({
        type: 'success',
        title: 'WhatsApp / Email payment reminder logged (Demo)',
        description: 'Reminder timestamp recorded on installment schedule.',
      });
    },
    [persist, pushToast]
  );

  // --- PRESENTATION SCENARIO ("FROM ENQUIRY TO CLOSED DEAL" FOR SARA MALIK) ---
  const resetPresentationScenario = useCallback(() => {
    persist((prev) => {
      const freshSeed = createSeedDatabase();
      const freshSara = freshSeed.leads.find((l) => l.id === 'LEAD-SARA')!;
      const freshProp3 = freshSeed.properties.find((p) => p.id === 'PROP-003')!;

      const saraDealIds = new Set(prev.deals.filter((d) => d.leadId === 'LEAD-SARA').map((d) => d.id));

      return {
        ...prev,
        leads: prev.leads.map((l) => (l.id === 'LEAD-SARA' ? freshSara : l)),
        properties: prev.properties.map((p) => (p.id === 'PROP-003' ? freshProp3 : p)),
        deals: prev.deals.filter((d) => d.leadId !== 'LEAD-SARA'),
        payments: prev.payments.filter((p) => !saraDealIds.has(p.dealId) && p.leadId !== 'LEAD-SARA'),
        commissions: prev.commissions.filter((c) => !saraDealIds.has(c.dealId) && c.leadId !== 'LEAD-SARA'),
        appointments: prev.appointments.filter((a) => a.leadId !== 'LEAD-SARA'),
        conversations: prev.conversations.map((c) =>
          c.id === 'CONV-SARA' ? freshSeed.conversations.find((fc) => fc.id === 'CONV-SARA')! : c
        ),
      };
    });
    setSelectedLeadId('LEAD-SARA');
    setSelectedLeadTab('overview');
    setActiveNav('leads');
    setPresentation({ active: true, step: 1 });
    pushToast({ type: 'info', title: 'Presentation scenario reset', description: 'Sara Malik & PROP-003 ready from Step 1.' });
  }, [persist, pushToast]);

  const startPresentation = useCallback(() => {
    resetPresentationScenario();
  }, [resetPresentationScenario]);

  const exitPresentation = useCallback(() => {
    setPresentation((p) => ({ ...p, active: false }));
  }, []);

  const executePresentationStep = useCallback(
    (step: number) => {
      // Ensure clean UI state & perform real application actions for each step!
      if (step === 1) {
        setActiveNav('leads');
        setSelectedPropertyId(null);
        setSelectedLeadTab('overview');
        setSelectedLeadId('LEAD-SARA');
      } else if (step === 2) {
        setActiveNav('leads');
        setSelectedLeadId('LEAD-SARA');
        setSelectedLeadTab('communication');
      } else if (step === 3) {
        setSelectedLeadId(null);
        setActiveNav('divine-match');
      } else if (step === 4) {
        setActiveNav('divine-match');
        // Ensure PROP-003 is shortlisted for Sara Malik
        persist((prev) => ({
          ...prev,
          leads: prev.leads.map((l) =>
            l.id === 'LEAD-SARA' && !l.shortlistedPropertyIds.includes('PROP-003')
              ? { ...l, shortlistedPropertyIds: ['PROP-003', ...l.shortlistedPropertyIds] }
              : l
          ),
        }));
      } else if (step === 5) {
        setComparePropertyIds(['PROP-003', 'PROP-012', 'PROP-013']);
        setActiveNav('comparisons');
      } else if (step === 6) {
        const waText =
          'Assalam-o-Alaikum Sara, based on your PKR 95 Lakh budget for a 10 Marla plot in DHA Phase 3 Sector L, Divine Match recommends Plot #418 (Street 14, Sector L) at PKR 92 Lakh (98% Match). I have also attached two Sector K/M comparables for your review. Shall we book a visit tomorrow?';
        const alreadySent = db.conversations
          .find((c) => c.leadId === 'LEAD-SARA')
          ?.messages.some((m) => m.attachedPropertyId === 'PROP-003');
        if (!alreadySent) {
          sendWhatsAppMessage('LEAD-SARA', waText, 'PROP-003');
        }
        setActiveNav('communications');
      } else if (step === 7) {
        // Assign Ayesha Siddiqui (EMP-03) and book site visit if not yet booked
        const existingAppt = db.appointments.find((a) => a.leadId === 'LEAD-SARA' && a.propertyId === 'PROP-003');
        if (!db.leads.find((l) => l.id === 'LEAD-SARA')?.assignedAgentId) {
          assignLead('LEAD-SARA', 'EMP-03');
        }
        if (!existingAppt) {
          const visitDate = getISODateOffset(1);
          // pick an available slot for EMP-03
          const slots = ['11:00', '12:00', '15:00', '16:00', '17:00'];
          const freeSlot =
            slots.find((t) => !db.appointments.some((a) => a.agentId === 'EMP-03' && a.date === visitDate && a.time === t)) ||
            '16:00';
          const res = scheduleAppointment({
            leadId: 'LEAD-SARA',
            propertyId: 'PROP-003',
            agentId: 'EMP-03',
            type: 'Physical Property Visit',
            date: visitDate,
            time: freeSlot,
            durationMinutes: 45,
            location: 'DHA Phase 3, Sector L, Street 14, Plot #418',
            status: 'Scheduled',
            notes: 'Guided investment inspection for Sara Malik.',
          });
          if (res.appointment) {
            setPresentation((p) => ({ ...p, saraVisitId: res.appointment?.id }));
          }
        }
        setActiveNav('site-visits');
      } else if (step === 8) {
        const appt = db.appointments.find((a) => a.leadId === 'LEAD-SARA');
        if (appt && appt.status !== 'Completed') {
          updateAppointmentStatus(appt.id, 'Completed', {
            feedback: 'Sara Malik liked the 40ft street width and proximity to Sector L commercial. Ready to submit formal offer.',
            interestLevel: 'High',
            nextAction: 'Submit PKR 90 Lakh negotiation offer',
          });
        }
        setActiveNav('site-visits');
      } else if (step === 9) {
        // Create deal and negotiate final price of PKR 90 Lakh (9,000,000)
        let deal = db.deals.find((d) => d.leadId === 'LEAD-SARA' && d.propertyId === 'PROP-003');
        if (!deal) {
          const created = createDeal({
            leadId: 'LEAD-SARA',
            propertyId: 'PROP-003',
            buyerOffer: 8_850_000,
            agentId: 'EMP-03',
          });
          deal = created.deal;
        }
        if (deal && deal.finalAgreedPrice !== 9_000_000) {
          recordNegotiationOffer(
            deal.id,
            'Management',
            9_000_000,
            'Sara Malik offered PKR 88.5 Lakh; seller agreed to PKR 90 Lakh final price after MD mediation.',
            true
          );
        }
        if (deal) setSelectedDealId(deal.id);
        setActiveNav('deals');
      } else if (step === 10) {
        const deal = db.deals.find((d) => d.leadId === 'LEAD-SARA' && d.propertyId === 'PROP-003');
        if (deal) {
          setSelectedDealId(deal.id);
          const existingToken = db.payments.find((p) => p.dealId === deal.id && p.type === 'Token' && p.status !== 'Reversed');
          if (!existingToken) {
            const res = recordPayment({
              dealId: deal.id,
              leadId: 'LEAD-SARA',
              propertyId: 'PROP-003',
              type: 'Token',
              amount: 500_000,
              dueDate: getISODateOffset(0),
              paidDate: getISODateOffset(0),
              status: 'Approved',
              method: 'Pay Order',
              referenceNo: 'PO-SARA-9001',
              recordedBy: 'Ayesha Siddiqui',
              notes: 'PKR 5 Lakh bayana token payment approved by Managing Director.',
            });
            if (res.payment && res.payment.status === 'Pending Approval') {
              approvePayment(res.payment.id);
            }
          } else if (existingToken.status === 'Pending Approval') {
            approvePayment(existingToken.id);
          }
        }
        setActiveNav('payments');
      } else if (step === 11) {
        const deal = db.deals.find((d) => d.leadId === 'LEAD-SARA' && d.propertyId === 'PROP-003');
        if (deal) {
          setSelectedDealId(deal.id);
          const hasFinal = db.payments.some(
            (p) => p.dealId === deal.id && p.type === 'Final Settlement' && p.status === 'Approved'
          );
          if (!hasFinal) {
            const res = recordPayment({
              dealId: deal.id,
              leadId: 'LEAD-SARA',
              propertyId: 'PROP-003',
              type: 'Final Settlement',
              amount: 8_500_000,
              dueDate: getISODateOffset(0),
              paidDate: getISODateOffset(0),
              status: 'Approved',
              method: 'Bank Transfer',
              referenceNo: 'IBFT-SARA-8500',
              recordedBy: 'Abuzar Aneeq',
              notes: 'Remaining PKR 85 Lakh settlement received (Demo).',
            });
            if (res.payment && res.payment.status === 'Pending Approval') {
              approvePayment(res.payment.id);
            }
          }
          // Complete all transfer checklist items
          persist((prev) => ({
            ...prev,
            deals: prev.deals.map((d) =>
              d.id === deal.id
                ? {
                    ...d,
                    transferChecklist: d.transferChecklist.map((item) => ({
                      ...item,
                      status: 'Completed',
                      approvedBy: 'Abuzar Aneeq',
                      completedDate: getISODateOffset(0),
                    })),
                  }
                : d
            ),
          }));
        }
        setActiveNav('transfers');
      } else if (step === 12) {
        const deal = db.deals.find((d) => d.leadId === 'LEAD-SARA' && d.propertyId === 'PROP-003');
        if (deal) {
          setSelectedDealId(deal.id);
          updateDealCommission(deal.id, {
            commissionType: 'Percentage',
            commissionRatePercent: 1,
            agentSplitPercent: 40,
            approve: true,
          });
        }
        setActiveNav('commissions');
      } else if (step === 13) {
        const deal = db.deals.find((d) => d.leadId === 'LEAD-SARA' && d.propertyId === 'PROP-003');
        if (deal) {
          setSelectedDealId(deal.id);
          if (deal.stage !== 'Closed') {
            closeDeal(deal.id);
          }
        }
        setActiveNav('deals');
      } else if (step === 14) {
        setSelectedDealId(null);
        setSelectedLeadId(null);
        setSelectedPropertyId(null);
        setActiveNav('dashboard');
      }
    },
    [
      db.conversations,
      db.appointments,
      db.leads,
      db.deals,
      db.payments,
      persist,
      sendWhatsAppMessage,
      assignLead,
      scheduleAppointment,
      updateAppointmentStatus,
      createDeal,
      recordNegotiationOffer,
      recordPayment,
      approvePayment,
      updateDealCommission,
      closeDeal,
    ]
  );

  const goToPresentationStep = useCallback(
    (step: number) => {
      const clamped = Math.max(1, Math.min(14, step));
      setPresentation((p) => ({ ...p, active: true, step: clamped }));
      executePresentationStep(clamped);
    },
    [executePresentationStep]
  );

  return (
    <CRMContext.Provider
      value={{
        db,
        loading,
        activeWorkspace,
        switchWorkspace,
        activeNav,
        setActiveNav,
        navFilterHint,
        setNavFilterHint,
        motionTier,
        recentVoucherId,
        recentlyClosedDealId,
        dismissClosedDealBanner,
        currentRole,
        setCurrentRole,
        currentUser,
        permissions,
        selectedLeadId,
        setSelectedLeadId,
        selectedLeadTab,
        setSelectedLeadTab,
        selectedPropertyId,
        setSelectedPropertyId,
        selectedDealId,
        setSelectedDealId,
        comparePropertyIds,
        toggleCompareProperty,
        setComparePropertyIds,
        showIntro,
        setShowIntro,
        replayIntro,
        intelligenceOpen,
        setIntelligenceOpen,
        quickAddType,
        setQuickAddType,
        toasts,
        pushToast,
        dismissToast,
        toggleTheme,
        presentation,
        startPresentation,
        exitPresentation,
        goToPresentationStep,
        executePresentationStep,
        resetPresentationScenario,
        addLead,
        updateLead,
        archiveLead,
        assignLead,
        moveLeadStage,
        toggleShortlistProperty,
        sendWhatsAppMessage,
        addProperty,
        updateProperty,
        archiveProperty,
        scheduleAppointment,
        updateAppointmentStatus,
        rescheduleAppointment,
        logCall,
        toggleTaskStatus,
        addTask,
        createDeal,
        recordNegotiationOffer,
        recordPayment,
        approvePayment,
        reversePayment,
        updateChecklistItem,
        updateDealCommission,
        closeDeal,
        markCommissionPaidOut,
        updateEmployeeTarget,
        toggleAutomation,
        updateTemplate,
        updateSettings,
        markNotificationRead,
        markAllNotificationsRead,
        resetAllData,
        restoreDatabaseBackup,
        nayiEntryOpen,
        nayiEntryPrefill,
        openNayiEntry,
        closeNayiEntry,
        selectedPartyId,
        setSelectedPartyId,
        accountingFullscreen,
        setAccountingFullscreen,
        toggleAccountingFullscreen,
        togglePrivacyMode,
        toggleNumberDisplayMode,
        formatDisplayPKR,
        postVoucher,
        reverseVoucher,
        postDraftVoucher,
        discardDraftVoucher,
        upsertParty,
        updateAccountOpeningBalance,
        addLedgerAccount,
        recordDailyClosing,
        upsertPropertyFinancials,
        addPropertyExpenseItem,
        distributeInvestorProfit,
        addRecurringExpenseTemplate,
        runRecurringExpenseNow,
        toggleRecurringExpense,
        upsertInstallmentSchedule,
        sendInstallmentReminder,
      }}
    >
      {children}
    </CRMContext.Provider>
  );
}

export function useCRM() {
  const ctx = useContext(CRMContext);
  if (!ctx) throw new Error('useCRM must be used within CRMProvider');
  return ctx;
}
