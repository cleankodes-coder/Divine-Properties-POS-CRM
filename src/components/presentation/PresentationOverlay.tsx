import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Play, RotateCcw, X } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';

const STEPS: { step: number; title: string; detail: string }[] = [
  {
    step: 1,
    title: "Open Sara Malik's customer profile",
    detail: 'Source: Instagram Reel · Budget: PKR 95 Lakh · Requirement: 10 Marla Residential Plot, DHA Phase 3 Sector L.',
  },
  {
    step: 2,
    title: 'Review budget, preferences & communication history',
    detail: 'Inspecting Sara Malik’s investment purpose, flexible possession preference, and WhatsApp conversation log.',
  },
  {
    step: 3,
    title: 'Activate Divine Match',
    detail: 'Running weighted scoring across all available inventory while excluding sold or unavailable plots.',
  },
  {
    step: 4,
    title: 'Identify matching 10 Marla plot at PKR 92 Lakh',
    detail: 'PROP-003 (Plot #418, DHA Phase 3 Sector L) scores 98% match within her PKR 95 Lakh budget and is shortlisted.',
  },
  {
    step: 5,
    title: 'Compare recommended plot against two alternatives',
    detail: 'Side-by-side comparison of PROP-003 (PKR 92L) vs Sector K Corner (PKR 96L) & Sector M Park-Adjacent (PKR 89L).',
  },
  {
    step: 6,
    title: 'Generate personalized WhatsApp property recommendation',
    detail: 'Simulated WhatsApp recommendation crafted and logged in Communication Centre with property reference.',
  },
  {
    step: 7,
    title: 'Assign sales agent & book site visit',
    detail: 'Assigned Ayesha Siddiqui and scheduled a physical visit for PROP-003 with overlap conflict checking.',
  },
  {
    step: 8,
    title: 'Confirm visit & simulate completion',
    detail: 'Site inspection marked completed with High interest feedback recorded; pipeline advanced automatically.',
  },
  {
    step: 9,
    title: 'Record feedback & negotiate PKR 90 Lakh final price',
    detail: 'Opened Deal Room, logged negotiation offers, and set final agreed price to PKR 90 Lakh (PKR 2 Lakh savings).',
  },
  {
    step: 10,
    title: 'Record & approve PKR 5 Lakh token payment',
    detail: 'PKR 5 Lakh bayana token approved; property reserved and remaining balance automatically becomes PKR 85 Lakh.',
  },
  {
    step: 11,
    title: 'Record remaining PKR 85 Lakh & complete transfer checklist',
    detail: 'Final settlement recorded (remaining balance PKR 0) and all transfer compliance checklist steps completed.',
  },
  {
    step: 12,
    title: 'Calculate commission at editable demo rates',
    detail: '1% Gross = PKR 90,000 · 40% Agent Share = PKR 36,000 · 60% Agency Net Share = PKR 54,000 (Reconciled).',
  },
  {
    step: 13,
    title: 'Close the deal',
    detail: 'Transaction closed: PROP-003 marked Sold (cannot be sold again), commission collected, and buyer converted.',
  },
  {
    step: 14,
    title: 'Return to Executive Dashboard',
    detail: 'Verify updated transaction value, earned commissions, agent leaderboard, available inventory, and closed deal stats.',
  },
];

export function PresentationOverlay() {
  const { presentation, goToPresentationStep, exitPresentation, resetPresentationScenario } = useCRM();
  const [minimized, setMinimized] = useState(false);

  if (!presentation.active) return null;

  const current = STEPS[presentation.step - 1] || STEPS[0];

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 20 }}
        transition={{ duration: 0.25 }}
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[70] w-[calc(100%-24px)] max-w-2xl no-print"
      >
        <div className="bg-[#111111] text-white border border-[#CAA733] rounded-2xl shadow-2xl overflow-hidden">
          {/* Top Bar */}
          <div className="px-4 py-2.5 bg-[#1A1A1A] border-b border-[#CAA733]/25 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#CAA733]">
              <Play className="w-3.5 h-3.5" />
              <span>PRESENTATION MODE · FROM ENQUIRY TO CLOSED DEAL</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-mono-num text-[#F2E7C2] mr-1">
                Step {current.step} / 14
              </span>
              <button
                onClick={() => setMinimized(!minimized)}
                className="p-1 rounded-lg hover:bg-white/10 text-[#D6D2C9] cursor-pointer"
                title={minimized ? 'Expand' : 'Minimize'}
              >
                {minimized ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              <button
                onClick={exitPresentation}
                className="p-1 rounded-lg hover:bg-white/10 text-[#D6D2C9] cursor-pointer"
                title="Exit Demo"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {!minimized && (
            <div className="p-4 space-y-3">
              {/* Progress Bar */}
              <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-[#CAA733] transition-all duration-300"
                  style={{ width: `${(current.step / 14) * 100}%` }}
                />
              </div>

              <div>
                <div className="text-sm font-bold text-white">
                  Step {current.step}: {current.title}
                </div>
                <div className="text-xs text-[#D6D2C9] mt-0.5">{current.detail}</div>
              </div>

              {/* Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2">
                  <button
                    onClick={resetPresentationScenario}
                    className="px-3 py-1.5 rounded-xl border border-white/15 hover:border-[#CAA733] text-xs text-[#D6D2C9] flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Reset Scenario
                  </button>
                  <button
                    onClick={exitPresentation}
                    className="px-3 py-1.5 rounded-xl border border-white/15 hover:border-white/40 text-xs text-[#D6D2C9] cursor-pointer"
                  >
                    Exit Demo
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    disabled={current.step <= 1}
                    onClick={() => goToPresentationStep(current.step - 1)}
                    className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-40 text-xs font-medium flex items-center gap-1 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" /> Previous Step
                  </button>
                  {current.step < 14 ? (
                    <button
                      onClick={() => goToPresentationStep(current.step + 1)}
                      className="px-4 py-1.5 rounded-xl bg-[#CAA733] hover:bg-[#b8962a] text-[#111111] text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      Next Step <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      onClick={exitPresentation}
                      className="px-4 py-1.5 rounded-xl bg-emerald-500 text-[#111111] text-xs font-bold cursor-pointer"
                    >
                      Finish Presentation
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
