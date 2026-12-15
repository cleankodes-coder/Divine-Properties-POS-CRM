import React, { useMemo, useState } from 'react';
import { DndContext, DragEndEvent, PointerSensor, useDraggable, useDroppable, useSensor, useSensors } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { RotateCcw } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { Lead, PipelineStage } from '../../types/crm';
import { formatPKR } from '../../utils/currency';

const PIPELINE_STAGES: PipelineStage[] = [
  'New Enquiry',
  'Contacted',
  'Qualified',
  'Property Shared',
  'Visit Scheduled',
  'Visit Completed',
  'Negotiation',
  'Token Pending',
  'Token Received',
  'Transfer Pending',
  'Deal Closed',
  'Lost',
];

function DraggableLeadCard({ lead }: { lead: Lead }) {
  const { db, setSelectedLeadId } = useCRM();
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: lead.id,
  });
  const agent = db.employees.find((e) => e.id === lead.assignedAgentId);
  const daysInStage = Math.max(
    1,
    Math.round((Date.now() - new Date(lead.stageUpdatedAt).getTime()) / (1000 * 60 * 60 * 24))
  );

  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.65 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onClick={() => setSelectedLeadId(lead.id)}
      className="p-3 rounded-xl bg-white dark:bg-[#1A1A1D] border border-[#E8E4DA] dark:border-white/10 hover:border-[#CAA733] shadow-xs cursor-grab active:cursor-grabbing space-y-1.5"
    >
      <div className="flex items-center justify-between text-[10px] text-[#787570]">
        <span>{lead.priority} · {daysInStage}d in stage</span>
        <span className="font-mono-num text-[#A88624] dark:text-[#CAA733] font-semibold">
          {formatPKR(lead.maxBudget)}
        </span>
      </div>
      <div className="text-xs font-bold text-[#111111] dark:text-[#F4F2EC]">{lead.fullName}</div>
      <div className="text-[11px] text-[#787570] truncate">
        {lead.requiredPlotSize} · {lead.preferredPhase} {lead.preferredSector ? `Sec ${lead.preferredSector}` : ''}
      </div>
      <div className="pt-1.5 border-t border-[#E8E4DA] dark:border-white/5 flex items-center justify-between text-[10px] text-[#787570]">
        <span>{agent?.name.split(' ')[0] || 'Unassigned'}</span>
        <span>Next: {lead.nextFollowUp || '—'}</span>
      </div>
    </div>
  );
}

function StageColumn({ stage, leads }: { stage: PipelineStage; leads: Lead[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  const { moveLeadStage } = useCRM();
  const totalVal = leads.reduce((s, l) => s + l.maxBudget, 0);

  return (
    <div
      ref={setNodeRef}
      className={`w-[265px] shrink-0 rounded-2xl border p-3 flex flex-col max-h-[68vh] transition-colors ${
        isOver
          ? 'bg-[#CAA733]/10 border-[#CAA733]'
          : 'bg-[#F8F7F4] dark:bg-[#141416] border-[#E8E4DA] dark:border-white/10'
      }`}
    >
      <div className="pb-2.5 mb-2.5 border-b border-[#E8E4DA] dark:border-white/10">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold">{stage}</span>
          <span className="text-xs font-mono-num text-[#A88624] dark:text-[#CAA733] font-semibold">
            {leads.length}
          </span>
        </div>
        <div className="text-[10px] text-[#787570] font-mono-num mt-0.5">
          Est. Value: {formatPKR(totalVal)}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2.5 pr-0.5">
        {leads.map((l) => (
          <div key={l.id} className="space-y-1">
            <DraggableLeadCard lead={l} />
            {stage === 'Lost' && (
              <button
                onClick={() => moveLeadStage(l.id, 'Qualified')}
                className="w-full py-1 text-[10px] font-medium text-[#A88624] dark:text-[#CAA733] hover:underline flex items-center justify-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Reopen Lead
              </button>
            )}
          </div>
        ))}
        {leads.length === 0 && (
          <div className="py-8 text-center text-[11px] text-[#787570]">Drop opportunity here</div>
        )}
      </div>
    </div>
  );
}

export function SalesPipeline() {
  const { db, currentRole, currentUser, moveLeadStage, pushToast } = useCRM();
  const [agentFilter, setAgentFilter] = useState('All');
  const [phaseFilter, setPhaseFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [lostPrompt, setLostPrompt] = useState<{ leadId: string; reason: string } | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  const filtered = useMemo(() => {
    return db.leads.filter((l) => {
      if (l.archived) return false;
      if (currentRole === 'Sales Agent' && l.assignedAgentId !== currentUser.id) return false;
      if (agentFilter !== 'All' && l.assignedAgentId !== agentFilter) return false;
      if (phaseFilter !== 'All' && l.preferredPhase !== phaseFilter) return false;
      if (priorityFilter !== 'All' && l.priority !== priorityFilter) return false;
      if (sourceFilter !== 'All' && l.source !== sourceFilter) return false;
      return true;
    });
  }, [db.leads, currentRole, currentUser.id, agentFilter, phaseFilter, priorityFilter, sourceFilter]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const leadId = String(active.id);
    const targetStage = String(over.id) as PipelineStage;
    const lead = db.leads.find((l) => l.id === leadId);
    if (!lead || lead.stage === targetStage) return;

    if (targetStage === 'Lost') {
      setLostPrompt({ leadId, reason: '' });
      return;
    }

    const res = moveLeadStage(leadId, targetStage);
    if (!res.ok && res.error) {
      pushToast({ type: 'warning', title: 'Stage Requirement', description: res.error });
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold">Sales Pipeline</h1>
        <p className="text-xs text-[#787570] mt-0.5">
          Drag and drop opportunities across 12 stages — mandatory milestones are validated automatically
        </p>
      </div>

      {/* Pipeline Filters */}
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-3.5 flex flex-wrap items-center gap-3 text-xs">
        <select
          value={agentFilter}
          onChange={(e) => setAgentFilter(e.target.value)}
          className="px-3 py-1.5 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
        >
          <option value="All">All Advisors</option>
          {db.employees.filter((e) => e.role !== 'Managing Director').map((e) => (
            <option key={e.id} value={e.id}>{e.name}</option>
          ))}
        </select>

        <select
          value={phaseFilter}
          onChange={(e) => setPhaseFilter(e.target.value)}
          className="px-3 py-1.5 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
        >
          <option value="All">All Markets</option>
          {['DHA Phase 3', 'DHA Phase 2', 'DHA Valley', 'AGOCHS Phase 1', 'CBR Phase 1', 'Soan Garden'].map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="px-3 py-1.5 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
        >
          <option value="All">All Priorities</option>
          <option value="Hot">Hot</option>
          <option value="Warm">Warm</option>
          <option value="Cold">Cold</option>
        </select>

        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          className="px-3 py-1.5 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
        >
          <option value="All">All Sources</option>
          {['Instagram', 'WhatsApp', 'Facebook', 'Zameen.com', 'YouTube', 'Referral'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {/* Drag & Drop Board */}
      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        <div className="flex gap-4 overflow-x-auto pb-4">
          {PIPELINE_STAGES.map((stage) => (
            <StageColumn
              key={stage}
              stage={stage}
              leads={filtered.filter((l) => l.stage === stage)}
            />
          ))}
        </div>
      </DndContext>

      {/* Lost Reason Modal */}
      {lostPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55">
          <div className="w-full max-w-md bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5 space-y-4">
            <h3 className="text-sm font-bold">Reason for Marking Lead Lost</h3>
            <input
              type="text"
              value={lostPrompt.reason}
              onChange={(e) => setLostPrompt({ ...lostPrompt, reason: e.target.value })}
              placeholder="e.g., Bought elsewhere, budget mismatch, postponed..."
              className="w-full px-3 py-2 text-xs rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setLostPrompt(null)}
                className="px-3.5 py-2 text-xs rounded-xl border border-[#E8E4DA] dark:border-white/10 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (!lostPrompt.reason.trim()) return;
                  moveLeadStage(lostPrompt.leadId, 'Lost', { lostReason: lostPrompt.reason.trim() });
                  setLostPrompt(null);
                }}
                className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-[#CAA733] text-[#111111] cursor-pointer"
              >
                Confirm Lost
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
