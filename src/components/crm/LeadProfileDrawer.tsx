import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Building2,
  CalendarPlus,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Handshake,
  MessageSquare,
  PhoneCall,
  Send,
  Sparkles,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { formatKarachiDateTime, formatPKR, getISODateOffset } from '../../utils/currency';
import { matchPropertiesForLead } from '../../utils/matching';
import { maskPhoneIfRestricted } from '../../utils/permissions';

export function LeadProfileDrawer() {
  const {
    db,
    selectedLeadId,
    setSelectedLeadId,
    selectedLeadTab,
    setSelectedLeadTab,
    permissions,
    assignLead,
    updateLead,
    archiveLead,
    toggleShortlistProperty,
    sendWhatsAppMessage,
    createDeal,
    scheduleAppointment,
    setSelectedPropertyId,
    setSelectedDealId,
    setActiveNav,
    setSelectedPartyId,
    upsertParty,
    setComparePropertyIds,
    pushToast,
    currentUser,
  } = useCRM();

  const lead = useMemo(() => db.leads.find((l) => l.id === selectedLeadId) || null, [db.leads, selectedLeadId]);
  const [waDraft, setWaDraft] = useState('');
  const [visitDate, setVisitDate] = useState(getISODateOffset(1));
  const [visitTime, setVisitTime] = useState('15:00');
  const [visitPropId, setVisitPropId] = useState('PROP-003');
  const [visitAgentId, setVisitAgentId] = useState('EMP-03');
  const [noteDraft, setNoteDraft] = useState('');

  if (!lead) return null;

  const assignedAgent = db.employees.find((e) => e.id === lead.assignedAgentId);
  const matches = matchPropertiesForLead(lead, db.properties, 8);
  const shortlisted = db.properties.filter((p) => lead.shortlistedPropertyIds.includes(p.id));
  const leadCalls = db.callLogs.filter((c) => c.leadId === lead.id);
  const leadAppointments = db.appointments.filter((a) => a.leadId === lead.id);
  const leadTasks = db.tasks.filter((t) => t.leadId === lead.id);
  const leadDeals = db.deals.filter((d) => d.leadId === lead.id);
  const leadPayments = db.payments.filter((p) => p.leadId === lead.id);
  const conversation = db.conversations.find((c) => c.leadId === lead.id);
  const timeline = db.activities.filter((a) => a.entityId === lead.id);

  const tabs = [
    { id: 'overview', label: 'Overview & Requirements' },
    { id: 'matches', label: `Divine Match (${matches.length})` },
    { id: 'shortlisted', label: `Shortlisted (${shortlisted.length})` },
    { id: 'communication', label: 'WhatsApp & Calls' },
    { id: 'appointments', label: `Visits & Follow-ups (${leadAppointments.length})` },
    { id: 'transactions', label: `Deals & History (${leadDeals.length})` },
  ];

  const handleBookVisit = (e: React.FormEvent) => {
    e.preventDefault();
    const prop = db.properties.find((p) => p.id === visitPropId);
    const res = scheduleAppointment({
      leadId: lead.id,
      propertyId: visitPropId,
      agentId: visitAgentId || lead.assignedAgentId || 'EMP-03',
      type: 'Physical Property Visit',
      date: visitDate,
      time: visitTime,
      durationMinutes: 45,
      location: prop ? `${prop.phase}, Sector ${prop.sector}, Plot #${prop.plotNumber}` : lead.preferredPhase,
      status: 'Scheduled',
      notes: `Scheduled from ${lead.fullName} profile.`,
    });
    if (!res.ok && res.error) {
      pushToast({ type: 'error', title: 'Scheduling Conflict', description: res.error });
    }
  };

  const handleSaveNote = () => {
    if (!noteDraft.trim()) return;
    updateLead(lead.id, { notes: `${lead.notes}\n[${getISODateOffset(0)} · ${currentUser.name}]: ${noteDraft.trim()}` });
    setNoteDraft('');
    pushToast({ type: 'success', title: 'Note appended to customer profile' });
  };

  const handleGenerateWhatsApp = (propId: string) => {
    const prop = db.properties.find((p) => p.id === propId);
    if (!prop) return;
    const msg = `Assalam-o-Alaikum ${lead.fullName}, based on your ${lead.requiredPlotSize} requirement in ${lead.preferredPhase}${lead.preferredSector ? ` Sector ${lead.preferredSector}` : ''}, Divine Properties recommends ${prop.title} (Plot #${prop.plotNumber}, St ${prop.streetNumber}) priced at ${formatPKR(prop.askingPrice)}. Would you like us to arrange a site visit?`;
    setWaDraft(msg);
    setSelectedLeadTab('communication');
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex justify-end">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setSelectedLeadId(null)}
          className="fixed inset-0 bg-black/50"
        />
        <motion.aside
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 w-full max-w-3xl bg-white dark:bg-[#141416] border-l border-[#E8E4DA] dark:border-white/10 h-full flex flex-col shadow-2xl"
        >
          {/* Top Customer Header */}
          <div className="px-6 py-5 bg-[#111111] text-white border-b border-[#CAA733]/30 flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-[11px] text-[#CAA733]">
                <span>{lead.id}</span>
                <span>·</span>
                <span>{lead.category}</span>
                <span>·</span>
                <span>{lead.sourceDetail || lead.source}</span>
                <span>·</span>
                <span>{lead.residencyType}</span>
              </div>
              <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold text-white">{lead.fullName}</h2>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#D6D2C9]">
                <span className="font-mono-num">
                  {maskPhoneIfRestricted(lead.phone, permissions.viewSellerContact || lead.category !== 'Seller')}
                </span>
                <span>{lead.city}, {lead.country}</span>
                <span>Stage: <strong className="text-[#CAA733]">{lead.stage}</strong></span>
              </div>
            </div>
            <button
              onClick={() => setSelectedLeadId(null)}
              className="p-2 rounded-xl text-[#787570] hover:text-white hover:bg-white/10 cursor-pointer"
              aria-label="Close customer profile"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Action Strip */}
          <div className="px-6 py-3 bg-[#F8F7F4] dark:bg-white/[0.03] border-b border-[#E8E4DA] dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-[#787570]">Assigned Advisor:</span>
              <select
                value={lead.assignedAgentId}
                disabled={!permissions.assignLeads}
                onChange={(e) => assignLead(lead.id, e.target.value)}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 text-xs font-medium disabled:opacity-60"
              >
                <option value="">Unassigned</option>
                {db.employees
                  .filter((e) => e.role !== 'Managing Director')
                  .map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name}
                    </option>
                  ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {permissions.accessFinancialReports && (
                <button
                  onClick={() => {
                    const existing = db.parties.find((p) => p.linkedLeadId === lead.id);
                    if (existing) {
                      setSelectedPartyId(existing.id);
                    } else {
                      const created = upsertParty({
                        name: lead.fullName,
                        partyType: lead.category === 'Seller' || lead.category === 'Property Owner' ? 'Seller' : lead.category === 'Investor' ? 'Investor' : 'Buyer',
                        phone: lead.phone,
                        whatsapp: lead.whatsapp,
                        city: lead.city,
                        linkedLeadId: lead.id,
                        openingReceivable: 0,
                        openingPayable: 0,
                      });
                      setSelectedPartyId(created.id);
                    }
                    setSelectedLeadId(null);
                    setActiveNav('party-khata');
                  }}
                  className="px-3 py-1.5 rounded-xl border border-[#CAA733]/50 bg-[#CAA733]/10 text-[#A88624] dark:text-[#F2E7C2] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Wallet className="w-3.5 h-3.5" /> View Financial Account
                </button>
              )}
              <button
                onClick={() => setSelectedLeadTab('matches')}
                className="px-3 py-1.5 rounded-xl bg-[#CAA733] text-[#111111] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" /> Activate Divine Match
              </button>
              <button
                onClick={() => archiveLead(lead.id, !lead.archived)}
                className="px-3 py-1.5 rounded-xl border border-[#E8E4DA] dark:border-white/10 text-xs hover:bg-white dark:hover:bg-white/5 cursor-pointer"
              >
                {lead.archived ? 'Restore' : 'Archive'}
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="px-6 pt-2 border-b border-[#E8E4DA] dark:border-white/10 flex items-center gap-4 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSelectedLeadTab(tab.id)}
                className={`py-2.5 text-xs font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                  selectedLeadTab === tab.id
                    ? 'border-[#CAA733] text-[#111111] dark:text-[#F2E7C2] font-semibold'
                    : 'border-transparent text-[#787570] hover:text-[#111111] dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {selectedLeadTab === 'overview' && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10">
                    <div className="text-[11px] text-[#787570]">Maximum Budget</div>
                    <div className="text-sm font-bold font-mono-num mt-0.5 text-[#A88624] dark:text-[#CAA733]">
                      {formatPKR(lead.maxBudget)}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10">
                    <div className="text-[11px] text-[#787570]">Plot Size &amp; Type</div>
                    <div className="text-sm font-semibold mt-0.5">
                      {lead.requiredPlotSize} · {lead.propertyType}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10">
                    <div className="text-[11px] text-[#787570]">Preferred Location</div>
                    <div className="text-sm font-semibold mt-0.5">
                      {lead.preferredPhase}{lead.preferredSector ? `, Sector ${lead.preferredSector}` : ''}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10">
                    <div className="text-[11px] text-[#787570]">Purpose</div>
                    <div className="text-sm font-semibold mt-0.5">{lead.purpose}</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10">
                    <div className="text-[11px] text-[#787570]">Possession Preference</div>
                    <div className="text-sm font-semibold mt-0.5">{lead.possessionPreference}</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10">
                    <div className="text-[11px] text-[#787570]">Purchase Timeline</div>
                    <div className="text-sm font-semibold mt-0.5">{lead.timeline} ({lead.priority})</div>
                  </div>
                </div>

                {lead.residencyType === 'Overseas' && (
                  <div className="p-4 rounded-xl border border-[#CAA733]/35 bg-[#F2E7C2]/20 dark:bg-[#CAA733]/5 space-y-1 text-xs">
                    <div className="font-semibold text-[#A88624] dark:text-[#CAA733]">Overseas Client Advisory Profile</div>
                    <div>Country / TZ: {lead.city}, {lead.country} ({lead.timezone})</div>
                    <div>Preferred Callback: {lead.preferredCallbackTime} · Virtual Viewing: {lead.virtualViewingPreference ? 'Preferred' : 'Optional'}</div>
                    {lead.localRepresentative && <div>Local Representative: {lead.localRepresentative}</div>}
                  </div>
                )}

                <div>
                  <div className="text-xs font-semibold mb-2">Advisor Notes &amp; Context</div>
                  <div className="p-4 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10 text-xs whitespace-pre-line leading-relaxed">
                    {lead.notes || 'No notes recorded yet.'}
                  </div>
                  <div className="mt-2 flex gap-2">
                    <input
                      type="text"
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      placeholder="Add an advisor note..."
                      className="flex-1 px-3 py-2 text-xs rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
                    />
                    <button
                      onClick={handleSaveNote}
                      className="px-3.5 py-2 rounded-xl bg-[#111111] text-[#CAA733] text-xs font-semibold cursor-pointer"
                    >
                      Save Note
                    </button>
                  </div>
                </div>

                {/* Activity Timeline */}
                <div>
                  <div className="text-xs font-semibold mb-3">Recent Timeline</div>
                  <div className="space-y-2.5">
                    {timeline.length === 0 ? (
                      <div className="text-xs text-[#787570]">Initial profile seeded · {formatKarachiDateTime(lead.createdAt)}</div>
                    ) : (
                      timeline.map((act) => (
                        <div key={act.id} className="p-3 rounded-xl border border-[#E8E4DA] dark:border-white/10 text-xs">
                          <div className="flex items-center justify-between text-[11px] text-[#787570]">
                            <span className="font-semibold text-[#A88624] dark:text-[#CAA733]">{act.agentName}</span>
                            <span className="tabular-nums">{formatKarachiDateTime(act.timestamp)}</span>
                          </div>
                          <div className="font-semibold mt-0.5">{act.title}</div>
                          <div className="text-[#787570] mt-0.5">{act.description}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </>
            )}

            {selectedLeadTab === 'matches' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold">Divine Match Property Recommendations</h3>
                    <p className="text-xs text-[#787570]">
                      Weighted scoring against {lead.fullName}&apos;s PKR {formatPKR(lead.maxBudget).replace('PKR ', '')} budget &amp; {lead.preferredPhase} preference
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      const top3 = matches.slice(0, 3).map((m) => m.property.id);
                      setComparePropertyIds(top3);
                      setSelectedLeadId(null);
                      setActiveNav('comparisons');
                    }}
                    className="px-3 py-1.5 rounded-xl border border-[#CAA733] text-xs font-semibold text-[#A88624] dark:text-[#CAA733] cursor-pointer"
                  >
                    Compare Top 3
                  </button>
                </div>

                {matches.map((m) => {
                  const isShortlisted = lead.shortlistedPropertyIds.includes(m.property.id);
                  return (
                    <div
                      key={m.property.id}
                      className="p-4 rounded-2xl border border-[#E8E4DA] dark:border-white/10 bg-[#F8F7F4] dark:bg-white/[0.03] space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 text-[11px] text-[#787570]">
                            <span className="font-mono-num">{m.property.id}</span>
                            <span>·</span>
                            <span>{m.property.phase} Sector {m.property.sector}</span>
                            <span>·</span>
                            <span>Plot #{m.property.plotNumber}</span>
                          </div>
                          <button
                            onClick={() => {
                              setSelectedPropertyId(m.property.id);
                            }}
                            className="text-sm font-bold hover:text-[#A88624] dark:hover:text-[#CAA733] text-left cursor-pointer mt-0.5"
                          >
                            {m.property.title}
                          </button>
                          <div className="text-sm font-bold font-mono-num text-[#A88624] dark:text-[#CAA733] mt-1">
                            {formatPKR(m.property.askingPrice)}
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="text-lg font-extrabold font-mono-num text-[#111111] dark:text-[#F2E7C2]">
                            {m.score}% MATCH
                          </div>
                          <div className="text-[11px] font-semibold text-[#A88624] dark:text-[#CAA733]">{m.badge}</div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                        {m.criteria.map((c) => (
                          <span
                            key={c.label}
                            className={`inline-flex items-center gap-1 ${
                              c.met
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : c.compromise
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-[#787570]'
                            }`}
                          >
                            {c.met ? <Check className="w-3.5 h-3.5" /> : <span>•</span>}
                            {c.label}
                          </span>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          onClick={() => toggleShortlistProperty(lead.id, m.property.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer ${
                            isShortlisted
                              ? 'bg-[#111111] text-[#CAA733] border-[#111111]'
                              : 'bg-white dark:bg-[#1E1E22] border-[#E8E4DA] dark:border-white/10'
                          }`}
                        >
                          {isShortlisted ? 'Shortlisted' : 'Shortlist'}
                        </button>
                        <button
                          onClick={() => handleGenerateWhatsApp(m.property.id)}
                          className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5 text-[#CAA733]" /> WhatsApp Pitch
                        </button>
                        <button
                          onClick={() => {
                            setVisitPropId(m.property.id);
                            setSelectedLeadTab('appointments');
                          }}
                          className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                        >
                          <CalendarPlus className="w-3.5 h-3.5 text-[#CAA733]" /> Schedule Visit
                        </button>
                        <button
                          onClick={() => {
                            const res = createDeal({ leadId: lead.id, propertyId: m.property.id });
                            if (res.ok && res.deal) {
                              setSelectedDealId(res.deal.id);
                              setSelectedLeadId(null);
                              setActiveNav('deals');
                            } else if (res.error) {
                              pushToast({ type: 'error', title: res.error });
                            }
                          }}
                          className="px-3 py-1.5 rounded-xl bg-[#CAA733] text-[#111111] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Handshake className="w-3.5 h-3.5" /> Start Negotiation
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {selectedLeadTab === 'shortlisted' && (
              <div className="space-y-3">
                {shortlisted.length === 0 ? (
                  <div className="text-xs text-[#787570] py-8 text-center">
                    No properties shortlisted yet. Use Divine Match to shortlist options.
                  </div>
                ) : (
                  shortlisted.map((p) => (
                    <div
                      key={p.id}
                      className="p-4 rounded-xl border border-[#E8E4DA] dark:border-white/10 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-xs font-semibold">{p.title}</div>
                        <div className="text-[11px] text-[#787570]">
                          {p.phase} Sector {p.sector} · Plot #{p.plotNumber} · {p.status}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold font-mono-num">{formatPKR(p.askingPrice)}</span>
                        <button
                          onClick={() => toggleShortlistProperty(lead.id, p.id)}
                          className="text-xs text-rose-600 hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {selectedLeadTab === 'communication' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-sm font-semibold mb-2">Simulated WhatsApp Conversation History</h3>
                  <div className="p-4 rounded-2xl bg-[#F8F7F4] dark:bg-white/[0.03] border border-[#E8E4DA] dark:border-white/10 space-y-2.5 max-h-64 overflow-y-auto">
                    {(!conversation || conversation.messages.length === 0) ? (
                      <div className="text-xs text-[#787570]">No WhatsApp messages logged yet.</div>
                    ) : (
                      conversation.messages.map((msg) => (
                        <div
                          key={msg.id}
                          className={`p-3 rounded-xl text-xs max-w-[85%] ${
                            msg.sender === 'Agent'
                              ? 'ml-auto bg-[#111111] text-white'
                              : 'bg-white dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10'
                          }`}
                        >
                          <div className="text-[10px] opacity-70 mb-1">
                            {msg.sender === 'Agent' ? assignedAgent?.name || 'Divine Advisor' : lead.fullName} · {formatKarachiDateTime(msg.timestamp)}
                          </div>
                          <div>{msg.text}</div>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="mt-3 flex gap-2">
                    <textarea
                      rows={2}
                      value={waDraft}
                      onChange={(e) => setWaDraft(e.target.value)}
                      placeholder="Write or paste WhatsApp message (Simulated Demo)..."
                      className="flex-1 px-3 py-2 text-xs rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
                    />
                    <div className="flex flex-col gap-1.5">
                      <button
                        onClick={() => {
                          if (!waDraft.trim()) return;
                          sendWhatsAppMessage(lead.id, waDraft.trim());
                          setWaDraft('');
                        }}
                        className="px-3.5 py-2 rounded-xl bg-[#CAA733] text-[#111111] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" /> Log Send
                      </button>
                      <button
                        onClick={() => {
                          if (!waDraft.trim()) return;
                          navigator.clipboard?.writeText(waDraft);
                          pushToast({ type: 'info', title: 'Copied to clipboard' });
                        }}
                        className="px-3 py-1.5 rounded-xl border border-[#E8E4DA] dark:border-white/10 text-[11px] flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" /> Copy
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-semibold mb-2">Call Logs ({leadCalls.length})</h3>
                  <div className="space-y-2">
                    {leadCalls.slice(0, 6).map((c) => (
                      <div key={c.id} className="p-3 rounded-xl border border-[#E8E4DA] dark:border-white/10 text-xs flex items-start justify-between">
                        <div>
                          <div className="font-semibold flex items-center gap-2">
                            <PhoneCall className="w-3.5 h-3.5 text-[#CAA733]" /> {c.outcome}
                          </div>
                          <div className="text-[#787570] mt-0.5">{c.notes}</div>
                        </div>
                        <span className="text-[11px] text-[#787570] tabular-nums">{formatKarachiDateTime(c.timestamp)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {selectedLeadTab === 'appointments' && (
              <div className="space-y-5">
                <form
                  onSubmit={handleBookVisit}
                  className="p-4 rounded-2xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10 space-y-3"
                >
                  <div className="text-xs font-semibold">Book Site Visit / Meeting</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <select
                      value={visitPropId}
                      onChange={(e) => setVisitPropId(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-white dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
                    >
                      {db.properties.slice(0, 20).map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.id} · {p.title}
                        </option>
                      ))}
                    </select>
                    <select
                      value={visitAgentId}
                      onChange={(e) => setVisitAgentId(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-white dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
                    >
                      {db.employees
                        .filter((e) => e.role !== 'Managing Director')
                        .map((e) => (
                          <option key={e.id} value={e.id}>
                            {e.name}
                          </option>
                        ))}
                    </select>
                    <input
                      type="date"
                      value={visitDate}
                      onChange={(e) => setVisitDate(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-white dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
                    />
                    <input
                      type="time"
                      value={visitTime}
                      onChange={(e) => setVisitTime(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-white dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#CAA733] text-[#111111] text-xs font-semibold cursor-pointer"
                  >
                    Confirm Site Visit
                  </button>
                </form>

                <div className="space-y-2">
                  {leadAppointments.map((a) => (
                    <div key={a.id} className="p-3 rounded-xl border border-[#E8E4DA] dark:border-white/10 text-xs flex items-center justify-between">
                      <div>
                        <div className="font-semibold">{a.type} · {a.location}</div>
                        <div className="text-[#787570]">{a.date} at {a.time} · Status: {a.status}</div>
                      </div>
                      <button
                        onClick={() => {
                          setSelectedLeadId(null);
                          setActiveNav('site-visits');
                        }}
                        className="text-xs text-[#A88624] dark:text-[#CAA733] hover:underline cursor-pointer"
                      >
                        Manage
                      </button>
                    </div>
                  ))}
                  {leadTasks.map((t) => (
                    <div key={t.id} className="p-3 rounded-xl border border-[#E8E4DA] dark:border-white/10 text-xs flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#CAA733]" />
                        <span>{t.title}</span>
                      </div>
                      <span className="text-[11px] text-[#787570]">{t.dueDate} · {t.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedLeadTab === 'transactions' && (
              <div className="space-y-4">
                {leadDeals.length === 0 ? (
                  <div className="text-xs text-[#787570] py-6 text-center">No deals or negotiations yet.</div>
                ) : (
                  leadDeals.map((d) => {
                    const prop = db.properties.find((p) => p.id === d.propertyId);
                    return (
                      <div key={d.id} className="p-4 rounded-xl border border-[#E8E4DA] dark:border-white/10 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="text-xs font-bold">{d.id} · {prop?.title}</div>
                          <span className="text-xs font-semibold text-[#A88624] dark:text-[#CAA733]">{d.stage}</span>
                        </div>
                        <div className="text-xs text-[#787570]">
                          Final Agreed: <strong className="text-[#111111] dark:text-white font-mono-num">{formatPKR(d.finalAgreedPrice)}</strong> · Remaining: <strong className="font-mono-num">{formatPKR(d.remainingBalance)}</strong>
                        </div>
                        <button
                          onClick={() => {
                            setSelectedDealId(d.id);
                            setSelectedLeadId(null);
                            setActiveNav('deals');
                          }}
                          className="text-xs font-semibold text-[#A88624] dark:text-[#CAA733] hover:underline cursor-pointer"
                        >
                          Open in Deal Room →
                        </button>
                      </div>
                    );
                  })
                )}

                {leadPayments.length > 0 && (
                  <div>
                    <div className="text-xs font-semibold mb-2">Payments ({leadPayments.length})</div>
                    {leadPayments.map((p) => (
                      <div key={p.id} className="p-3 rounded-xl border border-[#E8E4DA] dark:border-white/10 text-xs flex justify-between mb-2">
                        <span>{p.type} · {p.referenceNo}</span>
                        <span className="font-mono-num font-bold">{formatPKR(p.amount)} ({p.status})</span>
                      </div>
                    ))}
                  </div>
                )}

                {db.documents.filter((doc) => doc.leadId === lead.id).length > 0 && (
                  <div>
                    <div className="text-xs font-semibold mb-2">Documents</div>
                    {db.documents
                      .filter((doc) => doc.leadId === lead.id)
                      .map((doc) => (
                        <div key={doc.id} className="p-3 rounded-xl border border-[#E8E4DA] dark:border-white/10 text-xs flex items-center gap-2">
                          <FileText className="w-3.5 h-3.5 text-[#CAA733]" />
                          <span>{doc.title}</span>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </motion.aside>
      </div>
    </AnimatePresence>
  );
}
