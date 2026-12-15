import React, { useMemo, useState } from 'react';
import { Download, Globe, LayoutGrid, List, Plus, Search, Sparkles, UserPlus } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { Lead, LeadCategory, LeadPriority, LeadSource, PropertyCategory } from '../../types/crm';
import { exportToCSV, formatPKR, getISODateOffset } from '../../utils/currency';
import { maskPhoneIfRestricted } from '../../utils/permissions';

interface LeadsModuleProps {
  presetCategory?: LeadCategory;
}

export function LeadsModule({ presetCategory }: LeadsModuleProps) {
  const {
    db,
    currentRole,
    currentUser,
    permissions,
    navFilterHint,
    setSelectedLeadId,
    setSelectedLeadTab,
    addLead,
    pushToast,
  } = useCRM();

  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>(presetCategory || 'All');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState(navFilterHint === 'hot' ? 'Hot' : 'All');
  const [phaseFilter, setPhaseFilter] = useState('All');
  const [onlyUnassigned, setOnlyUnassigned] = useState(navFilterHint === 'unassigned');
  const [showArchived, setShowArchived] = useState(false);
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);

  // Add Lead form
  const [form, setForm] = useState({
    fullName: '',
    phone: '+92 300 ',
    email: '',
    city: 'Islamabad',
    country: 'Pakistan',
    residencyType: 'Local' as 'Local' | 'Overseas',
    category: (presetCategory || 'Buyer') as LeadCategory,
    source: 'WhatsApp' as LeadSource,
    preferredPhase: 'DHA Phase 3',
    preferredSector: 'L',
    minBudget: 7_500_000,
    maxBudget: 9_500_000,
    requiredPlotSize: '10 Marla',
    propertyType: 'Residential Plot' as PropertyCategory,
    purpose: 'Investment' as Lead['purpose'],
    priority: 'Hot' as LeadPriority,
    assignedAgentId: '',
    notes: '',
  });

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.leads.filter((l) => {
      if (l.archived !== showArchived) return false;
      if (currentRole === 'Sales Agent' && l.assignedAgentId !== currentUser.id) return false;
      if (presetCategory && l.category !== presetCategory) return false;
      if (!presetCategory && categoryFilter !== 'All' && l.category !== categoryFilter) return false;
      if (sourceFilter !== 'All' && l.source !== sourceFilter) return false;
      if (priorityFilter !== 'All' && l.priority !== priorityFilter) return false;
      if (phaseFilter !== 'All' && l.preferredPhase !== phaseFilter) return false;
      if (onlyUnassigned && l.assignedAgentId) return false;
      if (q) {
        const hit =
          l.fullName.toLowerCase().includes(q) ||
          l.id.toLowerCase().includes(q) ||
          l.phone.includes(q) ||
          l.preferredPhase.toLowerCase().includes(q) ||
          l.preferredSector.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [
    db.leads,
    showArchived,
    currentRole,
    currentUser.id,
    presetCategory,
    categoryFilter,
    sourceFilter,
    priorityFilter,
    phaseFilter,
    onlyUnassigned,
    search,
  ]);

  const pageSize = 15;
  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / pageSize));
  const paged = filteredLeads.slice((page - 1) * pageSize, page * pageSize);

  const handleCreateLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim()) {
      pushToast({ type: 'error', title: 'Full name is required' });
      return;
    }
    const res = addLead({
      fullName: form.fullName.trim(),
      phone: form.phone.trim(),
      whatsapp: form.phone.trim(),
      email: form.email.trim() || `${form.fullName.toLowerCase().replace(/\s+/g, '.')}@example.pk`,
      city: form.city,
      country: form.country,
      residencyType: form.residencyType,
      category: form.category,
      source: form.source,
      preferredArea: form.preferredPhase.includes('DHA Phase') ? 'DHA Islamabad' : form.preferredPhase,
      preferredPhase: form.preferredPhase,
      preferredSector: form.preferredSector,
      minBudget: Number(form.minBudget),
      maxBudget: Number(form.maxBudget),
      requiredPlotSize: form.requiredPlotSize,
      propertyType: form.propertyType,
      purpose: form.purpose,
      possessionPreference: 'Flexible',
      timeline: 'Immediate',
      priority: form.priority,
      assignedAgentId: form.assignedAgentId,
      lastContact: new Date().toISOString(),
      nextFollowUp: getISODateOffset(1),
      stage: 'New Enquiry',
      status: 'Active',
      notes: form.notes,
      shortlistedPropertyIds: [],
      sharedPropertyIds: [],
      archived: false,
    });
    if (!res.ok) {
      pushToast({ type: 'error', title: 'Cannot create lead', description: res.error });
      return;
    }
    setShowModal(false);
    if (res.lead) setSelectedLeadId(res.lead.id);
  };

  const handleExport = () => {
    if (!permissions.exportCustomerData) {
      pushToast({ type: 'error', title: 'Permission restricted', description: `${currentRole} cannot export customer records.` });
      return;
    }
    exportToCSV(
      'divine-properties-leads.csv',
      ['Lead ID', 'Name', 'Category', 'Source', 'Phase', 'Sector', 'Plot Size', 'Max Budget', 'Stage', 'Priority'],
      filteredLeads.map((l) => [
        l.id,
        l.fullName,
        l.category,
        l.source,
        l.preferredPhase,
        l.preferredSector,
        l.requiredPlotSize,
        l.maxBudget,
        l.stage,
        l.priority,
      ])
    );
    pushToast({ type: 'success', title: 'CSV exported', description: `${filteredLeads.length} records downloaded.` });
  };

  const headingTitle = presetCategory ? `${presetCategory} Management` : 'Leads & Enquiries';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">{headingTitle}</h1>
          <p className="text-xs text-[#787570] mt-0.5">
            {filteredLeads.length} matching records · Click any customer to open profile, communication log &amp; Divine Match
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExport}
            className="px-3.5 py-2 rounded-xl border border-[#E8E4DA] dark:border-white/10 bg-white dark:bg-[#161618] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button
            onClick={() => setShowModal(true)}
            className="px-4 py-2 rounded-xl bg-[#CAA733] hover:bg-[#b8962a] text-[#111111] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add {presetCategory || 'Lead'}
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[#787570] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, phone, phase, or ID..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 focus:outline-none focus:border-[#CAA733]"
          />
        </div>

        {!presetCategory && (
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-xs rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
          >
            <option value="All">All Categories</option>
            <option value="Buyer">Buyer</option>
            <option value="Seller">Seller</option>
            <option value="Investor">Investor</option>
            <option value="Property Owner">Property Owner</option>
            <option value="Tenant">Tenant</option>
            <option value="Builder">Builder</option>
          </select>
        )}

        <select
          value={priorityFilter}
          onChange={(e) => {
            setPriorityFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-xs rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
        >
          <option value="All">All Priorities</option>
          <option value="Hot">Hot</option>
          <option value="Warm">Warm</option>
          <option value="Cold">Cold</option>
        </select>

        <select
          value={sourceFilter}
          onChange={(e) => {
            setSourceFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-xs rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
        >
          <option value="All">All Sources</option>
          {['Instagram', 'WhatsApp', 'Facebook', 'Zameen.com', 'YouTube', 'Website', 'Referral', 'Walk-in', 'Cold Calling'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <select
          value={phaseFilter}
          onChange={(e) => {
            setPhaseFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-xs rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
        >
          <option value="All">All Markets</option>
          {['DHA Phase 3', 'DHA Phase 2', 'DHA Valley', 'AGOCHS Phase 1', 'CBR Phase 1', 'Soan Garden'].map((ph) => (
            <option key={ph} value={ph}>{ph}</option>
          ))}
        </select>

        <button
          onClick={() => setOnlyUnassigned(!onlyUnassigned)}
          className={`px-3 py-2 rounded-xl text-xs border cursor-pointer ${
            onlyUnassigned
              ? 'bg-[#111111] text-[#CAA733] border-[#111111]'
              : 'border-[#E8E4DA] dark:border-white/10 text-[#787570]'
          }`}
        >
          Unassigned Only
        </button>

        <button
          onClick={() => setShowArchived(!showArchived)}
          className={`px-3 py-2 rounded-xl text-xs border cursor-pointer ${
            showArchived
              ? 'bg-[#111111] text-[#CAA733] border-[#111111]'
              : 'border-[#E8E4DA] dark:border-white/10 text-[#787570]'
          }`}
        >
          {showArchived ? 'Viewing Archived' : 'Archived'}
        </button>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F8F7F4] dark:bg-white/5 border border-[#E8E4DA] dark:border-white/10">
          <button
            onClick={() => setViewMode('table')}
            className={`p-1.5 rounded-lg cursor-pointer ${viewMode === 'table' ? 'bg-white dark:bg-[#1E1E22] shadow-sm' : ''}`}
            aria-label="Table view"
          >
            <List className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setViewMode('grid')}
            className={`p-1.5 rounded-lg cursor-pointer ${viewMode === 'grid' ? 'bg-white dark:bg-[#1E1E22] shadow-sm' : ''}`}
            aria-label="Grid view"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Content */}
      {viewMode === 'table' ? (
        <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8E4DA] dark:border-white/10 text-[11px] text-[#787570] uppercase tracking-wider bg-[#F8F7F4]/60 dark:bg-white/[0.02]">
                  <th className="py-3 px-4 font-semibold">Customer</th>
                  <th className="py-3 px-4 font-semibold">Category / Source</th>
                  <th className="py-3 px-4 font-semibold">Requirement</th>
                  <th className="py-3 px-4 font-semibold text-right">Budget</th>
                  <th className="py-3 px-4 font-semibold">Stage</th>
                  <th className="py-3 px-4 font-semibold">Advisor</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E4DA] dark:divide-white/5 text-xs">
                {paged.map((lead) => {
                  const agent = db.employees.find((e) => e.id === lead.assignedAgentId);
                  return (
                    <tr
                      key={lead.id}
                      onClick={() => {
                        setSelectedLeadTab('overview');
                        setSelectedLeadId(lead.id);
                      }}
                      className="hover:bg-[#F8F7F4] dark:hover:bg-white/[0.03] cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#111111] dark:text-[#F4F2EC] flex items-center gap-1.5">
                          {lead.fullName}
                          {lead.residencyType === 'Overseas' && (
                            <span title="Overseas Pakistani Client" className="inline-flex">
                              <Globe className="w-3 h-3 text-[#CAA733]" />
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#787570] font-mono-num">
                          {maskPhoneIfRestricted(lead.phone, permissions.viewSellerContact || lead.category !== 'Seller')} · {lead.city}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium">{lead.category}</div>
                        <div className="text-[11px] text-[#787570]">{lead.sourceDetail || lead.source}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium">{lead.requiredPlotSize} {lead.propertyType}</div>
                        <div className="text-[11px] text-[#787570]">
                          {lead.preferredPhase}{lead.preferredSector ? ` · Sector ${lead.preferredSector}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num font-semibold text-[#A88624] dark:text-[#CAA733]">
                        {formatPKR(lead.maxBudget)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium">{lead.stage}</div>
                        <div className="text-[11px] text-[#787570]">{lead.priority} Priority</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={agent ? '' : 'text-amber-600 font-semibold'}>
                          {agent?.name || 'Unassigned'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => {
                            setSelectedLeadTab('matches');
                            setSelectedLeadId(lead.id);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#CAA733]/15 hover:bg-[#CAA733]/25 text-[#A88624] dark:text-[#CAA733] text-[11px] font-semibold cursor-pointer"
                        >
                          <Sparkles className="w-3 h-3" /> Match
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {paged.length === 0 && (
            <div className="py-12 text-center text-xs text-[#787570]">No customer records match your current filters.</div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {paged.map((lead) => {
            const agent = db.employees.find((e) => e.id === lead.assignedAgentId);
            return (
              <div
                key={lead.id}
                onClick={() => {
                  setSelectedLeadTab('overview');
                  setSelectedLeadId(lead.id);
                }}
                className="p-4 rounded-2xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 hover:border-[#CAA733] cursor-pointer space-y-2.5"
              >
                <div className="flex items-center justify-between text-[11px] text-[#787570]">
                  <span>{lead.category} · {lead.source}</span>
                  <span className="font-semibold text-[#A88624] dark:text-[#CAA733]">{lead.priority}</span>
                </div>
                <div className="text-sm font-bold">{lead.fullName}</div>
                <div className="text-xs text-[#787570]">
                  {lead.requiredPlotSize} · {lead.preferredPhase} {lead.preferredSector ? `Sector ${lead.preferredSector}` : ''}
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#E8E4DA] dark:border-white/5 text-xs">
                  <span className="font-mono-num font-bold">{formatPKR(lead.maxBudget)}</span>
                  <span className="text-[#787570]">{agent?.name || 'Unassigned'}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      <div className="flex items-center justify-between text-xs text-[#787570]">
        <span>
          Page <strong className="text-[#111111] dark:text-white tabular-nums">{page}</strong> of{' '}
          <strong className="tabular-nums">{totalPages}</strong> ({filteredLeads.length} records)
        </span>
        <div className="flex items-center gap-2">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="px-3 py-1.5 rounded-xl border border-[#E8E4DA] dark:border-white/10 disabled:opacity-40 cursor-pointer"
          >
            Previous
          </button>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="px-3 py-1.5 rounded-xl border border-[#E8E4DA] dark:border-white/10 disabled:opacity-40 cursor-pointer"
          >
            Next
          </button>
        </div>
      </div>

      {/* Add Lead Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55">
          <form
            onSubmit={handleCreateLead}
            className="w-full max-w-xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-[#CAA733]" /> Add New Customer Lead
              </h2>
              <button type="button" onClick={() => setShowModal(false)} className="text-xs text-[#787570] cursor-pointer">
                Close
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <input
                required
                placeholder="Full Name *"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              />
              <input
                required
                placeholder="Phone Number *"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              />
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as LeadCategory })}
                className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              >
                {['Buyer', 'Seller', 'Investor', 'Tenant', 'Property Owner', 'Builder'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select
                value={form.source}
                onChange={(e) => setForm({ ...form, source: e.target.value as LeadSource })}
                className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              >
                {['WhatsApp', 'Instagram', 'Facebook', 'Zameen.com', 'YouTube', 'Website', 'Referral', 'Walk-in', 'Cold Calling'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <select
                value={form.preferredPhase}
                onChange={(e) => setForm({ ...form, preferredPhase: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              >
                {['DHA Phase 3', 'DHA Phase 2', 'DHA Valley', 'AGOCHS Phase 1', 'CBR Phase 1', 'Soan Garden'].map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
              <input
                placeholder="Preferred Sector (e.g. L)"
                value={form.preferredSector}
                onChange={(e) => setForm({ ...form, preferredSector: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              />
              <input
                placeholder="Plot Size (e.g. 10 Marla)"
                value={form.requiredPlotSize}
                onChange={(e) => setForm({ ...form, requiredPlotSize: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              />
              <input
                type="number"
                placeholder="Max Budget (PKR)"
                value={form.maxBudget}
                onChange={(e) => setForm({ ...form, maxBudget: Number(e.target.value) })}
                className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              />
              <select
                value={form.residencyType}
                onChange={(e) => setForm({ ...form, residencyType: e.target.value as 'Local' | 'Overseas' })}
                className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              >
                <option value="Local">Local Resident</option>
                <option value="Overseas">Overseas Client</option>
              </select>
              <select
                value={form.assignedAgentId}
                onChange={(e) => setForm({ ...form, assignedAgentId: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
              >
                <option value="">Auto / Unassigned ({db.settings.assignmentMode})</option>
                {db.employees
                  .filter((e) => e.role !== 'Managing Director')
                  .map((e) => (
                    <option key={e.id} value={e.id}>{e.name}</option>
                  ))}
              </select>
            </div>
            <textarea
              rows={2}
              placeholder="Client notes & preferences..."
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-xs rounded-xl border border-[#E8E4DA] dark:border-white/10 cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 text-xs font-semibold rounded-xl bg-[#CAA733] text-[#111111] cursor-pointer">
                Save Lead
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
