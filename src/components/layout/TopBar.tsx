import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Bell,
  BookOpen,
  Building2,
  CalendarPlus,
  ChevronDown,
  Clock,
  Eye,
  EyeOff,
  Maximize2,
  Menu,
  Minimize2,
  Moon,
  PhoneCall,
  Play,
  Plus,
  PlusCircle,
  RotateCcw,
  Search,
  Settings,
  Shield,
  Sparkles,
  Sun,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { NavSectionId, UserRole } from '../../types/crm';
import { formatPKR } from '../../utils/currency';
import { MOTION_EASE, MotionDropdown } from '../motion/MotionPrimitives';

const NAV_LABELS: Record<NavSectionId, { group: string; label: string }> = {
  // Workspace A: Real Estate CRM
  dashboard: { group: 'Real Estate CRM', label: 'Executive Overview' },
  'my-day': { group: 'Real Estate CRM', label: 'My Day' },
  'business-insights': { group: 'Real Estate CRM', label: 'Business Insights' },
  leads: { group: 'Sales', label: 'Leads' },
  pipeline: { group: 'Sales', label: 'Sales Pipeline' },
  buyers: { group: 'Sales', label: 'Buyers' },
  sellers: { group: 'Sales', label: 'Sellers' },
  investors: { group: 'Sales', label: 'Investors' },
  'follow-ups': { group: 'Sales', label: 'Follow-ups' },
  calls: { group: 'Sales', label: 'Call Management' },
  inventory: { group: 'Properties', label: 'Property Inventory' },
  'divine-match': { group: 'Properties', label: 'Divine Match' },
  'plot-explorer': { group: 'Properties', label: 'Plot Explorer' },
  comparisons: { group: 'Properties', label: 'Property Comparisons' },
  'site-visits': { group: 'Properties', label: 'Site Visits' },
  negotiations: { group: 'Deals', label: 'Negotiations' },
  deals: { group: 'Deals', label: 'Active Deals' },
  transfers: { group: 'Deals', label: 'Property Transfers' },
  'closed-deals': { group: 'Deals', label: 'Closed Deals' },
  payments: { group: 'Deals', label: 'Deal Payments' },
  commissions: { group: 'Deals', label: 'Deal Commissions' },
  team: { group: 'Management', label: 'Team' },
  'agent-performance': { group: 'Management', label: 'Agent Performance' },
  marketing: { group: 'Management', label: 'Marketing' },
  communications: { group: 'Management', label: 'Communications' },
  automations: { group: 'Management', label: 'Automation' },
  documents: { group: 'Management', label: 'Documents' },
  reports: { group: 'Management', label: 'Reports' },
  'activity-history': { group: 'Management', label: 'Activity History' },
  notifications: { group: 'Management', label: 'Notifications' },
  settings: { group: 'Management', label: 'Settings' },

  // Workspace B: Hisaab Kitaab
  'bahi-overview': { group: 'Hisaab Kitaab', label: 'Financial Dashboard' },
  'aaj-ka-hisaab': { group: 'Hisaab Kitaab', label: 'Aaj Ka Hisaab' },
  roznamcha: { group: 'Hisaab Kitaab', label: 'Roznamcha' },
  'party-khata': { group: 'Accounts', label: 'Party Khata' },
  receivables: { group: 'Accounts', label: 'Receivables (Lena Hai)' },
  payables: { group: 'Accounts', label: 'Payables (Dena Hai)' },
  'cash-book': { group: 'Accounts', label: 'Cash Book' },
  'bank-book': { group: 'Accounts', label: 'Bank Book' },
  'property-accounts': { group: 'Property Finance', label: 'Property Accounts' },
  'token-payments': { group: 'Property Finance', label: 'Token Payments' },
  installments: { group: 'Property Finance', label: 'Installments' },
  'investor-accounts': { group: 'Property Finance', label: 'Investor Accounts' },
  'partner-accounts': { group: 'Property Finance', label: 'Partner Accounts' },
  'office-expenses': { group: 'Business Finance', label: 'Office Expenses' },
  'commission-register': { group: 'Business Finance', label: 'Agent Commissions' },
  'advance-payments': { group: 'Business Finance', label: 'Salary & Advances' },
  'profit-distribution': { group: 'Business Finance', label: 'Profit Distribution' },
  'financial-reports': { group: 'Reporting', label: 'Financial Statements' },
  'daily-closing': { group: 'Reporting', label: 'Daily Closing' },
  'transaction-history': { group: 'Reporting', label: 'Transaction History' },
  'backup-restore': { group: 'Reporting', label: 'Backup & Restore' },
};

export function TopBar({ onOpenMobileMenu }: { onOpenMobileMenu: () => void }) {
  const {
    db,
    activeWorkspace,
    switchWorkspace,
    activeNav,
    setActiveNav,
    currentRole,
    setCurrentRole,
    currentUser,
    toggleTheme,
    togglePrivacyMode,
    toggleNumberDisplayMode,
    accountingFullscreen,
    toggleAccountingFullscreen,
    openNayiEntry,
    setIntelligenceOpen,
    setQuickAddType,
    setSelectedLeadId,
    setSelectedPropertyId,
    setSelectedDealId,
    setSelectedPartyId,
    markNotificationRead,
    markAllNotificationsRead,
    startPresentation,
    replayIntro,
    motionTier,
  } = useCRM();

  const [karachiClock, setKarachiClock] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const str = now.toLocaleString('en-PK', {
        timeZone: 'Asia/Karachi',
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
      setKarachiClock(str);
    };
    updateClock();
    const timer = window.setInterval(updateClock, 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
      if (actionsRef.current && !actionsRef.current.contains(e.target as Node)) {
        setQuickOpen(false);
        setNotifOpen(false);
        setRoleOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { parties: [], vouchers: [], leads: [], properties: [], deals: [] };
    const matchedParties = (db.parties || [])
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.partyType.toLowerCase().includes(q) ||
          p.phone.includes(q)
      )
      .slice(0, 4);
    const matchedVouchers = (db.vouchers || [])
      .filter(
        (v) =>
          v.voucherNo.toLowerCase().includes(q) ||
          v.description.toLowerCase().includes(q) ||
          (v.notebookPageRef && v.notebookPageRef.toLowerCase().includes(q))
      )
      .slice(0, 4);
    const matchedLeads = db.leads
      .filter(
        (l) =>
          !l.archived &&
          (l.fullName.toLowerCase().includes(q) ||
            l.id.toLowerCase().includes(q) ||
            l.preferredPhase.toLowerCase().includes(q) ||
            l.phone.includes(q))
      )
      .slice(0, 4);
    const matchedProps = db.properties
      .filter(
        (p) =>
          !p.archived &&
          (p.title.toLowerCase().includes(q) ||
            p.id.toLowerCase().includes(q) ||
            p.phase.toLowerCase().includes(q) ||
            p.sector.toLowerCase().includes(q) ||
            p.plotNumber.toLowerCase().includes(q))
      )
      .slice(0, 4);
    const matchedDeals = db.deals.filter((d) => d.id.toLowerCase().includes(q)).slice(0, 3);
    return {
      parties: matchedParties,
      vouchers: matchedVouchers,
      leads: matchedLeads,
      properties: matchedProps,
      deals: matchedDeals,
    };
  }, [searchQuery, db.parties, db.vouchers, db.leads, db.properties, db.deals]);

  const unreadNotifs = db.notifications.filter((n) => !n.read);
  const crumb = NAV_LABELS[activeNav] || { group: 'Workspace', label: 'Overview' };
  const roles: UserRole[] = ['Managing Director', 'Sales Manager', 'Sales Agent'];
  const isPrivacy = db.settings.privacyMode;
  const isReduced = motionTier === 'reduced';
  const shortRole =
    currentRole === 'Managing Director'
      ? 'MD'
      : currentRole === 'Sales Manager'
      ? 'Manager'
      : 'Agent';

  const renderSearchResultsBody = () => {
    if (
      searchResults.parties.length === 0 &&
      searchResults.vouchers.length === 0 &&
      searchResults.leads.length === 0 &&
      searchResults.properties.length === 0 &&
      searchResults.deals.length === 0
    ) {
      return <div className="p-4 text-xs text-[#787570] text-center">No matching records found.</div>;
    }
    return (
      <div className="p-2 space-y-2">
        {searchResults.parties.length > 0 && (
          <div>
            <div className="px-2 py-1 text-[10px] font-semibold tracking-wider text-[#787570]">
              PARTY KHATA
            </div>
            {searchResults.parties.map((party) => (
              <button
                key={party.id}
                onClick={() => {
                  setSelectedPartyId(party.id);
                  setActiveNav('party-khata');
                  setSearchOpen(false);
                  setSearchQuery('');
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[#F8F7F4] dark:hover:bg-white/5 text-left cursor-pointer"
              >
                <div>
                  <div className="text-xs font-semibold text-[#111111] dark:text-[#F4F2EC]">
                    {party.name}
                  </div>
                  <div className="text-[11px] text-[#787570]">
                    {party.partyType} · {party.phone}
                  </div>
                </div>
                <span className="text-[11px] text-[#A88624] dark:text-[#CAA733] font-medium">
                  Open Khata
                </span>
              </button>
            ))}
          </div>
        )}

        {searchResults.vouchers.length > 0 && (
          <div>
            <div className="px-2 py-1 text-[10px] font-semibold tracking-wider text-[#787570]">
              ROZNAMCHA VOUCHERS
            </div>
            {searchResults.vouchers.map((v) => (
              <button
                key={v.id}
                onClick={() => {
                  setActiveNav('roznamcha');
                  setSearchOpen(false);
                  setSearchQuery('');
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[#F8F7F4] dark:hover:bg-white/5 text-left cursor-pointer"
              >
                <div className="min-w-0 pr-2">
                  <div className="text-xs font-semibold truncate">
                    {v.voucherNo} · {v.type}
                  </div>
                  <div className="text-[11px] text-[#787570] truncate">{v.description}</div>
                </div>
                <span className="text-[11px] font-mono-num shrink-0">
                  {isPrivacy ? 'PKR •••' : formatPKR(v.amount)}
                </span>
              </button>
            ))}
          </div>
        )}

        {searchResults.leads.length > 0 && (
          <div>
            <div className="px-2 py-1 text-[10px] font-semibold tracking-wider text-[#787570]">
              CUSTOMERS &amp; LEADS
            </div>
            {searchResults.leads.map((lead) => (
              <button
                key={lead.id}
                onClick={() => {
                  setSelectedLeadId(lead.id);
                  setSearchOpen(false);
                  setSearchQuery('');
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[#F8F7F4] dark:hover:bg-white/5 text-left cursor-pointer"
              >
                <div>
                  <div className="text-xs font-semibold text-[#111111] dark:text-[#F4F2EC]">
                    {lead.fullName}
                  </div>
                  <div className="text-[11px] text-[#787570]">
                    {lead.category} · {lead.preferredPhase} · {lead.requiredPlotSize}
                  </div>
                </div>
                <span className="text-[11px] font-mono-num text-[#A88624] dark:text-[#CAA733]">
                  {isPrivacy ? 'PKR •••' : formatPKR(lead.maxBudget)}
                </span>
              </button>
            ))}
          </div>
        )}

        {searchResults.properties.length > 0 && (
          <div>
            <div className="px-2 py-1 text-[10px] font-semibold tracking-wider text-[#787570]">
              PROPERTY INVENTORY
            </div>
            {searchResults.properties.map((prop) => (
              <button
                key={prop.id}
                onClick={() => {
                  setSelectedPropertyId(prop.id);
                  setSearchOpen(false);
                  setSearchQuery('');
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[#F8F7F4] dark:hover:bg-white/5 text-left cursor-pointer"
              >
                <div>
                  <div className="text-xs font-semibold text-[#111111] dark:text-[#F4F2EC]">
                    {prop.title}
                  </div>
                  <div className="text-[11px] text-[#787570]">
                    {prop.id} · Plot #{prop.plotNumber} · {prop.status}
                  </div>
                </div>
                <span className="text-[11px] font-mono-num text-[#A88624] dark:text-[#CAA733]">
                  {isPrivacy ? 'PKR •••' : formatPKR(prop.askingPrice)}
                </span>
              </button>
            ))}
          </div>
        )}

        {searchResults.deals.length > 0 && (
          <div>
            <div className="px-2 py-1 text-[10px] font-semibold tracking-wider text-[#787570]">
              DEALS
            </div>
            {searchResults.deals.map((deal) => (
              <button
                key={deal.id}
                onClick={() => {
                  setSelectedDealId(deal.id);
                  setActiveNav('deals');
                  setSearchOpen(false);
                  setSearchQuery('');
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[#F8F7F4] dark:hover:bg-white/5 text-left cursor-pointer"
              >
                <span className="text-xs font-semibold">{deal.id}</span>
                <span className="text-[11px] font-mono-num">
                  {isPrivacy ? 'PKR •••' : formatPKR(deal.finalAgreedPrice)}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#141416]/95 backdrop-blur-sm border-b border-[#E8E4DA] dark:border-white/10 px-3 sm:px-4 lg:px-6 py-2.5 no-print">
      <div className="flex items-center justify-between gap-2.5 lg:gap-3">
        {/* Left: Mobile Menu + Segmented Workspace Switcher (Never shrinks or overlaps) */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {!accountingFullscreen && (
            <button
              onClick={onOpenMobileMenu}
              className="lg:hidden p-2 rounded-xl border border-[#E8E4DA] dark:border-white/10 text-[#111111] dark:text-[#F4F2EC] hover:bg-[#F8F7F4] dark:hover:bg-white/5 cursor-pointer shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}

          {/* Segmented Workspace Switcher */}
          <div
            role="tablist"
            aria-label="Workspace Switcher"
            className="inline-flex items-center p-1 rounded-xl bg-[#F2EFE7] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeWorkspace === 'crm'}
              onClick={() => switchWorkspace('crm')}
              className={`relative flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeWorkspace === 'crm'
                  ? 'text-[#111111]'
                  : 'text-[#787570] hover:text-[#111111] dark:hover:text-white'
              }`}
            >
              {activeWorkspace === 'crm' && (
                <motion.div
                  layoutId="workspaceSwitchPill"
                  transition={isReduced ? { duration: 0 } : { duration: 0.28, ease: MOTION_EASE }}
                  className="absolute inset-0 bg-[#CAA733] rounded-lg shadow-sm"
                />
              )}
              <Building2 className="relative z-10 w-3.5 h-3.5 shrink-0" />
              <span className="relative z-10">CRM</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeWorkspace === 'hisaab'}
              onClick={() => switchWorkspace('hisaab')}
              className={`relative flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeWorkspace === 'hisaab'
                  ? 'text-[#111111]'
                  : 'text-[#787570] hover:text-[#111111] dark:hover:text-white'
              }`}
            >
              {activeWorkspace === 'hisaab' && (
                <motion.div
                  layoutId="workspaceSwitchPill"
                  transition={isReduced ? { duration: 0 } : { duration: 0.28, ease: MOTION_EASE }}
                  className="absolute inset-0 bg-[#CAA733] rounded-lg shadow-sm"
                />
              )}
              <Wallet className="relative z-10 w-3.5 h-3.5 shrink-0" />
              <span className="relative z-10">
                Hisaab<span className="hidden sm:inline"> Kitaab</span>
              </span>
            </button>
          </div>
        </div>

        {/* Center: Global Search (Inline >= 1280px with guaranteed min-width, popover trigger < 1280px) */}
        <div
          ref={searchRef}
          className="relative shrink-0 xl:shrink xl:flex-1 xl:min-w-[175px] xl:max-w-xs"
        >
          {/* Compact Search Trigger below xl */}
          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            className="xl:hidden p-2 rounded-xl border border-[#E8E4DA] dark:border-white/10 text-[#111111] dark:text-[#F4F2EC] hover:bg-[#F8F7F4] dark:hover:bg-white/5 cursor-pointer"
            title={`Search ${crumb.label}`}
            aria-label="Search records"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Popover Search on < xl */}
          <MotionDropdown
            open={searchOpen}
            tier={motionTier}
            className="xl:hidden fixed left-3 right-3 sm:absolute sm:left-0 sm:right-auto sm:w-96 mt-2 bg-white dark:bg-[#1A1A1D] border border-[#E8E4DA] dark:border-white/10 rounded-2xl shadow-xl overflow-hidden z-50"
          >
            <div className="p-2.5 border-b border-[#E8E4DA] dark:border-white/10">
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-[#787570] absolute left-3 pointer-events-none" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    activeWorkspace === 'hisaab'
                      ? 'Search parties, vouchers, Khata...'
                      : 'Search leads, plots, deals...'
                  }
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 text-[#111111] dark:text-[#F4F2EC] placeholder:text-[#787570] focus:outline-none focus:border-[#CAA733]"
                />
              </div>
            </div>
            {searchQuery.trim() && (
              <div className="max-h-80 overflow-y-auto">{renderSearchResultsBody()}</div>
            )}
          </MotionDropdown>

          {/* Inline Search Input on xl+ */}
          <div className="hidden xl:block relative">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-[#787570] absolute left-3 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder={
                  activeWorkspace === 'hisaab'
                    ? 'Search parties, vouchers, Khata...'
                    : 'Search leads, plots, deals...'
                }
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 text-[#111111] dark:text-[#F4F2EC] placeholder:text-[#787570] focus:outline-none focus:border-[#CAA733]"
              />
            </div>

            <MotionDropdown
              open={Boolean(searchOpen && searchQuery.trim())}
              tier={motionTier}
              className="absolute left-0 right-0 min-w-[300px] mt-2 bg-white dark:bg-[#1A1A1D] border border-[#E8E4DA] dark:border-white/10 rounded-2xl shadow-xl overflow-hidden z-50 max-h-[420px] overflow-y-auto"
            >
              {renderSearchResultsBody()}
            </MotionDropdown>
          </div>
        </div>

        {/* Right: Actions & Controls */}
        <div ref={actionsRef} className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Karachi Clock (shown on spacious ultrawide viewports to avoid header crowding) */}
          <div
            className="hidden min-[1680px]:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 text-[11px] text-[#787570] dark:text-[#D6D2C9] whitespace-nowrap shrink-0"
            title={karachiClock}
          >
            <Clock className="w-3.5 h-3.5 text-[#CAA733]" />
            <span className="tabular-nums">{karachiClock} PKT</span>
          </div>

          {/* Primary Workspace Action */}
          {activeWorkspace === 'hisaab' ? (
            <button
              onClick={() => openNayiEntry()}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#CAA733] hover:bg-[#b8962a] text-[#111111] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
              title="New Financial Entry (+ Nayi Entry)"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>+ Nayi Entry</span>
            </button>
          ) : (
            <div className="relative">
              <button
                onClick={() => {
                  setQuickOpen(!quickOpen);
                  setNotifOpen(false);
                  setRoleOpen(false);
                  setProfileOpen(false);
                }}
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#CAA733] hover:bg-[#b8962a] text-[#111111] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
                title="CRM Quick Actions"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Quick Add</span>
              </button>
              <MotionDropdown
                open={quickOpen}
                tier={motionTier}
                className="absolute right-0 mt-2 w-52 bg-white dark:bg-[#1A1A1D] border border-[#E8E4DA] dark:border-white/10 rounded-2xl shadow-xl p-1.5 z-50"
              >
                <button
                  onClick={() => {
                    setQuickAddType('lead');
                    setQuickOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs rounded-xl hover:bg-[#F8F7F4] dark:hover:bg-white/5 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5 text-[#CAA733]" /> New Lead / Client
                </button>
                <button
                  onClick={() => {
                    setQuickAddType('property');
                    setQuickOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs rounded-xl hover:bg-[#F8F7F4] dark:hover:bg-white/5 cursor-pointer"
                >
                  <Building2 className="w-3.5 h-3.5 text-[#CAA733]" /> Add Property Listing
                </button>
                <button
                  onClick={() => {
                    setQuickAddType('appointment');
                    setQuickOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs rounded-xl hover:bg-[#F8F7F4] dark:hover:bg-white/5 cursor-pointer"
                >
                  <CalendarPlus className="w-3.5 h-3.5 text-[#CAA733]" /> Book Site Visit
                </button>
                <button
                  onClick={() => {
                    setQuickAddType('call');
                    setQuickOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs rounded-xl hover:bg-[#F8F7F4] dark:hover:bg-white/5 cursor-pointer"
                >
                  <PhoneCall className="w-3.5 h-3.5 text-[#CAA733]" /> Log Sales Call
                </button>
              </MotionDropdown>
            </div>
          )}

          {/* Privacy Toggle & Display Controls inside Hisaab Kitaab */}
          {activeWorkspace === 'hisaab' && (
            <div className="hidden sm:flex items-center p-0.5 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 shrink-0">
              <button
                onClick={togglePrivacyMode}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
                  isPrivacy
                    ? 'bg-[#111111] text-[#CAA733]'
                    : 'text-[#111111] dark:text-[#F4F2EC] hover:bg-white dark:hover:bg-white/10'
                }`}
                title={isPrivacy ? 'Show Monetary Values (Privacy Off)' : 'Hide Monetary Values (Privacy On)'}
                aria-label="Toggle privacy eye mode"
              >
                {isPrivacy ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>

              <button
                onClick={toggleNumberDisplayMode}
                className="hidden lg:flex items-center px-2 py-1 rounded-lg hover:bg-white dark:hover:bg-white/10 text-[11px] font-mono-num font-semibold cursor-pointer whitespace-nowrap shrink-0"
                title="Toggle Compact (Lakh/Crore) vs Exact PKR Figures"
              >
                <span className="hidden 2xl:inline">
                  {db.settings.numberDisplayMode === 'exact' ? 'Exact PKR' : 'Lakh / Cr'}
                </span>
                <span className="2xl:hidden">
                  {db.settings.numberDisplayMode === 'exact' ? 'PKR' : 'L/Cr'}
                </span>
              </button>

              <button
                onClick={toggleAccountingFullscreen}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
                  accountingFullscreen
                    ? 'bg-[#CAA733] text-[#111111]'
                    : 'text-[#111111] dark:text-[#F4F2EC] hover:bg-white dark:hover:bg-white/10'
                }`}
                title={accountingFullscreen ? 'Exit Full-Screen Accounting Mode' : 'Distraction-Free Full-Screen Mode'}
                aria-label="Toggle fullscreen accounting mode"
              >
                {accountingFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
            </div>
          )}

          {/* Divine Intelligence */}
          <button
            onClick={() => setIntelligenceOpen(true)}
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#111111] dark:bg-[#242428] text-[#F2E7C2] border border-[#CAA733]/40 hover:border-[#CAA733] text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Open Divine Intelligence Assistant"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#CAA733]" />
            <span className="hidden 2xl:inline">Intelligence</span>
          </button>

          {/* Theme Switcher */}
          <button
            onClick={toggleTheme}
            className="p-2 rounded-xl border border-[#E8E4DA] dark:border-white/10 text-[#111111] dark:text-[#F4F2EC] hover:bg-[#F8F7F4] dark:hover:bg-white/5 cursor-pointer shrink-0"
            title="Switch Light / Dark Mode"
            aria-label="Toggle theme"
          >
            {db.settings.theme === 'dark' ? <Sun className="w-4 h-4 text-[#CAA733]" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => {
                setNotifOpen(!notifOpen);
                setQuickOpen(false);
                setRoleOpen(false);
                setProfileOpen(false);
              }}
              className="relative p-2 rounded-xl border border-[#E8E4DA] dark:border-white/10 text-[#111111] dark:text-[#F4F2EC] hover:bg-[#F8F7F4] dark:hover:bg-white/5 cursor-pointer shrink-0"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifs.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#CAA733] text-[#111111] text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadNotifs.length}
                </span>
              )}
            </button>

            <MotionDropdown
              open={notifOpen}
              tier={motionTier}
              className="absolute right-0 mt-2 w-80 bg-white dark:bg-[#1A1A1D] border border-[#E8E4DA] dark:border-white/10 rounded-2xl shadow-xl z-50 overflow-hidden"
            >
              <div className="px-4 py-3 border-b border-[#E8E4DA] dark:border-white/10 flex items-center justify-between">
                <span className="text-xs font-semibold">Notifications</span>
                <button
                  onClick={markAllNotificationsRead}
                  className="text-[11px] text-[#A88624] dark:text-[#CAA733] hover:underline cursor-pointer"
                >
                  Mark all read
                </button>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-[#E8E4DA] dark:divide-white/5">
                {db.notifications.slice(0, 6).map((n) => (
                  <button
                    key={n.id}
                    onClick={() => {
                      markNotificationRead(n.id);
                      if (n.targetNav) setActiveNav(n.targetNav);
                      if (n.targetEntityId?.startsWith('LEAD-')) setSelectedLeadId(n.targetEntityId);
                      setNotifOpen(false);
                    }}
                    className={`w-full text-left px-4 py-3 hover:bg-[#F8F7F4] dark:hover:bg-white/5 cursor-pointer ${
                      !n.read ? 'bg-[#F2E7C2]/20 dark:bg-[#CAA733]/5' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] text-[#787570]">
                      <span>{n.category}</span>
                      {!n.read && <span className="font-semibold text-[#A88624] dark:text-[#CAA733]">Unread</span>}
                    </div>
                    <div className="text-xs font-semibold mt-0.5">{n.title}</div>
                    <div className="text-[11px] text-[#787570] mt-0.5 line-clamp-2">{n.message}</div>
                  </button>
                ))}
              </div>
              <button
                onClick={() => {
                  setActiveNav('notifications');
                  setNotifOpen(false);
                }}
                className="w-full py-2.5 text-xs font-medium text-center border-t border-[#E8E4DA] dark:border-white/10 hover:bg-[#F8F7F4] dark:hover:bg-white/5 cursor-pointer"
              >
                View all notifications
              </button>
            </MotionDropdown>
          </div>

          {/* Role Switcher */}
          <div className="relative hidden md:block">
            <button
              onClick={() => {
                setRoleOpen(!roleOpen);
                setQuickOpen(false);
                setNotifOpen(false);
                setProfileOpen(false);
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#E8E4DA] dark:border-white/10 text-xs font-medium hover:bg-[#F8F7F4] dark:hover:bg-white/5 whitespace-nowrap shrink-0 cursor-pointer"
              title={`Simulated Access Role: ${currentRole}`}
            >
              <Shield className="w-3.5 h-3.5 text-[#CAA733]" />
              <span className="hidden 2xl:inline">{currentRole}</span>
              <span className="2xl:hidden">{shortRole}</span>
              <ChevronDown className="w-3 h-3 text-[#787570]" />
            </button>
            <MotionDropdown
              open={roleOpen}
              tier={motionTier}
              className="absolute right-0 mt-2 w-56 bg-white dark:bg-[#1A1A1D] border border-[#E8E4DA] dark:border-white/10 rounded-2xl shadow-xl p-1.5 z-50"
            >
              <div className="px-3 py-1.5 text-[10px] font-semibold tracking-wider text-[#787570]">
                SIMULATED ACCESS ROLE
              </div>
              {roles.map((r) => (
                <button
                  key={r}
                  onClick={() => {
                    setCurrentRole(r);
                    setRoleOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs cursor-pointer ${
                    currentRole === r
                      ? 'bg-[#CAA733]/15 text-[#A88624] dark:text-[#CAA733] font-semibold'
                      : 'hover:bg-[#F8F7F4] dark:hover:bg-white/5'
                  }`}
                >
                  <div>{r}</div>
                  <div className="text-[10px] text-[#787570]">
                    {r === 'Managing Director'
                      ? 'Full executive & financial authority'
                      : r === 'Sales Manager'
                      ? 'Team, inventory & deal supervision'
                      : 'Assigned leads & restricted financials'}
                  </div>
                </button>
              ))}
            </MotionDropdown>
          </div>

          {/* User Profile & Presentation Mode Menu */}
          <div className="relative">
            <button
              onClick={() => {
                setProfileOpen(!profileOpen);
                setQuickOpen(false);
                setNotifOpen(false);
                setRoleOpen(false);
              }}
              className="flex items-center gap-2 pl-1.5 pr-2 py-1 rounded-xl border border-[#E8E4DA] dark:border-white/10 hover:bg-[#F8F7F4] dark:hover:bg-white/5 cursor-pointer shrink-0"
            >
              <div className="w-7 h-7 rounded-lg bg-[#111111] text-[#CAA733] text-xs font-bold flex items-center justify-center shrink-0">
                {currentUser.name
                  .split(' ')
                  .map((w) => w[0])
                  .join('')
                  .slice(0, 2)}
              </div>
              <div className="hidden lg:block text-left">
                <div className="text-xs font-semibold leading-tight whitespace-nowrap">
                  {currentUser.name.split(' ')[0]}
                  <span className="hidden 2xl:inline"> {currentUser.name.split(' ').slice(1).join(' ')}</span>
                </div>
              </div>
              <ChevronDown className="w-3 h-3 text-[#787570]" />
            </button>

            <MotionDropdown
              open={profileOpen}
              tier={motionTier}
              className="absolute right-0 mt-2 w-64 bg-white dark:bg-[#1A1A1D] border border-[#E8E4DA] dark:border-white/10 rounded-2xl shadow-xl p-2 z-50 space-y-1"
            >
              <div className="px-3 py-2 border-b border-[#E8E4DA] dark:border-white/10">
                <div className="text-xs font-semibold">{currentUser.name}</div>
                <div className="text-[11px] text-[#787570]">{currentUser.designation}</div>
              </div>

              {/* Role switcher on mobile */}
              <div className="md:hidden px-2 py-1">
                <div className="text-[10px] font-semibold text-[#787570] mb-1">Switch Role</div>
                <div className="flex flex-wrap gap-1">
                  {roles.map((r) => (
                    <button
                      key={r}
                      onClick={() => {
                        setCurrentRole(r);
                        setProfileOpen(false);
                      }}
                      className={`px-2 py-1 text-[10px] rounded-lg border cursor-pointer ${
                        currentRole === r
                          ? 'bg-[#CAA733] text-[#111111] border-[#CAA733] font-semibold'
                          : 'border-[#E8E4DA] dark:border-white/10'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={() => {
                  setProfileOpen(false);
                  startPresentation();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-[#CAA733]/15 hover:bg-[#CAA733]/25 text-xs font-semibold text-[#111111] dark:text-[#F2E7C2] cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 text-[#A88624] dark:text-[#CAA733]" />
                <div className="text-left">
                  <div>Presentation Mode</div>
                  <div className="text-[10px] font-normal text-[#787570]">
                    Guided Demo: From Enquiry to Closed Deal
                  </div>
                </div>
              </button>

              <button
                onClick={() => {
                  setProfileOpen(false);
                  replayIntro();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#F8F7F4] dark:hover:bg-white/5 text-xs cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#787570]" /> Replay Opening Animation
              </button>

              <button
                onClick={() => {
                  switchWorkspace(activeWorkspace === 'crm' ? 'hisaab' : 'crm');
                  setProfileOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#F8F7F4] dark:hover:bg-white/5 text-xs cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#787570]" />
                {activeWorkspace === 'crm' ? 'Open Hisaab Kitaab' : 'Switch to Real Estate CRM'}
              </button>

              <button
                onClick={() => {
                  setActiveNav('team');
                  setProfileOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#F8F7F4] dark:hover:bg-white/5 text-xs cursor-pointer"
              >
                <Users className="w-3.5 h-3.5 text-[#787570]" /> Team &amp; Access Control
              </button>

              <button
                onClick={() => {
                  setActiveNav('settings');
                  setProfileOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#F8F7F4] dark:hover:bg-white/5 text-xs cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5 text-[#787570]" /> Business Settings
              </button>
            </MotionDropdown>
          </div>
        </div>
      </div>
    </header>
  );
}
