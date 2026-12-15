import React, { useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  BarChart3,
  BookOpen,
  Building2,
  CalendarCheck,
  FileSpreadsheet,
  Kanban,
  LayoutDashboard,
  Minimize2,
  PlusCircle,
  Receipt,
  Users,
} from 'lucide-react';
import { CRMProvider, useCRM } from './context/CRMContext';
import { CinematicIntro } from './components/brand/CinematicIntro';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { ExecutiveDashboard } from './components/dashboard/ExecutiveDashboard';
import { BusinessInsightsView, MyDayView } from './components/dashboard/OverviewViews';
import { HisaabDashboardView } from './components/accounting/HisaabDashboardView';
import { BahiOverviewView } from './components/accounting/BahiOverviewView';
import { DailyClosingView, RoznamchaView } from './components/accounting/RoznamchaAndClosingView';
import { PartyKhataView } from './components/accounting/PartyKhataView';
import { PropertyAndInvestorAccountsView } from './components/accounting/PropertyAndInvestorAccountsView';
import { OfficeExpensesView } from './components/accounting/OfficeExpensesView';
import { FinancialReportsView } from './components/accounting/FinancialReportsView';
import { NayiEntryDrawer } from './components/accounting/NayiEntryDrawer';
import { LeadsModule } from './components/crm/LeadsModule';
import { SalesPipeline } from './components/crm/SalesPipeline';
import { BuyersView, InvestorsView, SellersView } from './components/crm/CustomerCategoryViews';
import { CallingWorkspace } from './components/crm/CallingAndFollowUps';
import { LeadProfileDrawer } from './components/crm/LeadProfileDrawer';
import { PropertyInventory } from './components/property/PropertyInventory';
import { PropertyDetailDrawer } from './components/property/PropertyDetailDrawer';
import { DivineMatchView } from './components/property/DivineMatchView';
import { InteractivePlotExplorer } from './components/property/InteractivePlotExplorer';
import { PropertyComparisonView } from './components/property/PropertyComparisonView';
import { SiteVisitsCalendar } from './components/property/SiteVisitsCalendar';
import { DealsAndNegotiations } from './components/transactions/DealsAndNegotiations';
import { PaymentsLedgerView, PropertyTransfersView } from './components/transactions/PaymentsAndTransfers';
import { CommissionsView } from './components/transactions/CommissionsView';
import { AgentPerformanceView, TeamManagementView } from './components/team/TeamAndPerformance';
import {
  AutomationCentreView,
  CommunicationCentreView,
  MarketingAnalyticsView,
} from './components/growth/MarketingAndComms';
import {
  ActivityHistoryView,
  BackupRestoreView,
  DocumentsView,
  NotificationsView,
  ReportsView,
  SettingsView,
} from './components/admin/AdminAndSettings';
import { DivineIntelligencePanel } from './components/intelligence/DivineIntelligencePanel';
import { ToastContainer } from './components/common/Feedback';
import { QuickAddModal } from './components/common/QuickAddModal';
import { PresentationOverlay } from './components/presentation/PresentationOverlay';
import { MOTION_EASE } from './components/motion/MotionPrimitives';

function AppShell() {
  const {
    activeWorkspace,
    activeNav,
    setActiveNav,
    loading,
    showIntro,
    setShowIntro,
    accountingFullscreen,
    toggleAccountingFullscreen,
    openNayiEntry,
    permissions,
    motionTier,
  } = useCRM();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const renderPage = () => {
    switch (activeNav) {
      // Workspace A: Real Estate CRM
      case 'dashboard':
        return <ExecutiveDashboard />;
      case 'my-day':
        return <MyDayView />;
      case 'business-insights':
        return <BusinessInsightsView />;
      case 'leads':
        return <LeadsModule />;
      case 'pipeline':
        return <SalesPipeline />;
      case 'buyers':
        return <BuyersView />;
      case 'sellers':
        return <SellersView />;
      case 'investors':
        return <InvestorsView />;
      case 'follow-ups':
        return <CallingWorkspace initialTab="follow-ups" />;
      case 'calls':
        return <CallingWorkspace initialTab="calls" />;
      case 'inventory':
        return <PropertyInventory />;
      case 'divine-match':
        return <DivineMatchView />;
      case 'plot-explorer':
        return <InteractivePlotExplorer />;
      case 'site-visits':
        return <SiteVisitsCalendar />;
      case 'comparisons':
        return <PropertyComparisonView />;
      case 'negotiations':
        return <DealsAndNegotiations initialFilter="Active" />;
      case 'deals':
        return <DealsAndNegotiations initialFilter="All" />;
      case 'closed-deals':
        return <DealsAndNegotiations initialFilter="Closed" />;
      case 'payments':
        return <PaymentsLedgerView initialFocus="all" />;
      case 'commissions':
        return <CommissionsView />;
      case 'transfers':
        return <PropertyTransfersView />;
      case 'team':
        return <TeamManagementView />;
      case 'agent-performance':
        return <AgentPerformanceView />;
      case 'marketing':
        return <MarketingAnalyticsView />;
      case 'communications':
        return <CommunicationCentreView />;
      case 'automations':
        return <AutomationCentreView />;
      case 'reports':
        return <ReportsView />;
      case 'documents':
        return <DocumentsView />;
      case 'activity-history':
        return <ActivityHistoryView />;
      case 'notifications':
        return <NotificationsView />;
      case 'settings':
        return <SettingsView />;

      // Workspace B: Hisaab Kitaab (Private Digital Bahi Khata)
      case 'bahi-overview':
        return <HisaabDashboardView />;
      case 'aaj-ka-hisaab':
        return <HisaabDashboardView focusToday />;
      case 'roznamcha':
        return <RoznamchaView />;
      case 'transaction-history':
        return <RoznamchaView initialTitle="Transaction History — Audit Register" />;
      case 'party-khata':
        return <PartyKhataView />;
      case 'receivables':
        return <BahiOverviewView mode="receivables" />;
      case 'payables':
        return <BahiOverviewView mode="payables" />;
      case 'cash-book':
        return <BahiOverviewView mode="cash-book" />;
      case 'bank-book':
        return <BahiOverviewView mode="bank-book" />;
      case 'property-accounts':
        return <PropertyAndInvestorAccountsView mode="property" />;
      case 'token-payments':
        return <PaymentsLedgerView initialFocus="tokens" />;
      case 'installments':
        return <PaymentsLedgerView initialFocus="installments" />;
      case 'investor-accounts':
        return <PropertyAndInvestorAccountsView mode="investor" />;
      case 'partner-accounts':
        return <PropertyAndInvestorAccountsView mode="partner" />;
      case 'profit-distribution':
        return <PropertyAndInvestorAccountsView mode="profit-distribution" />;
      case 'office-expenses':
        return <OfficeExpensesView />;
      case 'commission-register':
        return <BahiOverviewView mode="commission-register" />;
      case 'advance-payments':
        return <BahiOverviewView mode="advance-payments" />;
      case 'financial-reports':
        return <FinancialReportsView />;
      case 'daily-closing':
        return <DailyClosingView />;
      case 'backup-restore':
        return <BackupRestoreView />;
      default:
        return activeWorkspace === 'hisaab' ? <HisaabDashboardView /> : <ExecutiveDashboard />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#111111] flex items-center justify-center text-[#F2E7C2]">
        <div className="text-center space-y-2">
          <div className="font-display text-xl tracking-[0.16em] text-[#CAA733]">DIVINE PROPERTIES</div>
          <div className="text-xs text-[#787570]">Initializing enterprise workspace...</div>
        </div>
      </div>
    );
  }

  const pageTransitionDuration = motionTier === 'reduced' ? 0 : motionTier === 'minimal' ? 0.16 : 0.26;

  const mobileNavItems =
    activeWorkspace === 'hisaab'
      ? [
          { id: 'bahi-overview' as const, label: 'Hisaab', icon: BookOpen },
          { id: 'roznamcha' as const, label: 'Roznamcha', icon: FileSpreadsheet },
          { id: 'party-khata' as const, label: 'Khata', icon: Users },
          { id: 'office-expenses' as const, label: 'Expenses', icon: Receipt },
          { id: 'financial-reports' as const, label: 'Reports', icon: BarChart3 },
        ]
      : [
          { id: 'dashboard' as const, label: 'Home', icon: LayoutDashboard },
          { id: 'leads' as const, label: 'Leads', icon: Users },
          { id: 'pipeline' as const, label: 'Pipeline', icon: Kanban },
          { id: 'inventory' as const, label: 'Plots', icon: Building2 },
          { id: 'site-visits' as const, label: 'Visits', icon: CalendarCheck },
        ];

  return (
    <MotionConfig reducedMotion={motionTier === 'reduced' ? 'always' : 'user'}>
      <div className="min-h-screen flex bg-[#F8F7F4] dark:bg-[#0D0D0E] text-[#111111] dark:text-[#F4F2EC]">
        <CinematicIntro visible={showIntro} onComplete={() => setShowIntro(false)} />

        <Sidebar
          collapsed={sidebarCollapsed}
          setCollapsed={setSidebarCollapsed}
          mobileOpen={mobileMenuOpen}
          setMobileOpen={setMobileMenuOpen}
        />

        <div className="flex-1 min-w-0 flex flex-col">
          <TopBar onOpenMobileMenu={() => setMobileMenuOpen(true)} />

          <main className="flex-1 p-4 sm:p-6 lg:p-7 pb-24 lg:pb-14 max-w-[1600px] w-full mx-auto">
            {accountingFullscreen && (
              <div className="mb-4 px-4 py-2 rounded-xl bg-[#111111] text-white border border-[#CAA733]/40 flex items-center justify-between text-xs no-print">
                <span className="text-[#CAA733] font-semibold">
                  Distraction-Free Full-Screen Accounting Mode
                </span>
                <button
                  onClick={toggleAccountingFullscreen}
                  className="px-3 py-1 rounded-lg bg-[#CAA733] text-[#111111] font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Minimize2 className="w-3.5 h-3.5" /> Exit Full-Screen
                </button>
              </div>
            )}
            <AnimatePresence mode="wait">
              <motion.div
                key={`${activeWorkspace}-${activeNav}`}
                initial={motionTier === 'reduced' ? false : { opacity: 0, y: motionTier === 'minimal' ? 3 : 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={motionTier === 'reduced' ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: pageTransitionDuration, ease: MOTION_EASE }}
              >
                {renderPage()}
              </motion.div>
            </AnimatePresence>
          </main>

          {/* Discreet Business Footer */}
          {!accountingFullscreen && (
            <footer className="px-6 py-4 border-t border-[#E8E4DA] dark:border-white/10 text-[11px] text-[#787570] flex flex-wrap items-center justify-between gap-2 no-print">
              <span>DIVINE PROPERTIES · Plaza No. 10, Street No. 19, Sector J, DHA Phase 2, Islamabad · +92 339 9113500</span>
              <span>
                {activeWorkspace === 'hisaab'
                  ? 'Private Digital Bahi Khata · Local Browser Persistence'
                  : 'Sample Demonstration Data · Local Browser Persistence'}
              </span>
            </footer>
          )}
        </div>

        {/* Pinned Quick Financial Entry Floating Button (Strictly in Hisaab Kitaab Workspace) */}
        {activeWorkspace === 'hisaab' && permissions.accessFinancialReports && (
          <motion.button
            whileHover={motionTier === 'premium' ? { y: -2, scale: 1.02 } : undefined}
            whileTap={motionTier !== 'reduced' ? { scale: 0.96 } : undefined}
            transition={{ duration: 0.15, ease: MOTION_EASE }}
            onClick={() => openNayiEntry()}
            className="fixed bottom-16 lg:bottom-6 right-5 z-30 flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#CAA733] hover:bg-[#b8962a] text-[#111111] text-xs font-bold shadow-xl border border-[#111111]/15 cursor-pointer no-print whitespace-nowrap"
            title="Quick Accounting Entry (+ Nayi Entry)"
          >
            <PlusCircle className="w-4 h-4" />
            <span>+ Nayi Entry</span>
          </motion.button>
        )}

        {/* Mobile Bottom Quick Navigation (Workspace-Adaptive) */}
        {!accountingFullscreen && (
          <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-[#141416]/95 backdrop-blur-sm border-t border-[#E8E4DA] dark:border-white/10 flex items-center justify-around py-2 px-2 no-print">
            {mobileNavItems.map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveNav(item.id)}
                  className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-medium cursor-pointer ${
                    active ? 'text-[#A88624] dark:text-[#CAA733] font-bold' : 'text-[#787570]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        )}

        {/* Global Drawers & Overlays */}
        <NayiEntryDrawer />
        <LeadProfileDrawer />
        <PropertyDetailDrawer />
        <DivineIntelligencePanel />
        <QuickAddModal />
        <PresentationOverlay />
        <ToastContainer />
      </div>
    </MotionConfig>
  );
}

export default function App() {
  return (
    <CRMProvider>
      <AppShell />
    </CRMProvider>
  );
}
