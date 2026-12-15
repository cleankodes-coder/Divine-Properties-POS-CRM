import React, { useMemo, useState } from 'react';
import { Award, Shield, TrendingUp, Users } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useCRM } from '../../context/CRMContext';
import { Employee, RolePermissions, UserRole } from '../../types/crm';
import { formatPKR } from '../../utils/currency';

export function TeamManagementView() {
  const { db, currentRole, setCurrentRole, updateSettings } = useCRM();
  const roles: UserRole[] = ['Managing Director', 'Sales Manager', 'Sales Agent'];

  const togglePermission = (role: UserRole, key: keyof RolePermissions) => {
    const nextPermissions = {
      ...db.settings.permissions,
      [role]: {
        ...db.settings.permissions[role],
        [key]: !db.settings.permissions[role][key],
      },
    };
    updateSettings({ permissions: nextPermissions });
  };

  const permLabels: { key: keyof RolePermissions; label: string }[] = [
    { key: 'viewSellerContact', label: 'View Seller Contact Info' },
    { key: 'viewMinPrices', label: 'View Minimum Property Prices' },
    { key: 'accessFinancialReports', label: 'Access Financial & Commission Reports' },
    { key: 'assignLeads', label: 'Assign & Reassign Leads' },
    { key: 'approveDiscounts', label: 'Approve Price Discounts' },
    { key: 'approveTokens', label: 'Approve Token Payments' },
    { key: 'approveCommissions', label: 'Approve Commission Payouts' },
    { key: 'closeDeals', label: 'Close Property Deals' },
    { key: 'exportCustomerData', label: 'Export Customer CSV Data' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <Users className="w-5 h-5 text-[#CAA733]" /> Team Management &amp; Simulated Access Control
          </h1>
          <p className="text-xs text-[#787570] mt-0.5">
            7-member demonstration team · Interactive role simulation changes visible data and actions across the entire CRM
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-xl text-xs">
          {roles.map((r) => (
            <button
              key={r}
              onClick={() => setCurrentRole(r)}
              className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer ${
                currentRole === r ? 'bg-[#CAA733] text-[#111111] font-semibold' : 'text-[#787570]'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Team Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {db.employees.map((emp) => {
          const assignedCount = db.leads.filter((l) => !l.archived && l.assignedAgentId === emp.id).length;
          const closedCount = db.deals.filter((d) => d.agentId === emp.id && d.stage === 'Closed').length;
          return (
            <div
              key={emp.id}
              className={`p-5 rounded-2xl border space-y-3 ${
                emp.role === 'Managing Director'
                  ? 'bg-[#111111] text-white border-[#CAA733]/50'
                  : 'bg-white dark:bg-[#161618] border-[#E8E4DA] dark:border-white/10'
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className={`text-[11px] font-semibold ${emp.role === 'Managing Director' ? 'text-[#CAA733]' : 'text-[#787570]'}`}>
                    {emp.role} · {emp.id}
                  </div>
                  <div className="text-base font-bold mt-0.5">{emp.name}</div>
                  <div className={`text-xs ${emp.role === 'Managing Director' ? 'text-[#D6D2C9]' : 'text-[#787570]'}`}>
                    {emp.designation}
                  </div>
                </div>
                <span className="text-[11px] font-mono-num">Split {emp.defaultSplitPercent}%</span>
              </div>
              <div className="text-xs opacity-80">
                {emp.phone} · {emp.email}
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-current/10 text-[11px]">
                <div>
                  <div className="opacity-70">Leads</div>
                  <div className="font-mono-num font-bold">{assignedCount}</div>
                </div>
                <div>
                  <div className="opacity-70">Closed Deals</div>
                  <div className="font-mono-num font-bold">{closedCount}</div>
                </div>
                <div>
                  <div className="opacity-70">Monthly Target</div>
                  <div className="font-mono-num font-bold">{formatPKR(emp.monthlyTargetVolume)}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Configurable Role Permissions Matrix */}
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-[#E8E4DA] dark:border-white/10 flex items-center gap-2">
          <Shield className="w-4 h-4 text-[#CAA733]" />
          <div>
            <h2 className="text-sm font-bold">Configurable Role Permissions Matrix (Simulated Demo Access Control)</h2>
            <p className="text-xs text-[#787570]">Toggle any rule below and switch roles in the top bar to test real-time enforcement</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E8E4DA] dark:border-white/10 text-[11px] text-[#787570] uppercase bg-[#F8F7F4]/60 dark:bg-white/[0.02]">
                <th className="py-3 px-4">Permission Rule</th>
                {roles.map((r) => (
                  <th key={r} className="py-3 px-4 text-center">{r}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E4DA] dark:divide-white/5">
              {permLabels.map((p) => (
                <tr key={p.key}>
                  <td className="py-3 px-4 font-medium">{p.label}</td>
                  {roles.map((r) => (
                    <td key={r} className="py-3 px-4 text-center">
                      <input
                        type="checkbox"
                        checked={db.settings.permissions[r][p.key]}
                        onChange={() => togglePermission(r, p.key)}
                        className="w-4 h-4 accent-[#CAA733] cursor-pointer"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AgentPerformanceView() {
  const { db, updateEmployeeTarget } = useCRM();
  const [selectedEmpId, setSelectedEmpId] = useState<string>('EMP-03');
  const [editTargetVol, setEditTargetVol] = useState<number>(55_000_000);
  const [editTargetDeals, setEditTargetDeals] = useState<number>(4);

  const metrics = useMemo(() => {
    return db.employees
      .filter((e) => e.role !== 'Managing Director')
      .map((emp) => {
        const assignedLeads = db.leads.filter((l) => !l.archived && l.assignedAgentId === emp.id).length;
        const calls = db.callLogs.filter((c) => c.agentId === emp.id);
        const connectedCalls = calls.filter((c) => c.outcome === 'Connected' || c.outcome === 'Interested' || c.outcome === 'Meeting Booked').length;
        const visits = db.appointments.filter((a) => a.agentId === emp.id);
        const completedVisits = visits.filter((v) => v.status === 'Completed').length;
        const closedDeals = db.deals.filter((d) => d.agentId === emp.id && d.stage === 'Closed');
        const txValue = closedDeals.reduce((s, d) => s + d.finalAgreedPrice, 0);
        const commEarned = db.commissions
          .filter((c) => c.agentId === emp.id)
          .reduce((s, c) => s + c.agentCommission, 0);
        const overdueTasks = db.tasks.filter((t) => t.agentId === emp.id && t.status === 'Overdue').length;
        const convRate = assignedLeads > 0 ? ((closedDeals.length / assignedLeads) * 100).toFixed(1) : '0.0';
        const targetPct = Math.min(100, Math.round((txValue / Math.max(1, emp.monthlyTargetVolume)) * 100));

        return {
          emp,
          assignedLeads,
          callsMade: calls.length,
          connectedCalls,
          scheduledVisits: visits.length,
          completedVisits,
          dealsClosed: closedDeals.length,
          txValue,
          commEarned,
          overdueTasks,
          convRate,
          targetPct,
        };
      })
      .sort((a, b) => b.txValue - a.txValue);
  }, [db.employees, db.leads, db.callLogs, db.appointments, db.deals, db.commissions, db.tasks]);

  const focused = metrics.find((m) => m.emp.id === selectedEmpId) || metrics[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold flex items-center gap-2">
          <Award className="w-5 h-5 text-[#CAA733]" /> Agent Performance &amp; Leaderboard
        </h1>
        <p className="text-xs text-[#787570] mt-0.5">
          Calculated live from CRM calls, site visits, closed transactions, and commission records (Demo Data)
        </p>
      </div>

      {/* Leaderboard Table */}
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E8E4DA] dark:border-white/10 text-[11px] text-[#787570] uppercase bg-[#F8F7F4]/60 dark:bg-white/[0.02]">
                <th className="py-3 px-4">Advisor</th>
                <th className="py-3 px-4 text-right">Leads</th>
                <th className="py-3 px-4 text-right">Calls (Conn.)</th>
                <th className="py-3 px-4 text-right">Visits (Done)</th>
                <th className="py-3 px-4 text-right">Closed</th>
                <th className="py-3 px-4 text-right">Conv. Rate</th>
                <th className="py-3 px-4 text-right">Transaction Vol.</th>
                <th className="py-3 px-4 text-right">Agent Comm.</th>
                <th className="py-3 px-4">Target Progress</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E4DA] dark:divide-white/5">
              {metrics.map((m, idx) => (
                <tr
                  key={m.emp.id}
                  onClick={() => {
                    setSelectedEmpId(m.emp.id);
                    setEditTargetVol(m.emp.monthlyTargetVolume);
                    setEditTargetDeals(m.emp.monthlyTargetDeals);
                  }}
                  className={`cursor-pointer hover:bg-[#F8F7F4] dark:hover:bg-white/[0.03] ${
                    focused?.emp.id === m.emp.id ? 'bg-[#CAA733]/10' : ''
                  }`}
                >
                  <td className="py-3 px-4">
                    <div className="font-bold">#{idx + 1} · {m.emp.name}</div>
                    <div className="text-[11px] text-[#787570]">{m.emp.designation}</div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono-num">{m.assignedLeads}</td>
                  <td className="py-3 px-4 text-right font-mono-num">{m.callsMade} ({m.connectedCalls})</td>
                  <td className="py-3 px-4 text-right font-mono-num">{m.scheduledVisits} ({m.completedVisits})</td>
                  <td className="py-3 px-4 text-right font-mono-num font-bold">{m.dealsClosed}</td>
                  <td className="py-3 px-4 text-right font-mono-num">{m.convRate}%</td>
                  <td className="py-3 px-4 text-right font-mono-num font-bold text-[#A88624] dark:text-[#CAA733]">
                    {formatPKR(m.txValue)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono-num">{formatPKR(m.commEarned)}</td>
                  <td className="py-3 px-4 w-36">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 rounded-full bg-[#E8E4DA] dark:bg-white/10 overflow-hidden">
                        <div className="h-full bg-[#CAA733]" style={{ width: `${m.targetPct}%` }} />
                      </div>
                      <span className="font-mono-num text-[11px]">{m.targetPct}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Team Visual Comparison + Target Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5">
          <h3 className="text-sm font-semibold mb-4">Team Transaction Volume Comparison (PKR Crore)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={metrics.map((m) => ({
                  name: m.emp.name.split(' ')[0],
                  volumeCr: Number((m.txValue / 10_000_000).toFixed(2)),
                  targetCr: Number((m.emp.monthlyTargetVolume / 10_000_000).toFixed(2)),
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E8E4DA" opacity={0.35} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#787570' }} />
                <YAxis tick={{ fontSize: 11, fill: '#787570' }} />
                <Tooltip />
                <Bar dataKey="volumeCr" name="Closed (PKR Cr)" fill="#CAA733" radius={[6, 6, 0, 0]} />
                <Bar dataKey="targetCr" name="Target (PKR Cr)" fill="#3F3E3B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {focused && (
          <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5 space-y-4">
            <div>
              <div className="text-xs text-[#A88624] dark:text-[#CAA733] font-semibold">Edit Individual Target</div>
              <h3 className="text-base font-bold mt-0.5">{focused.emp.name}</h3>
              <p className="text-xs text-[#787570]">Overdue Tasks: {focused.overdueTasks}</p>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[#787570] mb-1">Monthly Volume Target (PKR)</label>
                <input
                  type="number"
                  value={editTargetVol}
                  onChange={(e) => setEditTargetVol(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 font-mono-num"
                />
              </div>
              <div>
                <label className="block text-[#787570] mb-1">Monthly Closed Deals Target</label>
                <input
                  type="number"
                  value={editTargetDeals}
                  onChange={(e) => setEditTargetDeals(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 font-mono-num"
                />
              </div>
              <button
                onClick={() => updateEmployeeTarget(focused.emp.id, editTargetVol, editTargetDeals)}
                className="w-full py-2 rounded-xl bg-[#CAA733] text-[#111111] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <TrendingUp className="w-3.5 h-3.5" /> Save Advisor Target
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
