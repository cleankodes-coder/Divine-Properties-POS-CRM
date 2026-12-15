import React, { useMemo, useState } from 'react';
import { CheckCircle2, PhoneCall, Plus } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { CallOutcome } from '../../types/crm';
import { formatKarachiDateTime, getISODateOffset } from '../../utils/currency';
import { maskPhoneIfRestricted } from '../../utils/permissions';

export function CallingWorkspace({ initialTab = 'calls' }: { initialTab?: 'calls' | 'follow-ups' }) {
  const { db, currentRole, currentUser, permissions, logCall, toggleTaskStatus, setSelectedLeadId } = useCRM();
  const [queueTab, setQueueTab] = useState<'today' | 'hot' | 'new' | 'overdue' | 'recent'>('today');
  const [logModalLeadId, setLogModalLeadId] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<CallOutcome>('Connected');
  const [duration, setDuration] = useState(180);
  const [notes, setNotes] = useState('');
  const [nextAction, setNextAction] = useState('Share DHA Phase 3 options on WhatsApp');
  const [nextDate, setNextDate] = useState(getISODateOffset(1));

  const today = getISODateOffset(0);

  const eligibleLeads = useMemo(() => {
    return db.leads.filter((l) => {
      if (l.archived || l.doNotContact || l.status === 'Do Not Contact') return false;
      if (currentRole === 'Sales Agent' && l.assignedAgentId !== currentUser.id) return false;
      return l.status === 'Active';
    });
  }, [db.leads, currentRole, currentUser.id]);

  const queueLeads = useMemo(() => {
    if (queueTab === 'hot') return eligibleLeads.filter((l) => l.priority === 'Hot');
    if (queueTab === 'new') return eligibleLeads.filter((l) => l.stage === 'New Enquiry');
    if (queueTab === 'overdue') return eligibleLeads.filter((l) => l.nextFollowUp && l.nextFollowUp < today);
    return eligibleLeads.filter((l) => !l.nextFollowUp || l.nextFollowUp <= today).slice(0, 20);
  }, [eligibleLeads, queueTab, today]);

  const visibleTasks = useMemo(() => {
    const base = currentRole === 'Sales Agent' ? db.tasks.filter((t) => t.agentId === currentUser.id) : db.tasks;
    return base.slice(0, 30);
  }, [db.tasks, currentRole, currentUser.id]);

  const handleLogSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!logModalLeadId) return;
    logCall({
      leadId: logModalLeadId,
      agentId: currentUser.id,
      durationSeconds: Number(duration),
      outcome,
      notes: notes || `Call outcome: ${outcome}`,
      nextAction: outcome === 'Do Not Contact' ? 'Excluded from outreach' : nextAction,
      nextFollowUpDate: outcome === 'Do Not Contact' ? undefined : nextDate,
    });
    setLogModalLeadId(null);
    setNotes('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">
            {initialTab === 'follow-ups' ? 'Follow-ups & Task Queue' : 'Call Management Workspace'}
          </h1>
          <p className="text-xs text-[#787570] mt-0.5">
            Structured outbound queues, call outcome logging, and Do Not Contact exclusion
          </p>
        </div>
        <button
          onClick={() => setLogModalLeadId(eligibleLeads[0]?.id || 'LEAD-SARA')}
          className="px-4 py-2 rounded-xl bg-[#CAA733] text-[#111111] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Log New Call
        </button>
      </div>

      {/* Queue Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1 bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-xl w-fit">
        {(
          [
            { id: 'today', label: "Today's Call Queue" },
            { id: 'hot', label: 'High-Priority Prospects' },
            { id: 'new', label: 'New Enquiries' },
            { id: 'overdue', label: 'Overdue Follow-ups' },
            { id: 'recent', label: 'Recent Conversations' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setQueueTab(t.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              queueTab === t.id
                ? 'bg-[#111111] text-[#CAA733] dark:bg-[#CAA733] dark:text-[#111111]'
                : 'text-[#787570]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Main Queue */}
        <div className="xl:col-span-2 bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5">
          {queueTab === 'recent' ? (
            <div className="space-y-3">
              {db.callLogs.slice(0, 20).map((c) => {
                const lead = db.leads.find((l) => l.id === c.leadId);
                return (
                  <div key={c.id} className="p-3.5 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.03] border border-[#E8E4DA] dark:border-white/10 flex items-center justify-between">
                    <div>
                      <button
                        onClick={() => lead && setSelectedLeadId(lead.id)}
                        className="text-xs font-bold hover:text-[#A88624] cursor-pointer"
                      >
                        {lead?.fullName || c.leadId}
                      </button>
                      <div className="text-[11px] text-[#787570] mt-0.5">
                        Outcome: <strong>{c.outcome}</strong> · {c.notes}
                      </div>
                    </div>
                    <div className="text-right text-[11px] text-[#787570] tabular-nums">
                      <div>{Math.round(c.durationSeconds / 60)}m {c.durationSeconds % 60}s</div>
                      <div>{formatKarachiDateTime(c.timestamp)}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2.5">
              {queueLeads.map((lead) => (
                <div
                  key={lead.id}
                  className="p-3.5 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.03] border border-[#E8E4DA] dark:border-white/10 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <button
                      onClick={() => setSelectedLeadId(lead.id)}
                      className="text-xs font-bold hover:text-[#A88624] cursor-pointer"
                    >
                      {lead.fullName}
                    </button>
                    <div className="text-[11px] text-[#787570] font-mono-num mt-0.5">
                      {maskPhoneIfRestricted(lead.phone, permissions.viewSellerContact || lead.category !== 'Seller')} · {lead.preferredPhase} · {lead.requiredPlotSize}
                    </div>
                  </div>
                  <button
                    onClick={() => setLogModalLeadId(lead.id)}
                    className="px-3 py-1.5 rounded-xl bg-[#111111] text-[#CAA733] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <PhoneCall className="w-3.5 h-3.5" /> Log Call
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Follow-up Tasks */}
        <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5">
          <h2 className="text-sm font-semibold mb-3">Follow-up Tasks ({visibleTasks.filter((t) => t.status !== 'Completed').length} Open)</h2>
          <div className="space-y-2 max-h-[520px] overflow-y-auto">
            {visibleTasks.map((t) => (
              <div key={t.id} className="p-3 rounded-xl border border-[#E8E4DA] dark:border-white/10 flex items-start gap-2.5 text-xs">
                <button
                  onClick={() => toggleTaskStatus(t.id)}
                  className={`mt-0.5 cursor-pointer ${t.status === 'Completed' ? 'text-emerald-600' : 'text-[#787570]'}`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                </button>
                <div className="flex-1 min-w-0">
                  <div className={t.status === 'Completed' ? 'line-through text-[#787570]' : 'font-medium'}>{t.title}</div>
                  <div className="text-[11px] text-[#787570] mt-0.5">
                    {t.dueDate} · {t.status}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Log Call Modal */}
      {logModalLeadId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55">
          <form
            onSubmit={handleLogSubmit}
            className="w-full max-w-md bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-6 space-y-4"
          >
            <h3 className="text-base font-bold">Log Sales Call</h3>
            <div className="space-y-3 text-xs">
              <select
                value={logModalLeadId}
                onChange={(e) => setLogModalLeadId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              >
                {eligibleLeads.slice(0, 50).map((l) => (
                  <option key={l.id} value={l.id}>{l.fullName} ({l.preferredPhase})</option>
                ))}
              </select>

              <select
                value={outcome}
                onChange={(e) => setOutcome(e.target.value as CallOutcome)}
                className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              >
                {['Connected', 'Interested', 'Not Interested', 'Busy', 'No Answer', 'Callback Requested', 'Wrong Number', 'Meeting Booked', 'Do Not Contact'].map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>

              <input
                type="number"
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                placeholder="Duration (seconds)"
                className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              />

              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Call notes & customer response..."
                className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              />

              {outcome !== 'Do Not Contact' && (
                <>
                  <input
                    value={nextAction}
                    onChange={(e) => setNextAction(e.target.value)}
                    placeholder="Next follow-up action"
                    className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
                  />
                  <input
                    type="date"
                    value={nextDate}
                    onChange={(e) => setNextDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
                  />
                </>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setLogModalLeadId(null)} className="px-4 py-2 text-xs rounded-xl border border-[#E8E4DA] dark:border-white/10 cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 text-xs font-semibold rounded-xl bg-[#CAA733] text-[#111111] cursor-pointer">
                Save Call Log
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
