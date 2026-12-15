import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  ArrowDownLeft,
  ArrowUpRight,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  CalendarCheck,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Coins,
  Compass,
  DatabaseBackup,
  FileSpreadsheet,
  FolderOpen,
  GitCompare,
  HandCoins,
  Handshake,
  History,
  Home,
  Kanban,
  KeyRound,
  Landmark,
  LayoutDashboard,
  Map as MapIcon,
  Megaphone,
  MessageSquare,
  PhoneCall,
  PiggyBank,
  Receipt,
  Settings,
  Sparkles,
  Sun,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
  Workflow,
  X,
} from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { NavSectionId } from '../../types/crm';
import { BrandLogo } from '../brand/BrandLogo';
import { MOTION_EASE } from '../motion/MotionPrimitives';

interface NavGroup {
  label: string;
  items: { id: NavSectionId; title: string; icon: React.ComponentType<{ className?: string }>; badgeKey?: string }[];
}

const CRM_NAV_GROUPS: NavGroup[] = [
  {
    label: 'MAIN',
    items: [
      { id: 'dashboard', title: 'Executive Overview', icon: LayoutDashboard },
      { id: 'my-day', title: 'My Day', icon: Sun },
      { id: 'business-insights', title: 'Business Insights', icon: TrendingUp },
    ],
  },
  {
    label: 'SALES',
    items: [
      { id: 'leads', title: 'Leads', icon: Users },
      { id: 'pipeline', title: 'Sales Pipeline', icon: Kanban },
      { id: 'buyers', title: 'Buyers', icon: UserCheck },
      { id: 'sellers', title: 'Sellers', icon: KeyRound },
      { id: 'investors', title: 'Investors', icon: Briefcase },
      { id: 'follow-ups', title: 'Follow-ups', icon: CheckSquare },
      { id: 'calls', title: 'Call Management', icon: PhoneCall },
    ],
  },
  {
    label: 'PROPERTIES',
    items: [
      { id: 'inventory', title: 'Property Inventory', icon: Building2 },
      { id: 'divine-match', title: 'Divine Match', icon: Sparkles },
      { id: 'plot-explorer', title: 'Plot Explorer', icon: MapIcon },
      { id: 'comparisons', title: 'Property Comparisons', icon: GitCompare },
      { id: 'site-visits', title: 'Site Visits', icon: CalendarCheck },
    ],
  },
  {
    label: 'DEALS',
    items: [
      { id: 'negotiations', title: 'Negotiations', icon: Handshake },
      { id: 'deals', title: 'Active Deals', icon: Compass },
      { id: 'transfers', title: 'Property Transfers', icon: Home },
      { id: 'closed-deals', title: 'Closed Deals', icon: CheckCircle2 },
    ],
  },
  {
    label: 'MANAGEMENT',
    items: [
      { id: 'team', title: 'Team', icon: Users },
      { id: 'agent-performance', title: 'Agent Performance', icon: Award },
      { id: 'marketing', title: 'Marketing', icon: Megaphone },
      { id: 'communications', title: 'Communications', icon: MessageSquare },
      { id: 'automations', title: 'Automation', icon: Workflow },
      { id: 'documents', title: 'Documents', icon: FolderOpen },
      { id: 'reports', title: 'Reports', icon: BarChart3 },
      { id: 'activity-history', title: 'Activity History', icon: Activity },
      { id: 'notifications', title: 'Notifications', icon: Bell, badgeKey: 'unreadNotifications' },
      { id: 'settings', title: 'Settings', icon: Settings },
    ],
  },
];

const HISAAB_NAV_GROUPS: NavGroup[] = [
  {
    label: 'OVERVIEW',
    items: [
      { id: 'bahi-overview', title: 'Financial Dashboard', icon: BookOpen },
      { id: 'aaj-ka-hisaab', title: 'Aaj Ka Hisaab', icon: Sun },
      { id: 'roznamcha', title: 'Roznamcha', icon: FileSpreadsheet },
    ],
  },
  {
    label: 'ACCOUNTS',
    items: [
      { id: 'party-khata', title: 'Party Khata', icon: Users },
      { id: 'receivables', title: 'Receivables', icon: ArrowDownLeft },
      { id: 'payables', title: 'Payables', icon: ArrowUpRight },
      { id: 'cash-book', title: 'Cash Book', icon: Wallet },
      { id: 'bank-book', title: 'Bank Book', icon: Landmark },
    ],
  },
  {
    label: 'PROPERTY FINANCE',
    items: [
      { id: 'property-accounts', title: 'Property Accounts', icon: Building2 },
      { id: 'token-payments', title: 'Token Payments', icon: Coins },
      { id: 'installments', title: 'Installments', icon: CalendarCheck },
      { id: 'investor-accounts', title: 'Investor Accounts', icon: PiggyBank },
      { id: 'partner-accounts', title: 'Partner Accounts', icon: Handshake },
    ],
  },
  {
    label: 'BUSINESS FINANCE',
    items: [
      { id: 'office-expenses', title: 'Office Expenses', icon: Receipt },
      { id: 'commission-register', title: 'Agent Commissions', icon: HandCoins },
      { id: 'advance-payments', title: 'Salary & Advances', icon: Briefcase },
      { id: 'profit-distribution', title: 'Profit Distribution', icon: TrendingUp },
    ],
  },
  {
    label: 'REPORTING',
    items: [
      { id: 'financial-reports', title: 'Financial Statements', icon: BarChart3 },
      { id: 'daily-closing', title: 'Daily Closing', icon: CheckCircle2 },
      { id: 'transaction-history', title: 'Transaction History', icon: History },
      { id: 'backup-restore', title: 'Backup & Restore', icon: DatabaseBackup },
    ],
  },
];

interface SidebarProps {
  collapsed: boolean;
  setCollapsed: (v: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (v: boolean) => void;
}

export function Sidebar({ collapsed, setCollapsed, mobileOpen, setMobileOpen }: SidebarProps) {
  const {
    activeWorkspace,
    activeNav,
    setActiveNav,
    db,
    permissions,
    setNavFilterHint,
    accountingFullscreen,
    motionTier,
  } = useCRM();

  const unreadCount = db.notifications.filter((n) => !n.read).length;
  const groups = activeWorkspace === 'hisaab' ? HISAAB_NAV_GROUPS : CRM_NAV_GROUPS;
  const isReduced = motionTier === 'reduced';

  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  // Ensure the group containing the active navigation item stays expanded
  useEffect(() => {
    const activeGroup = groups.find((g) => g.items.some((i) => i.id === activeNav));
    if (activeGroup) {
      const key = `${activeWorkspace}:${activeGroup.label}`;
      setCollapsedGroups((prev) => (prev[key] ? { ...prev, [key]: false } : prev));
    }
  }, [activeNav, activeWorkspace, groups]);

  if (accountingFullscreen) return null;

  const handleSelect = (id: NavSectionId) => {
    setNavFilterHint(null);
    setActiveNav(id);
    setMobileOpen(false);
  };

  const toggleGroup = (label: string) => {
    const key = `${activeWorkspace}:${label}`;
    setCollapsedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const renderContent = (isMobile: boolean) => {
    const isCompact = !isMobile && collapsed;
    return (
      <div className="flex flex-col h-full bg-[#111111] text-[#E8E4DA] border-r border-white/10">
        {/* Original Brand Logo */}
        <div className="px-4 pt-4 pb-3 border-b border-white/10 flex items-center justify-between gap-2">
          <button
            onClick={() => handleSelect(activeWorkspace === 'hisaab' ? 'bahi-overview' : 'dashboard')}
            className="flex-1 flex items-center justify-center focus:outline-none cursor-pointer"
            title={activeWorkspace === 'hisaab' ? 'Hisaab Kitaab — Financial Dashboard' : 'Real Estate CRM — Executive Overview'}
          >
            <BrandLogo compact={isCompact} size={isCompact ? 'sm' : 'md'} className="w-full" />
          </button>
          {isMobile && (
            <button
              onClick={() => setMobileOpen(false)}
              className="p-2 rounded-xl text-[#787570] hover:text-white hover:bg-white/10 cursor-pointer"
              aria-label="Close navigation menu"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Workspace Subtitle */}
        {!isCompact && (
          <div className="px-4 py-2 border-b border-white/5 flex items-center justify-between text-[10px] font-semibold tracking-[0.16em] uppercase">
            <span className="text-[#CAA733]">
              {activeWorkspace === 'hisaab' ? 'Hisaab Kitaab' : 'Real Estate CRM'}
            </span>
            <span className="text-[#787570]">
              {activeWorkspace === 'hisaab' ? 'Accounts' : 'Sales & Plots'}
            </span>
          </div>
        )}

        {/* Separated Workspace Navigation Sections */}
        <nav className="flex-1 overflow-y-auto px-3 py-3.5">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeWorkspace}
              initial={isReduced ? false : { opacity: 0, x: activeWorkspace === 'hisaab' ? 8 : -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={isReduced ? undefined : { opacity: 0, x: activeWorkspace === 'hisaab' ? -8 : 8 }}
              transition={isReduced ? { duration: 0 } : { duration: 0.22, ease: MOTION_EASE }}
              className="space-y-4"
            >
              {groups.map((group) => {
                const groupKey = `${activeWorkspace}:${group.label}`;
                const isCollapsed = !isCompact && Boolean(collapsedGroups[groupKey]);

                return (
                  <div key={group.label}>
                    {!isCompact && (
                      <button
                        type="button"
                        onClick={() => toggleGroup(group.label)}
                        className="w-full px-3 mb-1.5 flex items-center justify-between text-[10px] font-semibold tracking-[0.14em] text-[#787570] hover:text-[#CAA733] transition-colors cursor-pointer"
                      >
                        <span>{group.label}</span>
                        <ChevronDown
                          className={`w-3 h-3 transition-transform duration-200 ${
                            isCollapsed ? '-rotate-90' : ''
                          }`}
                        />
                      </button>
                    )}

                    {!isCollapsed && (
                      <div className="space-y-0.5">
                        {group.items.map((item) => {
                          const Icon = item.icon;
                          const active = activeNav === item.id;
                          const isRestrictedFinancial =
                            !permissions.accessFinancialReports &&
                            (activeWorkspace === 'hisaab' ||
                              item.id === 'reports' ||
                              item.id === 'business-insights');

                          return (
                            <button
                              key={item.id}
                              onClick={() => handleSelect(item.id)}
                              title={isCompact ? item.title : undefined}
                              className={`relative w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] font-medium transition-colors cursor-pointer ${
                                active
                                  ? 'text-[#111111] font-semibold'
                                  : 'text-[#D6D2C9]/85 hover:text-white hover:bg-white/[0.05]'
                              } ${isCompact ? 'justify-center px-2' : ''}`}
                            >
                              {active && (
                                <motion.div
                                  layoutId={
                                    isMobile
                                      ? `sidebarActiveMobile-${activeWorkspace}`
                                      : `sidebarActiveDesktop-${activeWorkspace}`
                                  }
                                  transition={
                                    isReduced
                                      ? { duration: 0 }
                                      : { type: 'spring', stiffness: 420, damping: 34 }
                                  }
                                  className="absolute inset-0 bg-[#CAA733] rounded-xl"
                                />
                              )}
                              <Icon
                                className={`relative z-10 w-4 h-4 shrink-0 ${
                                  active ? 'text-[#111111]' : 'text-[#CAA733]/85'
                                }`}
                              />
                              {!isCompact && (
                                <span className="relative z-10 truncate flex-1 text-left">
                                  {item.title}
                                </span>
                              )}
                              {!isCompact && item.badgeKey === 'unreadNotifications' && unreadCount > 0 && (
                                <span
                                  className={`relative z-10 text-[11px] font-mono-num tabular-nums ${
                                    active ? 'text-[#111111]' : 'text-[#CAA733]'
                                  }`}
                                >
                                  {unreadCount}
                                </span>
                              )}
                              {!isCompact && isRestrictedFinancial && (
                                <span className="relative z-10 text-[10px] text-[#787570]">Locked</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </motion.div>
          </AnimatePresence>
        </nav>

        {/* Collapse Sidebar */}
        {!isMobile && (
          <div className="p-3 border-t border-white/10">
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-xs text-[#D6D2C9]/75 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer whitespace-nowrap"
            >
              {isCompact ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              {!isCompact && <span>Collapse Sidebar</span>}
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 ${
          collapsed ? 'w-[82px]' : 'w-[268px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderContent(false)}</div>
      </aside>

      {/* Mobile / Tablet Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-[290px] max-w-[85vw] h-full">{renderContent(true)}</div>
        </div>
      )}
    </>
  );
}
