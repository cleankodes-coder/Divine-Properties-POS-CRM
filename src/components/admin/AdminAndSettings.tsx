import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  Database,
  Download,
  FolderOpen,
  Lock,
  Printer,
  RotateCcw,
  Settings,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { DEFAULT_EXPENSE_CATEGORIES } from '../../db/accountingSeed';
import { MotionPreset } from '../../types/crm';
import { exportToCSV, formatExactPKR, formatKarachiDateTime, formatPKR } from '../../utils/currency';
import { BrandLogo } from '../brand/BrandLogo';

export function ReportsView() {
  const { db, permissions, pushToast } = useCRM();

  if (!permissions.accessFinancialReports) {
    return (
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-10 text-center max-w-lg mx-auto my-12">
        <Lock className="w-8 h-8 text-[#CAA733] mx-auto mb-3" />
        <h2 className="text-base font-semibold">Executive Reports Restricted</h2>
        <p className="text-xs text-[#787570] mt-2">Switch to Managing Director or Sales Manager to view and export financial reports.</p>
      </div>
    );
  }

  const closedDeals = db.deals.filter((d) => d.stage === 'Closed');
  const totalVolume = closedDeals.reduce((s, d) => s + d.finalAgreedPrice, 0);
  const totalGrossComm = db.commissions.reduce((s, c) => s + c.grossCommission, 0);
  const totalNetAgency = db.commissions.reduce((s, c) => s + c.agencyNetShare, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#CAA733]" /> Executive Reports &amp; Exports
          </h1>
          <p className="text-xs text-[#787570] mt-0.5">Printable management summaries and CSV data exports</p>
        </div>

        <div className="flex items-center gap-2 no-print">
          <button
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl border border-[#E8E4DA] dark:border-white/10 bg-white dark:bg-[#161618] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Print Report
          </button>
          <button
            onClick={() => {
              exportToCSV(
                'divine-properties-closed-deals.csv',
                ['Deal ID', 'Customer', 'Property', 'Final Price (PKR)', 'Gross Comm', 'Agent Share', 'Agency Net'],
                closedDeals.map((d) => [
                  d.id,
                  db.leads.find((l) => l.id === d.leadId)?.fullName || d.leadId,
                  db.properties.find((p) => p.id === d.propertyId)?.title || d.propertyId,
                  d.finalAgreedPrice,
                  d.grossCommission,
                  d.agentCommission,
                  d.agencyNetShare,
                ])
              );
              pushToast({ type: 'success', title: 'Financial CSV exported' });
            }}
            className="px-4 py-2 rounded-xl bg-[#CAA733] text-[#111111] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export Deals CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10">
          <div className="text-xs text-[#787570]">Closed Deal Volume ({closedDeals.length} Deals)</div>
          <div className="text-2xl font-bold font-mono-num mt-1">{formatPKR(totalVolume)}</div>
        </div>
        <div className="p-5 rounded-2xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10">
          <div className="text-xs text-[#787570]">Gross Commission Booked</div>
          <div className="text-2xl font-bold font-mono-num mt-1">{formatExactPKR(totalGrossComm)}</div>
        </div>
        <div className="p-5 rounded-2xl bg-[#111111] text-white border border-[#CAA733]/40">
          <div className="text-xs text-[#CAA733]">Net Agency Retained Share</div>
          <div className="text-2xl font-bold font-mono-num mt-1">{formatExactPKR(totalNetAgency)}</div>
        </div>
      </div>

      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E8E4DA] dark:border-white/10 text-[11px] text-[#787570] uppercase bg-[#F8F7F4]/60 dark:bg-white/[0.02]">
                <th className="py-3 px-4">Deal</th>
                <th className="py-3 px-4">Buyer</th>
                <th className="py-3 px-4">Property</th>
                <th className="py-3 px-4 text-right">Final Price</th>
                <th className="py-3 px-4 text-right">Gross Comm.</th>
                <th className="py-3 px-4 text-right">Agency Net</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E4DA] dark:divide-white/5">
              {closedDeals.map((d) => (
                <tr key={d.id}>
                  <td className="py-3 px-4 font-mono-num">{d.id}</td>
                  <td className="py-3 px-4 font-semibold">{db.leads.find((l) => l.id === d.leadId)?.fullName}</td>
                  <td className="py-3 px-4">{db.properties.find((p) => p.id === d.propertyId)?.title}</td>
                  <td className="py-3 px-4 text-right font-mono-num">{formatPKR(d.finalAgreedPrice)}</td>
                  <td className="py-3 px-4 text-right font-mono-num">{formatExactPKR(d.grossCommission)}</td>
                  <td className="py-3 px-4 text-right font-mono-num font-bold text-[#A88624] dark:text-[#CAA733]">
                    {formatExactPKR(d.agencyNetShare)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function DocumentsView() {
  const { db } = useCRM();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold flex items-center gap-2">
          <FolderOpen className="w-5 h-5 text-[#CAA733]" /> Document Centre
        </h1>
        <p className="text-xs text-[#787570] mt-0.5">
          Demonstration document index — sample files only, not legally valid conveyancing documents
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {db.documents.map((doc) => (
          <div key={doc.id} className="p-4 rounded-2xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-[#787570]">
              <span>{doc.category}</span>
              <span className="font-semibold text-[#A88624] dark:text-[#CAA733]">{doc.status}</span>
            </div>
            <div className="text-sm font-bold">{doc.title}</div>
            <div className="text-xs text-[#787570]">{doc.summary}</div>
            <div className="text-[11px] text-[#787570] pt-2 border-t border-[#E8E4DA] dark:border-white/5">
              By {doc.uploadedBy} · {doc.date}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ActivityHistoryView() {
  const { db } = useCRM();
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold flex items-center gap-2">
          <Activity className="w-5 h-5 text-[#CAA733]" /> System Activity History
        </h1>
        <p className="text-xs text-[#787570] mt-0.5">Chronological audit trail of all CRM operations</p>
      </div>
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl divide-y divide-[#E8E4DA] dark:divide-white/5">
        {db.activities.map((a) => (
          <div key={a.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <div className="font-bold">{a.title}</div>
              <div className="text-[#787570] mt-0.5">{a.description}</div>
            </div>
            <div className="text-right text-[11px] text-[#787570]">
              <div className="font-semibold text-[#A88624] dark:text-[#CAA733]">{a.agentName}</div>
              <div className="tabular-nums">{formatKarachiDateTime(a.timestamp)}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function NotificationsView() {
  const { db, markNotificationRead, markAllNotificationsRead, setActiveNav, setSelectedLeadId } = useCRM();
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#CAA733]" /> Notifications Centre
          </h1>
          <p className="text-xs text-[#787570] mt-0.5">Smart buyer match alerts, approvals, and system updates</p>
        </div>
        <button
          onClick={markAllNotificationsRead}
          className="px-3.5 py-2 rounded-xl border border-[#E8E4DA] dark:border-white/10 text-xs font-semibold cursor-pointer"
        >
          Mark All Read
        </button>
      </div>
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl divide-y divide-[#E8E4DA] dark:divide-white/5">
        {db.notifications.map((n) => (
          <button
            key={n.id}
            onClick={() => {
              markNotificationRead(n.id);
              if (n.targetNav) setActiveNav(n.targetNav);
              if (n.targetEntityId?.startsWith('LEAD-')) setSelectedLeadId(n.targetEntityId);
            }}
            className={`w-full text-left p-4 flex items-center justify-between gap-4 hover:bg-[#F8F7F4] dark:hover:bg-white/[0.03] cursor-pointer ${
              !n.read ? 'bg-[#F2E7C2]/20 dark:bg-[#CAA733]/5' : ''
            }`}
          >
            <div>
              <div className="text-[11px] text-[#A88624] dark:text-[#CAA733] font-semibold">
                {n.category} {!n.read ? '· Unread' : ''}
              </div>
              <div className="text-sm font-bold mt-0.5">{n.title}</div>
              <div className="text-xs text-[#787570] mt-0.5">{n.message}</div>
            </div>
            <span className="text-[11px] text-[#787570] tabular-nums shrink-0">{formatKarachiDateTime(n.timestamp)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function SettingsView() {
  const {
    db,
    updateSettings,
    replayIntro,
    resetPresentationScenario,
    resetAllData,
    restoreDatabaseBackup,
    pushToast,
  } = useCRM();

  const s = db.settings;
  const [confirmReset, setConfirmReset] = useState(false);
  const [newCategory, setNewCategory] = useState('');

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateSettings({ customLogoDataUrl: reader.result });
        pushToast({ type: 'success', title: 'Original brand logo updated & saved locally' });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `divine-properties-crm-backup.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ type: 'success', title: 'Local JSON backup downloaded' });
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed && parsed.seeded && Array.isArray(parsed.leads)) {
          restoreDatabaseBackup(parsed);
        } else {
          pushToast({ type: 'error', title: 'Invalid backup file format' });
        }
      } catch {
        pushToast({ type: 'error', title: 'Failed to parse backup JSON' });
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="font-display text-2xl font-bold flex items-center gap-2">
          <Settings className="w-5 h-5 text-[#CAA733]" /> Customizable Business Settings
        </h1>
        <p className="text-xs text-[#787570] mt-0.5">
          All operational defaults are editable and immediately govern CRM behaviour, financial splits, and brand appearance
        </p>
      </div>

      {/* General & Brand Logo */}
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-6 space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[#A88624] dark:text-[#CAA733]">General &amp; Brand Identity</h2>
        <div className="flex flex-wrap items-center gap-5 pb-4 border-b border-[#E8E4DA] dark:border-white/10">
          <BrandLogo size="md" />
          <div className="space-y-1.5 text-xs">
            <div className="font-semibold">Brand Logo Asset (Saved Locally)</div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="px-3.5 py-2 rounded-xl bg-[#CAA733] text-[#111111] font-semibold cursor-pointer inline-flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5" /> Upload Original Logo Image
                <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
              </label>
              {s.customLogoDataUrl && (
                <button
                  onClick={() => updateSettings({ customLogoDataUrl: undefined })}
                  className="px-3 py-2 rounded-xl border border-[#E8E4DA] dark:border-white/10 cursor-pointer"
                >
                  Restore Default Emblem
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block text-[#787570] mb-1">Company Name</label>
            <input
              value={s.companyName}
              onChange={(e) => updateSettings({ companyName: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
            />
          </div>
          <div>
            <label className="block text-[#787570] mb-1">Business Contact</label>
            <input
              value={s.contactPhone}
              onChange={(e) => updateSettings({ contactPhone: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[#787570] mb-1">Office Address</label>
            <input
              value={s.officeAddress}
              onChange={(e) => updateSettings({ officeAddress: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
            />
          </div>
          <div>
            <label className="block text-[#787570] mb-1">Business Hours</label>
            <input
              value={s.businessHours}
              onChange={(e) => updateSettings({ businessHours: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
            />
          </div>
          <div>
            <label className="block text-[#787570] mb-1">Interface Theme</label>
            <select
              value={s.theme}
              onChange={(e) => updateSettings({ theme: e.target.value as 'light' | 'dark' })}
              className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
            >
              <option value="light">Light Mode (Charcoal &amp; Ivory)</option>
              <option value="dark">Dark Mode (Obsidian &amp; Gold)</option>
            </select>
          </div>
          <div>
            <label className="block text-[#787570] mb-1">Opening Cinematic Intro Behavior</label>
            <select
              value={s.introMode || 'every_launch'}
              onChange={(e) =>
                updateSettings({
                  introMode: e.target.value as 'every_launch' | 'once_per_session' | 'disabled',
                })
              }
              className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
            >
              <option value="every_launch">Play on Every App Launch (Default)</option>
              <option value="once_per_session">Play Once Per Browser Session</option>
              <option value="disabled">Disable Automatic Intro</option>
            </select>
          </div>
          <div>
            <label className="block text-[#787570] mb-1">PKR Figure Display Format</label>
            <select
              value={s.numberDisplayMode || 'compact'}
              onChange={(e) =>
                updateSettings({ numberDisplayMode: e.target.value as 'compact' | 'exact' })
              }
              className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
            >
              <option value="compact">Compact (Lakh / Crore)</option>
              <option value="exact">Exact PKR Comma-Formatted</option>
            </select>
          </div>
          <div>
            <label className="block text-[#787570] mb-1">Motion &amp; Animation Preference</label>
            <select
              value={s.motionPreset || 'premium'}
              onChange={(e) =>
                updateSettings({ motionPreset: e.target.value as MotionPreset })
              }
              className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
            >
              <option value="premium">Premium Motion (Smooth Luxury Transitions)</option>
              <option value="minimal">Minimal Motion (Fast &amp; Subtle)</option>
              <option value="reduced">Reduced Motion (Instant / No Animations)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Editable Bahi Khata Expense Categories */}
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-6 space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#A88624] dark:text-[#CAA733]">
              Office Expense Categories (Kharcha)
            </h2>
            <p className="text-[#787570] mt-0.5">Customize categories used across + Nayi Entry and Office Expenses</p>
          </div>
          <button
            onClick={() => updateSettings({ expenseCategories: [...DEFAULT_EXPENSE_CATEGORIES] })}
            className="px-3 py-1.5 rounded-xl border border-[#E8E4DA] dark:border-white/10 hover:border-[#CAA733] cursor-pointer"
          >
            Restore Default 13 Categories
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {(s.expenseCategories || DEFAULT_EXPENSE_CATEGORIES).map((cat) => (
            <span
              key={cat}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F8F7F4] dark:bg-white/[0.04] border border-[#E8E4DA] dark:border-white/10"
            >
              <span>{cat}</span>
              <button
                type="button"
                onClick={() =>
                  updateSettings({
                    expenseCategories: (s.expenseCategories || []).filter((c) => c !== cat),
                  })
                }
                className="text-rose-600 font-bold hover:opacity-75 cursor-pointer"
                title="Remove category"
              >
                ×
              </button>
            </span>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const trimmed = newCategory.trim();
            if (!trimmed) return;
            const current = s.expenseCategories || [];
            if (!current.includes(trimmed)) {
              updateSettings({ expenseCategories: [...current, trimmed] });
            }
            setNewCategory('');
          }}
          className="flex gap-2 max-w-md"
        >
          <input
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            placeholder="Add new expense category (e.g. Legal Fees)..."
            className="flex-1 px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#CAA733] text-[#111111] font-bold cursor-pointer"
          >
            Add
          </button>
        </form>
      </div>

      {/* Lead Assignment & Property Rules */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-6 space-y-4 text-xs">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#A88624] dark:text-[#CAA733]">Lead Assignment &amp; Inventory</h2>
          <div>
            <label className="block text-[#787570] mb-1">Lead Distribution Rule</label>
            <select
              value={s.assignmentMode}
              onChange={(e) => updateSettings({ assignmentMode: e.target.value as 'Manual' | 'Round-Robin' })}
              className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10"
            >
              <option value="Manual">Manual Assignment</option>
              <option value="Round-Robin">Automatic Round-Robin</option>
            </select>
          </div>
          <div>
            <label className="block text-[#787570] mb-1">Default Follow-up Window (Hours)</label>
            <input
              type="number"
              value={s.defaultFollowUpHours}
              onChange={(e) => updateSettings({ defaultFollowUpHours: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 font-mono-num"
            />
          </div>
          <div>
            <label className="block text-[#787570] mb-1">Plot Reservation Duration (Days)</label>
            <input
              type="number"
              value={s.reservationDurationDays}
              onChange={(e) => updateSettings({ reservationDurationDays: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 font-mono-num"
            />
          </div>
        </div>

        {/* Finance Defaults */}
        <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-6 space-y-4 text-xs">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#A88624] dark:text-[#CAA733]">Finance &amp; Commission Defaults</h2>
          <div>
            <label className="block text-[#787570] mb-1">Default Total Commission Rate (%)</label>
            <input
              type="number"
              step="0.1"
              value={s.defaultCommissionRatePercent}
              onChange={(e) => updateSettings({ defaultCommissionRatePercent: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 font-mono-num"
            />
          </div>
          <div>
            <label className="block text-[#787570] mb-1">Default Agent Share (%) — Agency retains {100 - s.defaultAgentSplitPercent}%</label>
            <input
              type="number"
              min={0}
              max={100}
              value={s.defaultAgentSplitPercent}
              onChange={(e) => {
                const v = Math.min(100, Math.max(0, Number(e.target.value)));
                updateSettings({ defaultAgentSplitPercent: v, defaultAgencySharePercent: 100 - v });
              }}
              className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#1E1E22] border border-[#E8E4DA] dark:border-white/10 font-mono-num"
            />
          </div>
          <label className="flex items-center gap-2 pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={s.requireTokenApproval}
              onChange={(e) => updateSettings({ requireTokenApproval: e.target.checked })}
              className="w-4 h-4 accent-[#CAA733]"
            />
            <span>Require MD / Manager Approval for Token Payments</span>
          </label>
        </div>
      </div>

      {/* Demonstration & Backup Controls */}
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-6 space-y-4 text-xs">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[#A88624] dark:text-[#CAA733]">Demonstration &amp; Local Data Management</h2>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={replayIntro}
            className="px-4 py-2 rounded-xl border border-[#E8E4DA] dark:border-white/10 hover:border-[#CAA733] font-medium cursor-pointer"
          >
            Replay Cinematic Intro
          </button>
          <button
            onClick={resetPresentationScenario}
            className="px-4 py-2 rounded-xl border border-[#E8E4DA] dark:border-white/10 hover:border-[#CAA733] font-medium cursor-pointer"
          >
            Reset Sara Malik Scenario
          </button>
          <button
            onClick={handleExportBackup}
            className="px-4 py-2 rounded-xl border border-[#E8E4DA] dark:border-white/10 hover:border-[#CAA733] font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Backup Data (JSON)
          </button>
          <label className="px-4 py-2 rounded-xl border border-[#E8E4DA] dark:border-white/10 hover:border-[#CAA733] font-medium inline-flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" /> Restore Backup
            <input type="file" accept="application/json" onChange={handleImportBackup} className="hidden" />
          </label>
          <button
            onClick={() => setConfirmReset(true)}
            className="px-4 py-2 rounded-xl bg-rose-600/10 text-rose-600 hover:bg-rose-600/20 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset All Sample Data
          </button>
        </div>

        {confirmReset && (
          <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 flex flex-wrap items-center justify-between gap-3">
            <span className="font-semibold text-rose-700 dark:text-rose-300">
              Restore the entire demonstration database to initial seed state?
            </span>
            <div className="flex gap-2">
              <button onClick={() => setConfirmReset(false)} className="px-3 py-1.5 rounded-lg border border-rose-300 cursor-pointer">
                Cancel
              </button>
              <button
                onClick={async () => {
                  await resetAllData();
                  setConfirmReset(false);
                }}
                className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold cursor-pointer"
              >
                Confirm Full Reset
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function BackupRestoreView() {
  const {
    db,
    permissions,
    restoreDatabaseBackup,
    resetAllData,
    resetPresentationScenario,
    pushToast,
  } = useCRM();

  const [confirmReset, setConfirmReset] = useState(false);

  if (!permissions.accessFinancialReports) {
    return (
      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-10 text-center max-w-lg mx-auto my-12">
        <Lock className="w-8 h-8 text-[#CAA733] mx-auto mb-3" />
        <h2 className="text-base font-semibold">Backup &amp; Restore Restricted</h2>
        <p className="text-xs text-[#787570] mt-2">
          Switch to Managing Director or Sales Manager to export or restore financial records.
        </p>
      </div>
    );
  }

  const handleDownloadBackup = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `divine-hisaab-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ type: 'success', title: 'Complete Bahi Khata JSON backup downloaded' });
  };

  const handleUploadBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed && parsed.seeded && Array.isArray(parsed.vouchers)) {
          restoreDatabaseBackup(parsed);
        } else {
          pushToast({ type: 'error', title: 'Invalid Bahi Khata backup JSON' });
        }
      } catch {
        pushToast({ type: 'error', title: 'Unable to parse backup JSON file' });
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl font-bold flex items-center gap-2">
          <Database className="w-5 h-5 text-[#CAA733]" /> Backup &amp; Restore Ledger Data
        </h1>
        <p className="text-xs text-[#787570] mt-0.5">
          Download encrypted-ready local JSON snapshots of all vouchers, party khatas, and property accounts, or restore anytime
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <div className="p-5 rounded-2xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10">
          <div className="text-[#787570]">Roznamcha Vouchers</div>
          <div className="text-2xl font-bold font-mono-num mt-1">{db.vouchers.length}</div>
        </div>
        <div className="p-5 rounded-2xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10">
          <div className="text-[#787570]">Party Accounts</div>
          <div className="text-2xl font-bold font-mono-num mt-1">{db.parties.length}</div>
        </div>
        <div className="p-5 rounded-2xl bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10">
          <div className="text-[#787570]">Cash &amp; Bank Accounts</div>
          <div className="text-2xl font-bold font-mono-num mt-1">{db.ledgerAccounts.length}</div>
        </div>
      </div>

      <div className="bg-white dark:bg-[#161618] border border-[#E8E4DA] dark:border-white/10 rounded-2xl p-6 space-y-4 text-xs">
        <div className="flex items-center gap-2 text-sm font-bold">
          <ShieldCheck className="w-4 h-4 text-[#CAA733]" /> Local Data Snapshot Controls
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={handleDownloadBackup}
            className="px-4 py-2.5 rounded-xl bg-[#CAA733] hover:bg-[#b8962a] text-[#111111] font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" /> Download Full Backup (JSON)
          </button>
          <label className="px-4 py-2.5 rounded-xl border border-[#E8E4DA] dark:border-white/10 hover:border-[#CAA733] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
            <Upload className="w-4 h-4 text-[#CAA733]" /> Restore from JSON File
            <input type="file" accept="application/json" onChange={handleUploadBackup} className="hidden" />
          </label>
          <button
            onClick={resetPresentationScenario}
            className="px-4 py-2.5 rounded-xl border border-[#E8E4DA] dark:border-white/10 hover:border-[#CAA733] font-medium cursor-pointer whitespace-nowrap"
          >
            Reset Sara Malik Scenario
          </button>
          <button
            onClick={() => setConfirmReset(true)}
            className="px-4 py-2.5 rounded-xl bg-rose-600/10 text-rose-600 hover:bg-rose-600/20 font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" /> Reset All Seed Data
          </button>
        </div>

        {confirmReset && (
          <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 flex flex-wrap items-center justify-between gap-3">
            <span className="font-semibold text-rose-700 dark:text-rose-300">
              Restore the entire CRM &amp; Bahi Khata database back to original seed records?
            </span>
            <div className="flex gap-2">
              <button onClick={() => setConfirmReset(false)} className="px-3 py-1.5 rounded-lg border border-rose-300 cursor-pointer">
                Cancel
              </button>
              <button
                onClick={async () => {
                  await resetAllData();
                  setConfirmReset(false);
                }}
                className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold cursor-pointer"
              >
                Confirm Full Reset
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
