import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Copy, Megaphone, MessageSquare, Send, Workflow } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { formatExactPKR, formatKarachiDateTime, formatPKR } from '../../utils/currency';

export function MarketingAnalyticsView() {
  const { db, setSelectedLeadId } = useCRM();
  const creativeA = db.campaigns.find((c) => c.creativeVariant === 'Creative A');
  const creativeB = db.campaigns.find((c) => c.creativeVariant === 'Creative B');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold flex items-center gap-2">
          <Megaphone className="w-5 h-5 text-[#CAA733]" /> Marketing &amp; Creative Analytics
        </h1>
        <p className="text-xs text-[#787570] mt-0.5">
          Attribution linking Instagram, Facebook, YouTube, Zameen.com &amp; WhatsApp campaigns directly to site visits and commission
        </p>
      </div>

      {/* Creative A vs Creative B Comparison */}
      {creativeA && creativeB && (
        <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold">Creative A/B Performance Comparison — DHA Phase 3</h2>
              <p className="text-xs text-[#787570]">Enquiry quality, site visits, and closed transaction attribution</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[creativeA, creativeB].map((c, idx) => (
              <div
                key={c.id}
                className={`p-4 rounded-xl border space-y-3 ${
                  idx === 0
                    ? 'bg-[#111111] text-white border-[#CAA733]/50'
                    : 'bg-[#F8F7F4] dark:bg-white/[0.04] border-[#E8E4DA] dark:border-white/10'
                }`}
              >
                <div className="text-[11px] font-bold tracking-wider uppercase text-[#CAA733]">
                  {c.creativeVariant} · {c.channel}
                </div>
                <div className="text-base font-bold">{c.creativeTitle}</div>
                <div className={`text-xs ${idx === 0 ? 'text-[#D6D2C9]' : 'text-[#787570]'}`}>{c.creativeSubtitle}</div>
                <div className="grid grid-cols-4 gap-2 pt-2 border-t border-current/10 text-xs">
                  <div>
                    <div className="opacity-70 text-[10px]">Enquiries</div>
                    <div className="font-mono-num font-bold">{c.enquiries}</div>
                  </div>
                  <div>
                    <div className="opacity-70 text-[10px]">Qualified</div>
                    <div className="font-mono-num font-bold">{c.qualifiedCount}</div>
                  </div>
                  <div>
                    <div className="opacity-70 text-[10px]">Site Visits</div>
                    <div className="font-mono-num font-bold text-[#CAA733]">{c.siteVisits}</div>
                  </div>
                  <div>
                    <div className="opacity-70 text-[10px]">Closed Deals</div>
                    <div className="font-mono-num font-bold">{c.convertedDeals}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Interactive Attribution Journey */}
          <div className="p-4 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.03] border border-[#E8E4DA] dark:border-white/10">
            <div className="text-xs font-bold mb-2">Live Attribution Journey Example</div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold">Instagram Reel (Creative A)</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#CAA733]" />
              <button
                onClick={() => setSelectedLeadId('LEAD-SARA')}
                className="font-semibold text-[#A88624] dark:text-[#CAA733] hover:underline cursor-pointer"
              >
                Sara Malik Enquiry (PKR 95 Lakh)
              </button>
              <ArrowRight className="w-3.5 h-3.5 text-[#CAA733]" />
              <span>Divine Match (PROP-003 · PKR 92 Lakh)</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#CAA733]" />
              <span>Site Visit &amp; Deal Room</span>
            </div>
          </div>
        </div>
      )}

      {/* All 15 Campaigns Table */}
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E8E4DA] dark:border-white/10 text-[11px] text-[#787570] uppercase bg-[#F8F7F4]/60 dark:bg-white/[0.02]">
                <th className="py-3 px-4">Campaign &amp; Channel</th>
                <th className="py-3 px-4 text-right">Spend</th>
                <th className="py-3 px-4 text-right">Views</th>
                <th className="py-3 px-4 text-right">Enquiries</th>
                <th className="py-3 px-4 text-right">CPL</th>
                <th className="py-3 px-4 text-right">Site Visits</th>
                <th className="py-3 px-4 text-right">Deals</th>
                <th className="py-3 px-4 text-right">Attributed Comm.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E4DA] dark:divide-white/5">
              {db.campaigns.map((c) => {
                const cpl = c.enquiries > 0 ? Math.round(c.spend / c.enquiries) : 0;
                return (
                  <tr key={c.id} className="hover:bg-[#F8F7F4] dark:hover:bg-white/[0.02]">
                    <td className="py-3 px-4">
                      <div className="font-semibold">{c.name}</div>
                      <div className="text-[11px] text-[#787570]">{c.channel} · {c.creativeVariant}</div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num">{formatExactPKR(c.spend)}</td>
                    <td className="py-3 px-4 text-right font-mono-num">{c.views.toLocaleString('en-PK')}</td>
                    <td className="py-3 px-4 text-right font-mono-num">{c.enquiries}</td>
                    <td className="py-3 px-4 text-right font-mono-num">{formatExactPKR(cpl)}</td>
                    <td className="py-3 px-4 text-right font-mono-num">{c.siteVisits}</td>
                    <td className="py-3 px-4 text-right font-mono-num font-bold">{c.convertedDeals}</td>
                    <td className="py-3 px-4 text-right font-mono-num font-bold text-[#A88624] dark:text-[#CAA733]">
                      {formatPKR(c.attributedCommission)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function CommunicationCentreView() {
  const { db, sendWhatsAppMessage, updateTemplate, pushToast } = useCRM();
  const [selectedLeadId, setSelectedLeadId] = useState('LEAD-SARA');
  const [draft, setDraft] = useState('');
  const [selectedTplId, setSelectedTplId] = useState(db.templates[3]?.id || db.templates[0]?.id);

  const lead = db.leads.find((l) => l.id === selectedLeadId) || db.leads[0];
  const thread = db.conversations.find((c) => c.leadId === lead?.id);
  const tpl = db.templates.find((t) => t.id === selectedTplId);

  const applyTemplate = () => {
    if (!tpl || !lead) return;
    const filled = tpl.content
      .replace(/\{\{name\}\}/g, lead.fullName)
      .replace(/\{\{requirement\}\}/g, `${lead.requiredPlotSize} ${lead.propertyType}`)
      .replace(/\{\{location\}\}/g, `${lead.preferredPhase}${lead.preferredSector ? ` Sector ${lead.preferredSector}` : ''}`)
      .replace(/\{\{budget\}\}/g, formatPKR(lead.maxBudget))
      .replace(/\{\{propertyTitle\}\}/g, '10 Marla Prime Investment Plot — Sector L')
      .replace(/\{\{price\}\}/g, 'PKR 92 Lakh');
    setDraft(filled);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-[#CAA733]" /> Communication Centre (Simulated WhatsApp)
        </h1>
        <p className="text-xs text-[#787570] mt-0.5">
          All external messages remain simulated — copy-to-clipboard and internal logging only, zero automatic external messaging
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Conversations List */}
        <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-4 space-y-2 max-h-[560px] overflow-y-auto">
          <div className="text-xs font-bold uppercase tracking-wider text-[#787570] px-1">Active Threads</div>
          {db.leads.slice(0, 14).map((l) => {
            const conv = db.conversations.find((c) => c.leadId === l.id);
            const active = l.id === lead?.id;
            return (
              <button
                key={l.id}
                onClick={() => setSelectedLeadId(l.id)}
                className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#111111] text-white border-[#CAA733]'
                    : 'bg-[#F8F7F4] dark:bg-white/[0.03] border-[#E8E4DA] dark:border-white/10'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>{l.fullName}</span>
                  <span className="text-[10px] text-[#CAA733]">{conv?.language || 'English'}</span>
                </div>
                <div className={`text-[11px] truncate mt-0.5 ${active ? 'text-[#D6D2C9]' : 'text-[#787570]'}`}>
                  {conv?.messages[conv.messages.length - 1]?.text || `${l.preferredPhase} · ${l.requiredPlotSize}`}
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Chat */}
        <div className="xl:col-span-2 bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div className="pb-3 border-b border-[#E8E4DA] dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-bold">{lead?.fullName}</div>
              <div className="text-[11px] text-[#787570]">
                {lead?.requiredPlotSize} · {lead?.preferredPhase} · Budget {formatPKR(lead?.maxBudget || 0)}
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <select
                value={selectedTplId}
                onChange={(e) => setSelectedTplId(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              >
                {db.templates.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
              <button
                onClick={applyTemplate}
                className="px-3 py-1.5 rounded-xl bg-[#111111] text-[#CAA733] font-semibold cursor-pointer"
              >
                Insert Template
              </button>
            </div>
          </div>

          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {(!thread || thread.messages.length === 0) ? (
              <div className="text-xs text-[#787570] py-8 text-center">No messages yet. Insert a template or draft below.</div>
            ) : (
              thread.messages.map((m) => (
                <div
                  key={m.id}
                  className={`p-3 rounded-xl text-xs max-w-[82%] ${
                    m.sender === 'Agent'
                      ? 'ml-auto bg-[#111111] text-white'
                      : 'bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10'
                  }`}
                >
                  <div className="text-[10px] opacity-70 mb-1">{formatKarachiDateTime(m.timestamp)}</div>
                  <div>{m.text}</div>
                </div>
              ))
            )}
          </div>

          <div className="space-y-2">
            <textarea
              rows={3}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Compose simulated WhatsApp message in English or Roman Urdu..."
              className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                onClick={() => {
                  if (!draft.trim()) return;
                  navigator.clipboard?.writeText(draft);
                  pushToast({ type: 'info', title: 'Message copied to clipboard' });
                }}
                className="px-3.5 py-2 rounded-xl border border-[#E8E4DA] dark:border-white/10 text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" /> Copy Message
              </button>
              <button
                onClick={() => {
                  if (!draft.trim() || !lead) return;
                  sendWhatsAppMessage(lead.id, draft.trim(), lead.shortlistedPropertyIds[0]);
                  setDraft('');
                }}
                className="px-4 py-2 rounded-xl bg-[#CAA733] text-[#111111] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" /> Log Simulated Send
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Editable Templates */}
      {tpl && (
        <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5 space-y-3">
          <div className="text-xs font-bold">Edit Template: {tpl.name} ({tpl.language})</div>
          <textarea
            rows={2}
            value={tpl.content}
            onChange={(e) => updateTemplate(tpl.id, e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
          />
        </div>
      )}
    </div>
  );
}

export function AutomationCentreView() {
  const { db, toggleAutomation } = useCRM();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold flex items-center gap-2">
          <Workflow className="w-5 h-5 text-[#CAA733]" /> Automation Centre
        </h1>
        <p className="text-xs text-[#787570] mt-0.5">
          Enable or disable internal workflow automations and inspect live execution results
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {db.automations.map((rule) => (
          <div
            key={rule.id}
            className="p-5 rounded-2xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-bold">{rule.name}</div>
                <div className="text-[11px] text-[#A88624] dark:text-[#CAA733]">Trigger: {rule.trigger}</div>
              </div>
              <button
                onClick={() => toggleAutomation(rule.id)}
                className={`px-3 py-1 rounded-xl text-xs font-semibold cursor-pointer ${
                  rule.enabled
                    ? 'bg-[#CAA733] text-[#111111]'
                    : 'bg-[#F8F7F4] dark:bg-white/10 text-[#787570]'
                }`}
              >
                {rule.enabled ? 'Enabled' : 'Paused'}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              {rule.steps.map((step, i) => (
                <React.Fragment key={step}>
                  <span className="px-2.5 py-1.5 rounded-lg bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10">
                    {step}
                  </span>
                  {i < rule.steps.length - 1 && <ArrowRight className="w-3.5 h-3.5 text-[#CAA733]" />}
                </React.Fragment>
              ))}
            </div>

            <div className="text-[11px] text-[#787570]">
              Total Executions: <strong className="font-mono-num">{rule.executionsCount}</strong>
            </div>
          </div>
        ))}
      </div>

      {/* Execution Log */}
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-5 space-y-3">
        <h2 className="text-sm font-bold">Workflow Execution Log</h2>
        <div className="space-y-2">
          {db.automationLogs.slice(0, 12).map((log) => (
            <div key={log.id} className="p-3 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.03] border border-[#E8E4DA] dark:border-white/10 text-xs flex items-center justify-between gap-3">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">{log.ruleName} — {log.triggerEvent}</div>
                  <div className="text-[#787570]">{log.actionSummary}</div>
                </div>
              </div>
              <span className="text-[11px] text-[#787570] tabular-nums shrink-0">{formatKarachiDateTime(log.timestamp)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
