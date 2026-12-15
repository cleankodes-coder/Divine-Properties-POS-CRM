import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { CallOutcome, LeadCategory, LeadSource, PropertyCategory } from '../../types/crm';
import { getISODateOffset } from '../../utils/currency';

export function QuickAddModal() {
  const {
    db,
    quickAddType,
    setQuickAddType,
    addLead,
    addProperty,
    scheduleAppointment,
    logCall,
    currentUser,
    pushToast,
    setSelectedLeadId,
    setSelectedPropertyId,
  } = useCRM();

  const [leadName, setLeadName] = useState('');
  const [leadPhone, setLeadPhone] = useState('+92 300 ');
  const [leadBudget, setLeadBudget] = useState(9_500_000);
  const [leadPhase, setLeadPhase] = useState('DHA Phase 3');

  const [propTitle, setPropTitle] = useState('');
  const [propPlot, setPropPlot] = useState('');
  const [propSector, setPropSector] = useState('L');
  const [propPrice, setPropPrice] = useState(9_500_000);

  const [apptLead, setApptLead] = useState('LEAD-SARA');
  const [apptProp, setApptProp] = useState('PROP-003');
  const [apptDate, setApptDate] = useState(getISODateOffset(1));
  const [apptTime, setApptTime] = useState('16:00');

  const [callLead, setCallLead] = useState('LEAD-SARA');
  const [callOutcome, setCallOutcome] = useState<CallOutcome>('Connected');
  const [callNotes, setCallNotes] = useState('');

  if (!quickAddType) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (quickAddType === 'lead') {
      const res = addLead({
        fullName: leadName.trim(),
        phone: leadPhone.trim(),
        whatsapp: leadPhone.trim(),
        email: 'client@example.pk',
        city: 'Islamabad',
        country: 'Pakistan',
        residencyType: 'Local',
        category: 'Buyer' as LeadCategory,
        source: 'Phone Enquiry' as LeadSource,
        preferredArea: 'DHA Islamabad',
        preferredPhase: leadPhase,
        preferredSector: 'L',
        minBudget: Math.round(leadBudget * 0.8),
        maxBudget: Number(leadBudget),
        requiredPlotSize: '10 Marla',
        propertyType: 'Residential Plot' as PropertyCategory,
        purpose: 'Investment',
        possessionPreference: 'Flexible',
        timeline: 'Immediate',
        priority: 'Hot',
        assignedAgentId: '',
        lastContact: new Date().toISOString(),
        nextFollowUp: getISODateOffset(1),
        stage: 'New Enquiry',
        status: 'Active',
        notes: 'Created via Quick Add.',
        shortlistedPropertyIds: [],
        sharedPropertyIds: [],
        archived: false,
      });
      if (!res.ok && res.error) {
        pushToast({ type: 'error', title: res.error });
        return;
      }
      setQuickAddType(null);
      if (res.lead) setSelectedLeadId(res.lead.id);
    } else if (quickAddType === 'property') {
      const res = addProperty({
        title: propTitle || `10 Marla Residential Plot — Sector ${propSector}`,
        category: 'Residential Plot',
        purpose: 'Sale',
        description: 'Added via Quick Add.',
        listingDate: getISODateOffset(0),
        assignedAgentId: currentUser.id,
        status: 'Available',
        city: 'Islamabad',
        society: 'DHA Islamabad',
        phase: 'DHA Phase 3',
        sector: propSector,
        block: 'Block A',
        streetNumber: '10',
        plotNumber: propPlot || String(Math.floor(800 + Math.random() * 199)),
        mapCoords: { x: 320, y: 260 },
        landmarks: `Sector ${propSector} Main Road`,
        areaMarla: 10,
        areaKanal: 0.5,
        sqYards: 250,
        streetWidth: '40 ft',
        corner: false,
        parkFacing: false,
        mainBoulevard: false,
        heighted: false,
        possessionStatus: 'Developing',
        developmentStatus: 'Developed',
        ballotingStatus: 'Balloted',
        transferAvailable: true,
        outstandingDues: 0,
        askingPrice: Number(propPrice),
        ownerExpectedPrice: Number(propPrice),
        minAcceptablePrice: Math.round(Number(propPrice) * 0.95),
        negotiableAmount: Math.round(Number(propPrice) * 0.05),
        priceHistory: [{ date: getISODateOffset(0), price: Number(propPrice), note: 'Quick Add', changedBy: currentUser.name }],
        commissionArrangement: '1% Standard',
        paymentTerms: 'Token + 30 Days',
        ownerId: 'OWN-QUICK',
        ownerName: 'Verified Owner',
        ownerPhone: '+92 300 5551234',
        ownershipNotes: 'Demo listing',
        verificationStatus: 'Verified',
        documents: ['Sample Allotment Letter'],
        hasVideoWalkthrough: false,
        hasDroneFootage: false,
        archived: false,
      });
      if (!res.ok && res.error) {
        pushToast({ type: 'error', title: res.error });
        return;
      }
      setQuickAddType(null);
      if (res.property) setSelectedPropertyId(res.property.id);
    } else if (quickAddType === 'appointment') {
      const prop = db.properties.find((p) => p.id === apptProp);
      const res = scheduleAppointment({
        leadId: apptLead,
        propertyId: apptProp,
        agentId: currentUser.role === 'Managing Director' ? 'EMP-03' : currentUser.id,
        type: 'Physical Property Visit',
        date: apptDate,
        time: apptTime,
        durationMinutes: 45,
        location: prop ? `${prop.phase}, Sector ${prop.sector}` : 'DHA Islamabad',
        status: 'Scheduled',
        notes: 'Booked via Quick Add',
      });
      if (!res.ok && res.error) {
        pushToast({ type: 'error', title: res.error });
        return;
      }
      setQuickAddType(null);
    } else if (quickAddType === 'call') {
      logCall({
        leadId: callLead,
        agentId: currentUser.id,
        durationSeconds: 160,
        outcome: callOutcome,
        notes: callNotes || `Quick call outcome: ${callOutcome}`,
        nextAction: 'Follow up on property preferences',
        nextFollowUpDate: getISODateOffset(1),
      });
      setQuickAddType(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-6 space-y-4 text-xs"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold capitalize">Quick Add: {quickAddType}</h3>
          <button type="button" onClick={() => setQuickAddType(null)} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {quickAddType === 'lead' && (
          <div className="space-y-3">
            <input required placeholder="Customer Name" value={leadName} onChange={(e) => setLeadName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10" />
            <input required placeholder="Phone Number" value={leadPhone} onChange={(e) => setLeadPhone(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10" />
            <select value={leadPhase} onChange={(e) => setLeadPhase(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10">
              {['DHA Phase 3', 'DHA Phase 2', 'DHA Valley', 'AGOCHS Phase 1', 'CBR Phase 1', 'Soan Garden'].map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
            <input type="number" value={leadBudget} onChange={(e) => setLeadBudget(Number(e.target.value))} placeholder="Max Budget (PKR)" className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10" />
          </div>
        )}

        {quickAddType === 'property' && (
          <div className="space-y-3">
            <input placeholder="Title" value={propTitle} onChange={(e) => setPropTitle(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10" />
            <div className="grid grid-cols-2 gap-2">
              <input placeholder="Sector (e.g. L)" value={propSector} onChange={(e) => setPropSector(e.target.value)} className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10" />
              <input required placeholder="Plot Number *" value={propPlot} onChange={(e) => setPropPlot(e.target.value)} className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10" />
            </div>
            <input type="number" value={propPrice} onChange={(e) => setPropPrice(Number(e.target.value))} placeholder="Asking Price (PKR)" className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10" />
          </div>
        )}

        {quickAddType === 'appointment' && (
          <div className="space-y-3">
            <select value={apptLead} onChange={(e) => setApptLead(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10">
              {db.leads.slice(0, 30).map((l) => <option key={l.id} value={l.id}>{l.fullName}</option>)}
            </select>
            <select value={apptProp} onChange={(e) => setApptProp(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10">
              {db.properties.filter((p) => p.status !== 'Sold').slice(0, 30).map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={apptDate} onChange={(e) => setApptDate(e.target.value)} className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10" />
              <input type="time" value={apptTime} onChange={(e) => setApptTime(e.target.value)} className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10" />
            </div>
          </div>
        )}

        {quickAddType === 'call' && (
          <div className="space-y-3">
            <select value={callLead} onChange={(e) => setCallLead(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10">
              {db.leads.slice(0, 30).map((l) => <option key={l.id} value={l.id}>{l.fullName}</option>)}
            </select>
            <select value={callOutcome} onChange={(e) => setCallOutcome(e.target.value as CallOutcome)} className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10">
              {['Connected', 'Interested', 'Callback Requested', 'Meeting Booked', 'Busy', 'No Answer', 'Do Not Contact'].map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
            <textarea rows={2} placeholder="Call notes..." value={callNotes} onChange={(e) => setCallNotes(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10" />
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={() => setQuickAddType(null)} className="px-4 py-2 rounded-xl border border-[#E8E4DA] dark:border-white/10 cursor-pointer">
            Cancel
          </button>
          <button type="submit" className="px-4 py-2 rounded-xl bg-[#CAA733] text-[#111111] font-semibold cursor-pointer">
            Save
          </button>
        </div>
      </form>
    </div>
  );
}
