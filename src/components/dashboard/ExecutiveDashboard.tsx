import React, { useMemo } from 'react';
import {
  Award,
  Building2,
  CalendarCheck,
  CheckCircle2,
  CheckSquare,
  Flame,
  Handshake,
  Plus,
  Sparkles,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useCRM } from '../../context/CRMContext';
import { NavSectionId, PipelineStage } from '../../types/crm';
import { formatPKR, getISODateOffset, getKarachiGreeting } from '../../utils/currency';
import { AnimatedNumber } from '../common/Feedback';
import { MotionCard } from '../motion/MotionPrimitives';

const FUNNEL_STAGES: PipelineStage[] = [
  'New Enquiry',
  'Contacted',
  'Qualified',
  'Property Shared',
  'Visit Scheduled',
  'Visit Completed',
  'Negotiation',
  'Deal Closed',
];

export function ExecutiveDashboard() {
  const {
    db,
    currentRole,
    currentUser,
    permissions,
    setActiveNav,
    setNavFilterHint,
    setSelectedLeadId,
    setSelectedPropertyId,
    setQuickAddType,
    switchWorkspace,
    motionTier,
  } = useCRM();

  const greeting = getKarachiGreeting();
  const firstName = currentUser.name.split(' ')[0];
  const todayStr = getISODateOffset(0);

  const visibleLeads = useMemo(() => {
    const base = db.leads.filter((l) => !l.archived);
    return currentRole === 'Sales Agent'
      ? base.filter((l) => l.assignedAgentId === currentUser.id)
      : base;
  }, [db.leads, currentRole, currentUser.id]);

  const visibleDeals = useMemo(() => {
    return currentRole === 'Sales Agent'
      ? db.deals.filter((d) => d.agentId === currentUser.id)
      : db.deals;
  }, [db.deals, currentRole, currentUser.id]);

  const crmMetrics = useMemo(() => {
    const totalLeads = visibleLeads.length;
    const hotLeads = visibleLeads.filter((l) => l.priority === 'Hot' && l.status === 'Active').length;
    const activeBuyers = visibleLeads.filter(
      (l) => l.status === 'Active' && (l.category === 'Buyer' || l.category === 'Investor')
    ).length;
    const availableProperties = db.properties.filter(
      (p) => !p.archived && p.status === 'Available'
    ).length;
    const totalProperties = db.properties.filter((p) => !p.archived).length;
    const upcomingVisits = db.appointments.filter(
      (a) => (a.status === 'Scheduled' || a.status === 'Confirmed') && a.date >= todayStr
    ).length;
    const pendingFollowUps = db.tasks.filter(
      (t) =>
        t.status !== 'Completed' &&
        (currentRole !== 'Sales Agent' || t.agentId === currentUser.id)
    ).length;
    const overdueFollowUps = db.tasks.filter(
      (t) =>
        t.status === 'Overdue' &&
        (currentRole !== 'Sales Agent' || t.agentId === currentUser.id)
    ).length;
    const activeNegotiations = visibleDeals.filter(
      (d) => d.stage !== 'Closed' && d.stage !== 'Cancelled'
    ).length;
    const closedDeals = visibleDeals.filter((d) => d.stage === 'Closed');
    const closedVolume = closedDeals.reduce((s, d) => s + d.finalAgreedPrice, 0);

    const activeAgents = db.employees.filter((e) => e.active && e.role !== 'Managing Director');
    const totalTargetDeals = Math.max(
      1,
      activeAgents.reduce((s, a) => s + a.monthlyTargetDeals, 0)
    );
    const teamAchievementPct = Math.min(
      100,
      Math.round((closedDeals.length / totalTargetDeals) * 100)
    );

    return {
      totalLeads,
      hotLeads,
      activeBuyers,
      availableProperties,
      totalProperties,
      upcomingVisits,
      pendingFollowUps,
      overdueFollowUps,
      activeNegotiations,
      closedCount: closedDeals.length,
      closedVolume,
      teamAchievementPct,
      activeAgentCount: activeAgents.length,
    };
  }, [visibleLeads, visibleDeals, db.properties, db.appointments, db.tasks, db.employees, currentRole, currentUser.id, todayStr]);

  const pipelineFunnel = useMemo(() => {
    return FUNNEL_STAGES.map((stage) => ({
      stage: stage.replace('Property ', '').replace('Visit ', 'V. '),
      count: visibleLeads.filter((l) => l.stage === stage).length,
    }));
  }, [visibleLeads]);

  const hotProspects = useMemo(() => {
    return [...visibleLeads]
      .filter((l) => l.status === 'Active')
      .sort((a, b) => {
        if (a.id === 'LEAD-SARA') return -1;
        if (b.id === 'LEAD-SARA') return 1;
        const pScore = (p: string) => (p === 'Hot' ? 3 : p === 'Warm' ? 2 : 1);
        return pScore(b.priority) - pScore(a.priority);
      })
      .slice(0, 5);
  }, [visibleLeads]);

  const upcomingVisitList = useMemo(() => {
    return db.appointments
      .filter((a) => a.status === 'Scheduled' || a.status === 'Confirmed')
      .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
      .slice(0, 5);
  }, [db.appointments]);

  const agentLeaderboard = useMemo(() => {
    return db.employees
      .filter((e) => e.active && e.role !== 'Managing Director')
      .map((emp) => {
        const closed = db.deals.filter((d) => d.agentId === emp.id && d.stage === 'Closed');
        const active = db.deals.filter(
          (d) => d.agentId === emp.id && d.stage !== 'Closed' && d.stage !== 'Cancelled'
        );
        const volume = closed.reduce((s, d) => s + d.finalAgreedPrice, 0);
        return {
          emp,
          closedCount: closed.length,
          activeCount: active.length,
          volume,
          targetPct: Math.min(100, Math.round((closed.length / Math.max(1, emp.monthlyTargetDeals)) * 100)),
        };
      })
      .sort((a, b) => b.closedCount - a.closedCount || b.volume - a.volume)
      .slice(0, 4);
  }, [db.employees, db.deals]);

  const goDrillDown = (nav: NavSectionId, hint?: string) => {
    setNavFilterHint(hint || null);
    setActiveNav(nav);
  };

  // Strictly 2 balanced rows of 4 CRM KPI cards on desktop (zero financial/expense numbers)
  const crmCards: {
    label: string;
    subtitle: string;
    value: number;
    suffix?: string;
    delta: string;
    icon: React.ComponentType<{ className?: string }>;
    nav: NavSectionId;
    hint?: string;
  }[] = [
    {
      label: 'Total Leads',
      subtitle: 'CRM Enquiries',
      value: crmMetrics.totalLeads,
      delta: `${crmMetrics.hotLeads} hot priority buyers`,
      icon: Users,
      nav: 'leads',
    },
    {
      label: 'Active Buyers',
      subtitle: 'Buyers & Investors',
      value: crmMetrics.activeBuyers,
      delta: 'Qualified purchase mandates',
      icon: UserCheck,
      nav: 'buyers',
    },
    {
      label: 'Available Properties',
      subtitle: 'Plot Inventory',
      value: crmMetrics.availableProperties,
      delta: `Of ${crmMetrics.totalProperties} active listings`,
      icon: Building2,
      nav: 'inventory',
    },
    {
      label: 'Upcoming Site Visits',
      subtitle: 'Scheduled Tours',
      value: crmMetrics.upcomingVisits,
      delta: 'Coordinated field inspections',
      icon: CalendarCheck,
      nav: 'site-visits',
    },
    {
      label: 'Pending Follow-ups',
      subtitle: 'Calls & Callbacks',
      value: crmMetrics.pendingFollowUps,
      delta: `${crmMetrics.overdueFollowUps} requiring immediate callback`,
      icon: CheckSquare,
      nav: 'follow-ups',
      hint: crmMetrics.overdueFollowUps > 0 ? 'overdue' : undefined,
    },
    {
      label: 'Active Negotiations',
      subtitle: 'Live Deal Rooms',
      value: crmMetrics.activeNegotiations,
      delta: 'Offers & counter-offers active',
      icon: Handshake,
      nav: 'negotiations',
    },
    {
      label: 'Successful Deals',
      subtitle: 'Closed Transactions',
      value: crmMetrics.closedCount,
      delta: `${formatPKR(crmMetrics.closedVolume)} total closed volume`,
      icon: CheckCircle2,
      nav: 'closed-deals',
    },
    {
      label: 'Team Performance',
      subtitle: 'Target Attainment',
      value: crmMetrics.teamAchievementPct,
      suffix: '%',
      delta: `${crmMetrics.activeAgentCount} active sales advisors`,
      icon: Award,
      nav: 'agent-performance',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Clean Real Estate CRM Executive Hero */}
      <MotionCard
        tier={motionTier}
        hoverLift={false}
        className="rounded-[20px] bg-[#111111] text-white border border-[#CAA733]/35 p-6 sm:p-7"
      >
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          <div className="max-w-2xl">
            <div className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#CAA733]">
              Real Estate CRM · Sales &amp; Property Overview
            </div>
            <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              {greeting}, {firstName}.
            </h1>
            <p className="mt-1.5 text-sm text-[#D6D2C9]">
              <strong className="font-mono-num text-[#F2E7C2]">{crmMetrics.activeBuyers}</strong> active buyers &amp; investors ·{' '}
              <strong className="font-mono-num text-[#F2E7C2]">{crmMetrics.availableProperties}</strong> available plots ·{' '}
              <strong className="font-mono-num text-[#CAA733]">{crmMetrics.upcomingVisits}</strong> upcoming site visits.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={() => setQuickAddType('lead')}
              className="px-4 py-2.5 rounded-xl bg-[#CAA733] hover:bg-[#b8962a] text-[#111111] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" /> New Lead
            </button>
            <button
              onClick={() => setActiveNav('divine-match')}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-4 h-4 text-[#CAA733]" /> Divine Match
            </button>
            <button
              onClick={() => setActiveNav('pipeline')}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Sales Pipeline
            </button>
            {permissions.accessFinancialReports && (
              <button
                onClick={() => switchWorkspace('hisaab')}
                className="px-3.5 py-2.5 rounded-xl bg-transparent hover:bg-white/10 border border-[#CAA733]/40 text-[#F2E7C2] text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Wallet className="w-3.5 h-3.5 text-[#CAA733]" /> Hisaab Kitaab
              </button>
            )}
          </div>
        </div>
      </MotionCard>

      {/* 8 CRM KPI Cards — Strictly 4 Cards Per Desktop Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {crmCards.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <MotionCard
              key={kpi.label}
              index={idx}
              tier={motionTier}
              onClick={() => goDrillDown(kpi.nav, kpi.hint)}
              className="text-left p-5 rounded-2xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 hover:border-[#CAA733]/70 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <div className="p-2 rounded-xl bg-[#F8F7F4] dark:bg-white/5 text-[#A88624] dark:text-[#CAA733]">
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-[11px] font-medium text-[#787570]">{kpi.subtitle}</span>
              </div>
              <div className="mt-3 text-xs text-[#787570]">{kpi.label}</div>
              <div className="mt-1 text-2xl font-bold tracking-tight font-mono-num tabular-nums">
                <AnimatedNumber
                  value={kpi.value}
                  formatter={(val) => `${Math.round(val).toLocaleString('en-PK')}${kpi.suffix || ''}`}
                />
              </div>
              <div className="mt-1.5 text-[11px] text-[#787570] truncate">{kpi.delta}</div>
            </MotionCard>
          );
        })}
      </div>

      {/* Pipeline Funnel & Priority Prospects */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <MotionCard
          tier={motionTier}
          hoverLift={false}
          className="lg:col-span-2 bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold">Sales Pipeline Funnel</h2>
              <p className="text-xs text-[#787570]">Active prospects distributed across sales stages</p>
            </div>
            <button
              onClick={() => setActiveNav('pipeline')}
              className="text-xs font-medium text-[#A88624] dark:text-[#CAA733] hover:underline cursor-pointer whitespace-nowrap"
            >
              Open Board →
            </button>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pipelineFunnel}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8E4DA" opacity={0.35} />
                <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#787570' }} />
                <YAxis tick={{ fontSize: 11, fill: '#787570' }} allowDecimals={false} />
                <Tooltip
                  formatter={(v: unknown) => [`${Number(v) || 0} leads`, 'Count']}
                  contentStyle={{
                    backgroundColor: '#111111',
                    border: '1px solid #CAA733',
                    borderRadius: 12,
                    color: '#fff',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="count" name="Leads" fill="#CAA733" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </MotionCard>

        {/* Priority Buyers */}
        <MotionCard
          tier={motionTier}
          hoverLift={false}
          className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5 flex flex-col"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-[#CAA733]" />
              <h2 className="text-sm font-semibold">Priority Buyers</h2>
            </div>
            <button
              onClick={() => goDrillDown('leads', 'hot')}
              className="text-xs font-medium text-[#A88624] dark:text-[#CAA733] hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>
          <div className="space-y-2.5 flex-1">
            {hotProspects.map((lead) => (
              <button
                key={lead.id}
                onClick={() => setSelectedLeadId(lead.id)}
                className="w-full p-3 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10 hover:border-[#CAA733] text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold truncate pr-2">{lead.fullName}</span>
                  <span className="font-mono-num font-semibold text-[#A88624] dark:text-[#CAA733] shrink-0">
                    {formatPKR(lead.maxBudget)}
                  </span>
                </div>
                <div className="text-[11px] text-[#787570] mt-1 flex items-center justify-between">
                  <span>{lead.preferredPhase} · {lead.requiredPlotSize}</span>
                  <span>{lead.stage}</span>
                </div>
              </button>
            ))}
          </div>
        </MotionCard>
      </div>

      {/* Upcoming Site Visits & Team Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <MotionCard
          tier={motionTier}
          hoverLift={false}
          className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold">Upcoming Site Visits</h2>
              <p className="text-xs text-[#787570]">Confirmed and scheduled plot inspections</p>
            </div>
            <button
              onClick={() => setActiveNav('site-visits')}
              className="text-xs font-medium text-[#A88624] dark:text-[#CAA733] hover:underline cursor-pointer"
            >
              Calendar →
            </button>
          </div>
          {upcomingVisitList.length === 0 ? (
            <div className="text-xs text-[#787570] py-6 text-center">No upcoming site visits scheduled.</div>
          ) : (
            <div className="space-y-2.5">
              {upcomingVisitList.map((appt) => {
                const lead = db.leads.find((l) => l.id === appt.leadId);
                const prop = db.properties.find((p) => p.id === appt.propertyId);
                const agent = db.employees.find((e) => e.id === appt.agentId);
                return (
                  <div
                    key={appt.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold truncate">
                        {lead?.fullName || appt.leadId} · {prop?.title || appt.propertyId}
                      </div>
                      <div className="text-[11px] text-[#787570] mt-0.5 truncate">
                        {appt.date} at {appt.time} · Advisor: {agent?.name || 'Unassigned'}
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-[#A88624] dark:text-[#CAA733] shrink-0">
                      {appt.status}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </MotionCard>

        <MotionCard
          tier={motionTier}
          hoverLift={false}
          className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold">Team Performance Leaderboard</h2>
              <p className="text-xs text-[#787570]">Closed transactions and monthly target progress</p>
            </div>
            <button
              onClick={() => setActiveNav('agent-performance')}
              className="text-xs font-medium text-[#A88624] dark:text-[#CAA733] hover:underline cursor-pointer"
            >
              Details →
            </button>
          </div>
          <div className="space-y-3">
            {agentLeaderboard.map(({ emp, closedCount, activeCount, volume, targetPct }) => (
              <div
                key={emp.id}
                className="p-3 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10 text-xs"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-semibold">{emp.name}</span>
                    <span className="text-[#787570] ml-2 text-[11px]">{emp.designation}</span>
                  </div>
                  <div className="font-mono-num font-bold text-[#A88624] dark:text-[#CAA733]">
                    {closedCount} Closed · {activeCount} Active
                  </div>
                </div>
                <div className="mt-2 h-1.5 rounded-full bg-[#E8E4DA] dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#CAA733] transition-all duration-300"
                    style={{ width: `${targetPct}%` }}
                  />
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] text-[#787570]">
                  <span>Volume: {formatPKR(volume)}</span>
                  <span className="font-mono-num">{targetPct}% of monthly target</span>
                </div>
              </div>
            ))}
          </div>
        </MotionCard>
      </div>

      {/* Flagship Listings Quick Access */}
      <MotionCard
        tier={motionTier}
        hoverLift={false}
        className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5"
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold">Featured Property Inventory</h2>
            <p className="text-xs text-[#787570]">Quick inspection of flagship plots and active mandates</p>
          </div>
          <button
            onClick={() => setActiveNav('inventory')}
            className="text-xs font-medium text-[#A88624] dark:text-[#CAA733] hover:underline cursor-pointer"
          >
            All Inventory →
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {db.properties.filter((p) => !p.archived).slice(0, 4).map((p) => (
            <button
              key={p.id}
              onClick={() => setSelectedPropertyId(p.id)}
              className="p-3.5 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10 hover:border-[#CAA733] text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between text-[11px] text-[#787570]">
                <span>{p.phase} · {p.sector}</span>
                <span className="font-semibold text-[#A88624] dark:text-[#CAA733]">{p.status}</span>
              </div>
              <div className="text-xs font-semibold mt-1 line-clamp-1">{p.title}</div>
              <div className="text-sm font-bold font-mono-num mt-1.5">{formatPKR(p.askingPrice)}</div>
            </button>
          ))}
        </div>
      </MotionCard>
    </div>
  );
}
