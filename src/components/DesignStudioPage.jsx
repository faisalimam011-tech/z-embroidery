import React, { useState } from 'react';
import { ChevronLeft, Check, Eye, Layers2, LayoutDashboard, Rows3, Sparkles, SquareStack } from 'lucide-react';

const LAYOUTS = [
  {
    id: 'classic',
    name: 'Classic',
    icon: SquareStack,
    desc: 'Original balanced Z. Embroidery experience',
    miniDesc: 'Familiar, reliable, balanced',
    preview: ClassicMini,
  },
  {
    id: 'modern',
    name: 'Modern Cards',
    icon: Layers2,
    desc: 'Spacious cards with a clean modern hierarchy',
    miniDesc: 'Rounded, airy, premium feel',
    preview: ModernMini,
  },
  {
    id: 'executive',
    name: 'Executive Dashboard',
    icon: LayoutDashboard,
    desc: 'Business-first dashboard with key totals upfront',
    miniDesc: 'KPIs at a glance, structured',
    preview: ExecutiveMini,
  },
  {
    id: 'compact',
    name: 'Compact Pro',
    icon: Rows3,
    desc: 'More information, less scrolling',
    miniDesc: 'Dense, efficient, fast scanning',
    preview: CompactMini,
  },
  {
    id: 'glass',
    name: 'Glass',
    icon: Sparkles,
    desc: 'Layered translucent surfaces with a premium feel',
    miniDesc: 'Translucent, layered, premium',
    preview: GlassMini,
  },
];

/* ── Miniature layout previews ─────────────────────────────── */

function ClassicMini() {
  return (
    <div className="w-full h-full bg-slate-50 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="h-5 bg-white border-b border-slate-200 flex items-center px-1.5 gap-1 shrink-0">
        <div className="w-2.5 h-2.5 rounded-md bg-blue-500 opacity-80" />
        <div className="flex-1 h-1 rounded bg-slate-200" />
        <div className="w-3 h-1.5 rounded bg-slate-300" />
      </div>
      {/* Summary strip */}
      <div className="mx-1 mt-1 h-4 bg-white rounded-lg border border-slate-200 flex items-center px-1.5 gap-1.5 shrink-0">
        <div className="w-7 h-1 rounded bg-emerald-400" />
        <div className="text-[3px] text-slate-300">|</div>
        <div className="w-5 h-1 rounded bg-rose-400" />
        <div className="flex-1" />
        <div className="w-5 h-1.5 rounded bg-blue-200" />
      </div>
      {/* Cards */}
      {[1, 2, 3].map(i => (
        <div key={i} className="mx-1 mt-1 h-7 bg-white rounded-2xl border border-slate-200 flex items-center px-1.5 gap-1.5 shrink-0">
          <div className="w-3.5 h-3.5 rounded-lg bg-slate-100 shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="h-1.5 w-9 rounded bg-slate-800 mb-0.5" />
            <div className="h-1 w-6 rounded bg-slate-300" />
          </div>
          <div className="h-2 w-5 rounded bg-blue-500/50" />
        </div>
      ))}
    </div>
  );
}

function ModernMini() {
  return (
    <div className="w-full h-full bg-slate-50 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="h-5 bg-white border-b border-slate-200 flex items-center px-1.5 gap-1 shrink-0">
        <div className="w-2.5 h-2.5 rounded-xl bg-blue-500 opacity-80" />
        <div className="flex-1 h-1 rounded-full bg-slate-200" />
        <div className="w-3 h-1.5 rounded-full bg-slate-300" />
      </div>
      {/* Metric pills */}
      <div className="mx-1 mt-1 flex gap-1 shrink-0">
        <div className="flex-1 h-4 bg-white rounded-xl border border-slate-200 flex items-center justify-center">
          <div className="h-1.5 w-6 rounded-full bg-blue-400" />
        </div>
        <div className="flex-1 h-4 bg-white rounded-xl border border-emerald-200 flex items-center justify-center">
          <div className="h-1.5 w-5 rounded-full bg-emerald-400" />
        </div>
        <div className="flex-1 h-4 bg-white rounded-xl border border-rose-200 flex items-center justify-center">
          <div className="h-1.5 w-4 rounded-full bg-rose-400" />
        </div>
      </div>
      {/* Spacious rounded cards */}
      {[1, 2].map(i => (
        <div key={i} className="mx-1 mt-1.5 bg-white rounded-[14px] border border-slate-200 shadow-sm p-1.5 shrink-0">
          <div className="flex items-start gap-1.5">
            <div className="w-5 h-5 rounded-xl bg-slate-100 shrink-0" />
            <div className="flex-1">
              <div className="h-1.5 w-10 rounded-full bg-slate-700 mb-1" />
              <div className="h-1 w-7 rounded-full bg-slate-300" />
            </div>
            <div className="h-2 w-5 rounded-full bg-blue-400/60" />
          </div>
          <div className="mt-1.5 pt-1 border-t border-slate-100 flex gap-1">
            <div className="flex-1 h-1 rounded-full bg-slate-100" />
            <div className="flex-1 h-1 rounded-full bg-slate-100" />
            <div className="flex-1 h-1 rounded-full bg-blue-200" />
          </div>
        </div>
      ))}
    </div>
  );
}

function ExecutiveMini() {
  return (
    <div className="w-full h-full bg-slate-50 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="h-5 bg-white border-b border-slate-200 flex items-center px-1.5 gap-1 shrink-0">
        <div className="w-2.5 h-2.5 rounded-md bg-blue-600 opacity-80" />
        <div className="flex-1 h-1 rounded bg-slate-200" />
      </div>
      {/* Hero KPI card */}
      <div className="mx-1 mt-1 bg-white rounded-lg border border-slate-200 p-1.5 shrink-0">
        <div className="h-1 w-14 rounded bg-slate-400 mb-1" />
        <div className="h-3 w-12 rounded bg-slate-800 mb-1" />
        <div className="flex gap-2">
          <div>
            <div className="h-1 w-5 rounded bg-emerald-300 mb-0.5" />
            <div className="h-1.5 w-6 rounded bg-emerald-600" />
          </div>
          <div>
            <div className="h-1 w-4 rounded bg-rose-300 mb-0.5" />
            <div className="h-1.5 w-5 rounded bg-rose-500" />
          </div>
        </div>
      </div>
      {/* Structured order rows */}
      {[1, 2, 3].map(i => (
        <div key={i} className="mx-1 mt-1 h-5 bg-white rounded-md border-l-2 border-blue-500 border-y border-r border-slate-200 flex items-center px-1.5 gap-1.5 shrink-0">
          <div className="w-2.5 h-2.5 rounded bg-slate-100 shrink-0" />
          <div className="flex-1">
            <div className="h-1 w-8 rounded bg-slate-700" />
          </div>
          <div className="h-1.5 w-4 rounded bg-blue-400/60" />
        </div>
      ))}
    </div>
  );
}

function CompactMini() {
  return (
    <div className="w-full h-full bg-slate-50 flex flex-col overflow-hidden">
      {/* Compact header */}
      <div className="h-4 bg-white border-b border-slate-200 flex items-center px-1 gap-0.5 shrink-0">
        <div className="w-2 h-2 rounded bg-blue-500 opacity-80" />
        <div className="flex-1 h-1 rounded bg-slate-200" />
        <div className="w-2.5 h-1 rounded bg-slate-300" />
      </div>
      {/* Ultra-compact summary */}
      <div className="mx-1 mt-0.5 h-2.5 bg-white rounded border border-slate-200 flex items-center px-1 gap-1 shrink-0">
        <div className="w-5 h-0.5 rounded bg-emerald-400" />
        <div className="w-4 h-0.5 rounded bg-rose-400" />
        <div className="flex-1" />
        <div className="w-3 h-0.5 rounded bg-blue-300" />
      </div>
      {/* Dense cards — more rows visible */}
      {[1, 2, 3, 4, 5].map(i => (
        <div key={i} className="mx-1 mt-0.5 h-4 bg-white rounded border border-slate-200 flex items-center px-1 gap-1 shrink-0">
          <div className="w-2.5 h-2.5 rounded-sm bg-slate-100 shrink-0" />
          <div className="flex-1">
            <div className="h-1 w-7 rounded bg-slate-600" />
          </div>
          <div className="h-1 w-4 rounded bg-blue-400/50" />
        </div>
      ))}
    </div>
  );
}

function GlassMini() {
  return (
    <div className="w-full h-full overflow-hidden relative"
      style={{ background: 'linear-gradient(135deg, #e0e8ff 0%, #f0e8ff 50%, #e8f4ff 100%)' }}>
      {/* Glass header */}
      <div className="h-5 border-b flex items-center px-1.5 gap-1 shrink-0"
        style={{ background: 'rgba(255,255,255,0.65)', borderColor: 'rgba(255,255,255,0.4)', backdropFilter: 'blur(6px)' }}>
        <div className="w-2.5 h-2.5 rounded-xl bg-blue-500 opacity-70" />
        <div className="flex-1 h-1 rounded-full" style={{ background: 'rgba(100,100,180,0.2)' }} />
        <div className="w-3 h-1.5 rounded-full" style={{ background: 'rgba(100,100,180,0.2)' }} />
      </div>
      {/* Glass summary */}
      <div className="mx-1 mt-1 h-4 rounded-xl border flex items-center px-1.5 gap-1.5 shrink-0"
        style={{ background: 'rgba(255,255,255,0.55)', borderColor: 'rgba(255,255,255,0.5)' }}>
        <div className="w-6 h-1 rounded-full" style={{ background: 'rgba(16,185,129,0.6)' }} />
        <div className="w-4 h-1 rounded-full" style={{ background: 'rgba(239,68,68,0.5)' }} />
      </div>
      {/* Glass cards */}
      {[1, 2, 3].map(i => (
        <div key={i} className="mx-1 mt-1.5 h-7 rounded-2xl border flex items-center px-1.5 gap-1.5 shrink-0"
          style={{ background: 'rgba(255,255,255,0.52)', borderColor: 'rgba(255,255,255,0.55)', boxShadow: '0 4px 12px rgba(100,100,200,0.08)' }}>
          <div className="w-3.5 h-3.5 rounded-xl shrink-0" style={{ background: 'rgba(200,200,230,0.6)' }} />
          <div className="flex-1">
            <div className="h-1.5 w-9 rounded-full mb-0.5" style={{ background: 'rgba(30,30,80,0.6)' }} />
            <div className="h-1 w-5 rounded-full" style={{ background: 'rgba(100,100,150,0.3)' }} />
          </div>
          <div className="h-2 w-5 rounded-full" style={{ background: 'rgba(100,130,220,0.5)' }} />
        </div>
      ))}
      {/* Glass bottom nav */}
      <div className="absolute bottom-0 left-0 right-0 h-5 border-t flex items-center justify-around px-1"
        style={{ background: 'rgba(255,255,255,0.6)', borderColor: 'rgba(255,255,255,0.45)', backdropFilter: 'blur(6px)' }}>
        {[1,2,3].map(i => (
          <div key={i} className="w-3.5 h-3.5 rounded-lg" style={{ background: i===2 ? 'rgba(100,130,220,0.7)' : 'rgba(180,180,220,0.3)' }} />
        ))}
      </div>
    </div>
  );
}

/* ── Main DesignStudioPage ──────────────────────────────────── */

export default function DesignStudioPage({
  currentLayout,
  previewLayout,
  onApply,
  onPreview,
  onBack,
}) {
  const [confirmLayout, setConfirmLayout] = useState(null);
  const activePreview = previewLayout || currentLayout;

  const handlePreview = (id) => {
    onPreview(id === currentLayout ? null : id);
  };

  const handleApplyConfirm = () => {
    if (!confirmLayout) return;
    onApply(confirmLayout.id);
    setConfirmLayout(null);
  };

  const handleResetToClassic = () => {
    setConfirmLayout({ id: 'classic', name: 'Classic', isReset: true });
  };

  return (
    <div className="min-h-screen bg-app-bg flex flex-col">
      {/* Page header */}
      <div className="bg-app-surface border-b border-app-border sticky top-0 z-10"
        style={{ paddingTop: 'max(env(safe-area-inset-top, 0px), 8px)' }}>
        <div className="flex items-center gap-3 px-4 h-14">
          <button onClick={onBack}
            className="w-9 h-9 rounded-xl bg-app-bg border border-app-border flex items-center justify-center text-t-secondary hover:bg-app-border active:scale-95 transition-all">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-[15px] font-bold text-t-primary leading-tight">Design Studio</h1>
            <p className="text-[11px] text-t-muted">Choose your workspace style</p>
          </div>
        </div>
      </div>

      <div className="flex-1 px-4 py-4 pb-28 space-y-4">
        {/* Current design badge */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-semibold text-t-muted uppercase tracking-wider">Current Design</span>
            <span className="px-2.5 py-1 rounded-full bg-accent text-white text-[11px] font-semibold">
              {LAYOUTS.find(l => l.id === currentLayout)?.name || 'Classic'}
            </span>
          </div>
          {currentLayout !== 'classic' && (
            <button onClick={handleResetToClassic}
              className="text-[11px] font-medium text-t-muted hover:text-t-secondary transition-colors px-2 py-1 rounded-lg hover:bg-app-surface">
              Reset to Classic
            </button>
          )}
        </div>

        {/* Layout cards */}
        <div className="space-y-3">
          {LAYOUTS.map((layout) => {
            const isSelected = currentLayout === layout.id;
            const isPreviewing = previewLayout === layout.id;
            const PreviewComponent = layout.preview;
            const Icon = layout.icon;

            return (
              <div key={layout.id}
                className={`rounded-2xl border overflow-hidden transition-all ${
                  isSelected
                    ? 'border-accent bg-accent-soft/30 shadow-md shadow-accent/10'
                    : 'border-app-border bg-app-surface hover:border-accent/40'
                }`}>
                <div className="flex gap-3 p-3">
                  {/* Miniature preview */}
                  <div className="w-[88px] h-[140px] rounded-xl overflow-hidden border border-app-border bg-slate-50 shrink-0">
                    <PreviewComponent />
                  </div>

                  {/* Info + actions */}
                  <div className="flex-1 flex flex-col justify-between min-w-0">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <div className="w-6 h-6 rounded-lg bg-accent-soft flex items-center justify-center shrink-0">
                          <Icon className="w-3.5 h-3.5 text-accent" />
                        </div>
                        <span className="text-[13px] font-bold text-t-primary leading-tight">{layout.name}</span>
                        {isSelected && (
                          <span className="ml-auto flex items-center gap-1 text-[10px] font-semibold text-accent shrink-0">
                            <Check className="w-3 h-3" />
                            Selected
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-t-secondary leading-snug mb-0.5">{layout.desc}</p>
                      <p className="text-[10px] text-t-muted italic">{layout.miniDesc}</p>
                    </div>

                    {/* Buttons */}
                    <div className="flex gap-2 mt-2.5">
                      {!isSelected && (
                        <button
                          onClick={() => handlePreview(layout.id)}
                          className={`flex-1 py-1.5 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1 transition-all active:scale-95 ${
                            isPreviewing
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-app-bg border border-app-border text-t-secondary hover:bg-app-border'
                          }`}>
                          <Eye className="w-3 h-3" />
                          {isPreviewing ? 'Previewing' : 'Preview'}
                        </button>
                      )}
                      {!isSelected && (
                        <button
                          onClick={() => setConfirmLayout(layout)}
                          className="flex-1 py-1.5 rounded-xl text-[11px] font-semibold bg-accent text-white flex items-center justify-center gap-1 transition-all active:scale-95 hover:opacity-90">
                          <Check className="w-3 h-3" />
                          Apply
                        </button>
                      )}
                      {isSelected && (
                        <div className="flex-1 py-1.5 rounded-xl text-[11px] font-semibold bg-accent-soft text-accent border border-accent/30 flex items-center justify-center gap-1">
                          <Check className="w-3 h-3" />
                          Active Design
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Theme independence note */}
        <div className="mt-2 p-3 rounded-xl bg-app-surface border border-app-border">
          <p className="text-[11px] text-t-muted leading-relaxed">
            <span className="font-semibold text-t-secondary">Design Studio is independent of your theme.</span>
            {' '}Mix any layout with any color theme — your data, payments, and labour records are never affected.
          </p>
        </div>
      </div>

      {/* Apply confirmation bottom sheet */}
      {confirmLayout && (
        <div className="fixed inset-0 z-50 flex items-end"
          onClick={(e) => { if (e.target === e.currentTarget) setConfirmLayout(null); }}>
          <div className="absolute inset-0 bg-black/40" onClick={() => setConfirmLayout(null)} />
          <div className="relative w-full bg-app-surface rounded-t-3xl border-t border-app-border px-5 pt-5 pb-8 animate-slide-up"
            style={{ paddingBottom: 'max(2rem, env(safe-area-inset-bottom, 2rem))' }}>
            <div className="w-10 h-1 rounded-full bg-app-border mx-auto mb-5" />
            <h3 className="text-[16px] font-bold text-t-primary mb-1">
              {confirmLayout.isReset ? 'Reset to Classic?' : `Apply ${confirmLayout.name}?`}
            </h3>
            <p className="text-[12px] text-t-secondary mb-5 leading-relaxed">
              {confirmLayout.isReset
                ? 'Layout will be restored to the original Classic design. Your theme and business data will not be affected.'
                : `This changes the layout of Z. Embroidery to ${confirmLayout.name}. Your business data and current theme will not be affected.`}
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmLayout(null)}
                className="flex-1 py-3 rounded-2xl bg-app-bg border border-app-border text-t-secondary text-[13px] font-semibold active:scale-95 transition-all">
                Cancel
              </button>
              <button
                onClick={handleApplyConfirm}
                className="flex-1 py-3 rounded-2xl bg-accent text-white text-[13px] font-bold active:scale-95 transition-all">
                {confirmLayout.isReset ? 'Reset to Classic' : `Apply ${confirmLayout.name}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
