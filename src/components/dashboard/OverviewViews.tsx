import React, { useMemo } from 'react';
import { CalendarCheck, CheckCircle2, Clock, Flame, Lock, PhoneCall, TrendingUp } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useCRM } from '../../context/CRMContext';
import { formatPKR, getISODateOffset } from '../../utils/currency';

export function MyDayView() {
  const { db, currentRole, currentUser, toggleTaskStatus, setSelectedLeadId, setActiveNav } = useCRM();
  const today = getISODateOffset(0);

  const myTasks = useMemo(() => {
    const base = currentRole === 'Sales Agent' ? db.tasks.filter((t) => t.agentId === currentUser.id) : db.tasks;
    return base.filter((t) => t.status !== 'Completed').slice(0, 12);
  }, [db.tasks, currentRole, currentUser.id]);

  const myVisits = useMemo(() => {
    const base =
      currentRole === 'Sales Agent'
        ? db.appointments.filter((a) => a.agentId === currentUser.id)
        : db.appointments;
    return base.filter((a) => a.date >= today && a.status !== 'Cancelled' && a.status !== 'Completed').slice(0, 8);
  }, [db.appointments, currentRole, currentUser.id, today]);

  const hotProspects = useMemo(() => {
    const base =
      currentRole === 'Sales Agent'
        ? db.leads.filter((l) => l.assignedAgentId === currentUser.id)
        : db.leads;
    return base.filter((l) => !l.archived && !l.doNotContact && l.priority === 'Hot' && l.status === 'Active').slice(0, 8);
  }, [db.leads, currentRole, currentUser.id]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">My Day — {currentUser.name}</h1>
          <p className="text-xs text-[#787570] mt-1">
            Prioritized daily queue of follow-ups, site visits, and hot prospects ({today})
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveNav('calls')}
            className="px-3.5 py-2 rounded-xl bg-[#CAA733] text-[#111111] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <PhoneCall className="w-3.5 h-3.5" /> Open Call Queue
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Tasks */}
        <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#CAA733]" /> Priority Follow-up Tasks
            </h2>
            <span className="text-xs font-mono-num text-[#787570]">{myTasks.length}</span>
          </div>
          <div className="space-y-2.5">
            {myTasks.map((task) => {
              const lead = db.leads.find((l) => l.id === task.leadId);
              return (
                <div
                  key={task.id}
                  className="p-3 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10 flex items-start gap-3"
                >
                  <button
                    onClick={() => toggleTaskStatus(task.id)}
                    className="mt-0.5 text-[#787570] hover:text-[#CAA733] cursor-pointer"
                    title="Mark completed"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold">{task.title}</div>
                    <div className="text-[11px] text-[#787570] mt-0.5 flex items-center gap-2">
                      <span>Due: {task.dueDate}</span>
                      <span>·</span>
                      <span className={task.status === 'Overdue' ? 'text-rose-600 font-semibold' : ''}>
                        {task.status}
                      </span>
                    </div>
                    {lead && (
                      <button
                        onClick={() => setSelectedLeadId(lead.id)}
                        className="mt-1 text-[11px] text-[#A88624] dark:text-[#CAA733] hover:underline cursor-pointer"
                      >
                        Open {lead.fullName}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Upcoming Visits */}
        <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <CalendarCheck className="w-4 h-4 text-[#CAA733]" /> Upcoming Site Visits
            </h2>
            <button
              onClick={() => setActiveNav('site-visits')}
              className="text-xs text-[#A88624] dark:text-[#CAA733] hover:underline cursor-pointer"
            >
              Calendar
            </button>
          </div>
          <div className="space-y-2.5">
            {myVisits.map((v) => {
              const lead = db.leads.find((l) => l.id === v.leadId);
              const prop = db.properties.find((p) => p.id === v.propertyId);
              return (
                <div
                  key={v.id}
                  className="p-3 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10"
                >
                  <div className="flex items-center justify-between text-[11px] text-[#787570]">
                    <span className="font-mono-num">{v.date} · {v.time}</span>
                    <span className="font-semibold text-[#A88624] dark:text-[#CAA733]">{v.status}</span>
                  </div>
                  <div className="text-xs font-semibold mt-1">{lead?.fullName || v.leadId}</div>
                  <div className="text-[11px] text-[#787570] mt-0.5 truncate">{prop?.title || v.location}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Hot Prospects */}
        <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <Flame className="w-4 h-4 text-[#CAA733]" /> Hot Buyers &amp; Investors
            </h2>
          </div>
          <div className="space-y-2.5">
            {hotProspects.map((lead) => (
              <button
                key={lead.id}
                onClick={() => setSelectedLeadId(lead.id)}
                className="w-full text-left p-3 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10 hover:border-[#CAA733] cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">{lead.fullName}</span>
                  <span className="text-xs font-mono-num font-bold text-[#A88624] dark:text-[#CAA733]">
                    {formatPKR(lead.maxBudget)}
                  </span>
                </div>
                <div className="text-[11px] text-[#787570] mt-0.5">
                  {lead.requiredPlotSize} · {lead.preferredPhase} Sector {lead.preferredSector} · {lead.stage}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function BusinessInsightsView() {
  const { db, permissions } = useCRM();

  if (!permissions.accessFinancialReports) {
    return (
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-10 text-center max-w-lg mx-auto my-12">
        <Lock className="w-8 h-8 text-[#CAA733] mx-auto mb-3" />
        <h2 className="text-base font-semibold">Financial &amp; Executive Insights Restricted</h2>
        <p className="text-xs text-[#787570] mt-2">
          Your current simulated role does not have permission to access executive business intelligence reports. Switch to Managing Director or Sales Manager, or adjust permissions in Settings.
        </p>
      </div>
    );
  }

  const societyBreakdown = useMemo(() => {
    const map = new Map<string, { name: string; count: number; totalValueCr: number }>();
    db.properties
      .filter((p) => !p.archived)
      .forEach((p) => {
        const cur = map.get(p.phase) || { name: p.phase, count: 0, totalValueCr: 0 };
        cur.count += 1;
        cur.totalValueCr += p.askingPrice / 10_000_000;
        map.set(p.phase, cur);
      });
    return Array.from(map.values()).map((x) => ({
      ...x,
      totalValueCr: Number(x.totalValueCr.toFixed(1)),
    }));
  }, [db.properties]);

  const totalPortfolioVal = db.properties
    .filter((p) => !p.archived && p.status === 'Available')
    .reduce((s, p) => s + p.askingPrice, 0);

  const avgDealSize = useMemo(() => {
    const closed = db.deals.filter((d) => d.stage === 'Closed');
    if (closed.length === 0) return 0;
    return closed.reduce((s, d) => s + d.finalAgreedPrice, 0) / closed.length;
  }, [db.deals]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Business Insights &amp; Market Intelligence</h1>
        <p className="text-xs text-[#787570] mt-1">
          Portfolio valuation, society liquidity, and conversion economics across Islamabad markets
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5">
          <div className="text-xs text-[#787570]">Available Inventory Valuation</div>
          <div className="text-2xl font-bold font-mono-num mt-1">{formatPKR(totalPortfolioVal)}</div>
          <div className="text-[11px] text-[#787570] mt-1">Active saleable stock across 6 societies</div>
        </div>
        <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5">
          <div className="text-xs text-[#787570]">Average Closed Transaction</div>
          <div className="text-2xl font-bold font-mono-num mt-1">{formatPKR(avgDealSize)}</div>
          <div className="text-[11px] text-[#787570] mt-1">Mean settlement ticket size</div>
        </div>
        <div className="bg-[#111111] text-white border border-[#CAA733]/40 rounded-2xl p-5">
          <div className="text-xs text-[#CAA733] flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5" /> Lead-to-Deal Conversion Rate
          </div>
          <div className="text-2xl font-bold font-mono-num mt-1">
            {((db.deals.filter((d) => d.stage === 'Closed').length / Math.max(1, db.leads.length)) * 100).toFixed(1)}%
          </div>
          <div className="text-[11px] text-[#D6D2C9] mt-1">Calculated live from CRM records</div>
        </div>
      </div>

      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5">
        <h3 className="text-sm font-semibold mb-4">Inventory Count &amp; Valuation by Market (PKR Crore)</h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={societyBreakdown}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E8E4DA" opacity={0.35} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#787570' }} />
              <YAxis tick={{ fontSize: 11, fill: '#787570' }} />
              <Tooltip />
              <Bar dataKey="count" name="Listings" fill="#111111" radius={[6, 6, 0, 0]} />
              <Bar dataKey="totalValueCr" name="Value (PKR Cr)" fill="#CAA733" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
