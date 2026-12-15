import React, { useMemo, useState } from 'react';
import { CalendarCheck, CheckCircle2, Copy, Plus, XCircle } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { AppointmentType } from '../../types/crm';
import { getISODateOffset } from '../../utils/currency';

export function SiteVisitsCalendar() {
  const {
    db,
    currentRole,
    currentUser,
    scheduleAppointment,
    updateAppointmentStatus,
    rescheduleAppointment,
    setSelectedLeadId,
    pushToast,
  } = useCRM();

  const [viewMode, setViewMode] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [selectedDate, setSelectedDate] = useState(getISODateOffset(0));
  const [showBookModal, setShowBookModal] = useState(false);
  const [completeModalId, setCompleteModalId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [interestLevel, setInterestLevel] = useState<'High' | 'Medium' | 'Low'>('High');
  const [nextAction, setNextAction] = useState('Prepare formal negotiation offer');

  const [bookForm, setBookForm] = useState({
    leadId: 'LEAD-SARA',
    propertyId: 'PROP-003',
    agentId: 'EMP-03',
    type: 'Physical Property Visit' as AppointmentType,
    date: getISODateOffset(1),
    time: '15:00',
    notes: '',
  });

  const visibleAppointments = useMemo(() => {
    const base =
      currentRole === 'Sales Agent'
        ? db.appointments.filter((a) => a.agentId === currentUser.id)
        : db.appointments;

    if (viewMode === 'daily') {
      return base.filter((a) => a.date === selectedDate);
    }
    if (viewMode === 'weekly') {
      const end = getISODateOffset(7);
      const start = getISODateOffset(-3);
      return base.filter((a) => a.date >= start && a.date <= end);
    }
    return base;
  }, [db.appointments, currentRole, currentUser.id, viewMode, selectedDate]);

  const handleBook = (e: React.FormEvent) => {
    e.preventDefault();
    const prop = db.properties.find((p) => p.id === bookForm.propertyId);
    const res = scheduleAppointment({
      leadId: bookForm.leadId,
      propertyId: bookForm.propertyId,
      agentId: bookForm.agentId,
      type: bookForm.type,
      date: bookForm.date,
      time: bookForm.time,
      durationMinutes: 45,
      location: prop ? `${prop.phase}, Sector ${prop.sector}, Plot #${prop.plotNumber}` : 'DHA Islamabad',
      status: 'Scheduled',
      notes: bookForm.notes || 'Scheduled via Site Visits Calendar',
    });
    if (!res.ok && res.error) {
      pushToast({ type: 'error', title: 'Overlapping Appointment Prevented', description: res.error });
      return;
    }
    setShowBookModal(false);
  };

  const handleCompleteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!completeModalId) return;
    updateAppointmentStatus(completeModalId, 'Completed', {
      feedback: feedback || 'Customer visited plot and expressed strong interest.',
      interestLevel,
      nextAction,
    });
    setCompleteModalId(null);
    setFeedback('');
  };

  const copyWhatsAppConfirm = (apptId: string) => {
    const appt = db.appointments.find((a) => a.id === apptId);
    if (!appt) return;
    const lead = db.leads.find((l) => l.id === appt.leadId);
    const prop = db.properties.find((p) => p.id === appt.propertyId);
    const agent = db.employees.find((e) => e.id === appt.agentId);
    const msg = `Assalam-o-Alaikum ${lead?.fullName || ''}, your ${appt.type} with Divine Properties is confirmed for ${appt.date} at ${appt.time} for ${prop?.title || appt.location}. Advisor ${agent?.name || ''} will meet you on site.`;
    navigator.clipboard?.writeText(msg);
    pushToast({ type: 'success', title: 'WhatsApp confirmation copied' });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Site Visits &amp; Appointments</h1>
          <p className="text-xs text-[#787570] mt-0.5">
            Automatic agent overlap conflict prevention · Post-visit feedback updates pipeline stage directly
          </p>
        </div>

        <button
          onClick={() => setShowBookModal(true)}
          className="px-4 py-2 rounded-xl bg-[#CAA733] text-[#111111] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Schedule Appointment
        </button>
      </div>

      {/* View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-xl">
          {(['daily', 'weekly', 'monthly'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setViewMode(m)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                viewMode === m
                  ? 'bg-[#111111] text-[#CAA733] dark:bg-[#CAA733] dark:text-[#111111]'
                  : 'text-[#787570]'
              }`}
            >
              {m} View
            </button>
          ))}
        </div>

        {viewMode === 'daily' && (
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10"
          />
        )}
      </div>

      {/* Appointments List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visibleAppointments.map((appt) => {
          const lead = db.leads.find((l) => l.id === appt.leadId);
          const prop = db.properties.find((p) => p.id === appt.propertyId);
          const agent = db.employees.find((e) => e.id === appt.agentId);

          return (
            <div
              key={appt.id}
              className="p-4 rounded-2xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 space-y-3"
            >
              <div className="flex items-center justify-between text-[11px] text-[#787570]">
                <span className="font-mono-num font-semibold text-[#111111] dark:text-white">
                  {appt.date} · {appt.time} PKT
                </span>
                <span
                  className={`font-semibold ${
                    appt.status === 'Completed'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : appt.status === 'Cancelled'
                      ? 'text-rose-600'
                      : 'text-[#A88624] dark:text-[#CAA733]'
                  }`}
                >
                  {appt.status}
                </span>
              </div>

              <div>
                <div className="text-xs text-[#787570]">{appt.type}</div>
                <button
                  onClick={() => lead && setSelectedLeadId(lead.id)}
                  className="text-sm font-bold hover:text-[#A88624] cursor-pointer mt-0.5"
                >
                  {lead?.fullName || appt.leadId}
                </button>
                <div className="text-xs text-[#787570] mt-0.5">
                  {prop ? `${prop.title} (Plot #${prop.plotNumber})` : appt.location}
                </div>
                <div className="text-[11px] text-[#787570] mt-1">
                  Advisor: <strong className="text-[#111111] dark:text-[#F4F2EC]">{agent?.name}</strong>
                </div>
              </div>

              {appt.feedback && (
                <div className="p-2.5 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] text-xs">
                  <strong>Feedback ({appt.interestLevel}):</strong> {appt.feedback}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E8E4DA] dark:border-white/5 text-[11px]">
                {appt.status === 'Scheduled' && (
                  <button
                    onClick={() => updateAppointmentStatus(appt.id, 'Confirmed')}
                    className="px-2.5 py-1 rounded-lg bg-[#CAA733]/20 text-[#A88624] dark:text-[#CAA733] font-semibold cursor-pointer"
                  >
                    Confirm
                  </button>
                )}
                {(appt.status === 'Scheduled' || appt.status === 'Confirmed' || appt.status === 'Rescheduled') && (
                  <>
                    <button
                      onClick={() => setCompleteModalId(appt.id)}
                      className="px-2.5 py-1 rounded-lg bg-[#111111] text-[#CAA733] font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3 h-3" /> Complete &amp; Log Feedback
                    </button>
                    <button
                      onClick={() => {
                        const res = rescheduleAppointment(appt.id, getISODateOffset(2), '16:30');
                        if (!res.ok && res.error) pushToast({ type: 'error', title: res.error });
                      }}
                      className="px-2.5 py-1 rounded-lg border border-[#E8E4DA] dark:border-white/10 cursor-pointer"
                    >
                      Reschedule (+2d)
                    </button>
                    <button
                      onClick={() => updateAppointmentStatus(appt.id, 'Cancelled')}
                      className="px-2.5 py-1 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 flex items-center gap-1 cursor-pointer"
                    >
                      <XCircle className="w-3 h-3" /> Cancel
                    </button>
                  </>
                )}
                <button
                  onClick={() => copyWhatsAppConfirm(appt.id)}
                  className="ml-auto px-2.5 py-1 rounded-lg border border-[#E8E4DA] dark:border-white/10 flex items-center gap-1 cursor-pointer"
                >
                  <Copy className="w-3 h-3" /> Copy WhatsApp
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Book Appointment Modal */}
      {showBookModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55">
          <form
            onSubmit={handleBook}
            className="w-full max-w-md bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-6 space-y-4"
          >
            <h2 className="text-base font-bold flex items-center gap-2">
              <CalendarCheck className="w-4 h-4 text-[#CAA733]" /> Book Appointment
            </h2>
            <div className="space-y-3 text-xs">
              <select
                value={bookForm.leadId}
                onChange={(e) => setBookForm({ ...bookForm, leadId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              >
                {db.leads.slice(0, 40).map((l) => (
                  <option key={l.id} value={l.id}>{l.fullName} ({l.preferredPhase})</option>
                ))}
              </select>
              <select
                value={bookForm.propertyId}
                onChange={(e) => setBookForm({ ...bookForm, propertyId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              >
                {db.properties.filter((p) => p.status !== 'Sold').slice(0, 40).map((p) => (
                  <option key={p.id} value={p.id}>{p.id} · {p.title}</option>
                ))}
              </select>
              <select
                value={bookForm.agentId}
                onChange={(e) => setBookForm({ ...bookForm, agentId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              >
                {db.employees.filter((e) => e.role !== 'Managing Director').map((e) => (
                  <option key={e.id} value={e.id}>{e.name}</option>
                ))}
              </select>
              <select
                value={bookForm.type}
                onChange={(e) => setBookForm({ ...bookForm, type: e.target.value as AppointmentType })}
                className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              >
                {['Physical Property Visit', 'Virtual Property Tour', 'Office Meeting', 'Investment Consultation', 'Seller Meeting', 'Transfer Appointment'].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={bookForm.date}
                  onChange={(e) => setBookForm({ ...bookForm, date: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
                />
                <input
                  type="time"
                  value={bookForm.time}
                  onChange={(e) => setBookForm({ ...bookForm, time: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Visit notes..."
                value={bookForm.notes}
                onChange={(e) => setBookForm({ ...bookForm, notes: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowBookModal(false)} className="px-4 py-2 text-xs rounded-xl border border-[#E8E4DA] dark:border-white/10 cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 text-xs font-semibold rounded-xl bg-[#CAA733] text-[#111111] cursor-pointer">
                Confirm Booking
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Complete Visit Feedback Modal */}
      {completeModalId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55">
          <form
            onSubmit={handleCompleteSubmit}
            className="w-full max-w-md bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-6 space-y-4"
          >
            <h2 className="text-base font-bold">Complete Visit &amp; Record Customer Feedback</h2>
            <div className="space-y-3 text-xs">
              <select
                value={interestLevel}
                onChange={(e) => setInterestLevel(e.target.value as 'High' | 'Medium' | 'Low')}
                className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              >
                <option value="High">High Interest (Ready to Offer)</option>
                <option value="Medium">Medium Interest</option>
                <option value="Low">Low Interest</option>
              </select>
              <textarea
                rows={3}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Customer observations, street feedback, negotiation cues..."
                className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              />
              <input
                value={nextAction}
                onChange={(e) => setNextAction(e.target.value)}
                placeholder="Next action"
                className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCompleteModalId(null)} className="px-4 py-2 text-xs rounded-xl border border-[#E8E4DA] dark:border-white/10 cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 text-xs font-semibold rounded-xl bg-[#CAA733] text-[#111111] cursor-pointer">
                Mark Completed
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
