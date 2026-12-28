import React, { useState } from 'react';
import { ChevronLeft, Check, Eye, Hexagon, Layers2, Minus, Newspaper, Palette, Plus, RotateCcw, Sparkles, SquareStack, Type } from 'lucide-react';

// Each layout restyles the WHOLE app (corners, spacing, outlines, shadows, card colours, page tone, summary cards).
const LAYOUTS = [
  {
    id: 'studio',
    name: 'Flat Studio',
    icon: Sparkles,
    desc: 'Navy hero cards, warm cream cards and amber highlights',
    miniDesc: 'Flat, calm, easy to scan',
    traits: ['Round corners', 'Cream + white cards', 'Soft outlines'],
    preview: StudioMini,
  },
  {
    id: 'classic',
    name: 'Classic',
    icon: SquareStack,
    desc: 'Crisp white cards with clear outlines on a light page',
    miniDesc: 'Familiar, reliable, balanced',
    traits: ['Small corners', 'Clear outlines', 'Grey + white cards'],
    preview: ClassicMini,
  },
  {
    id: 'modern',
    name: 'Modern Cards',
    icon: Layers2,
    desc: 'Very round, roomy cards that float on soft shadows',
    miniDesc: 'Rounded, airy, premium feel',
    traits: ['Extra round', 'Roomy spacing', 'Floating shadows'],
    preview: ModernMini,
  },
  {
    id: 'newsprint',
    name: 'Newsprint',
    icon: Newspaper,
    desc: 'Razor-sharp edges and hairline grid — clean editorial newspaper look',
    miniDesc: 'Structured, editorial, precise',
    traits: ['Zero rounding', 'Hairline grid', 'Bright white page'],
    preview: NewsprintMini,
  },
  {
    id: 'bubble',
    name: 'Bubble Cards',
    icon: Hexagon,
    desc: 'Fully pill-shaped cards that float on deep shadows — soft and playful',
    miniDesc: 'Pill shapes, airy, floating',
    traits: ['Pill shape', 'No borders', 'Deep shadows'],
    preview: BubbleMini,
  },
];

/* ── Miniature layout previews (88 x 140 phone mock, flat palette) ───────── */

function MiniNav({ fab = false }) {
  return (
    <div className="absolute bottom-0 left-0 right-0 h-[18px] bg-app-surface rounded-t-lg flex items-center justify-around px-1.5 shrink-0">
      <div className="w-2 h-2 rounded-[3px] bg-accent" />
      <div className="w-2 h-2 rounded-[3px] bg-field" />
      {fab ? (
        <div className="w-[15px] h-[15px] -mt-2.5 rounded-full bg-pop flex items-center justify-center relative">
          <div className="w-[7px] h-[1.5px] rounded-full bg-white" />
          <div className="absolute w-[1.5px] h-[7px] rounded-full bg-white" />
        </div>
      ) : (
        <div className="w-2 h-2 rounded-[3px] bg-field" />
      )}
      <div className="w-2 h-2 rounded-[3px] bg-field" />
      <div className="w-2 h-2 rounded-[3px] bg-field" />
    </div>
  );
}

function StudioMini() {
  return (
    <div className="w-full h-full bg-app-bg relative overflow-hidden">
      {/* Greeting */}
      <div className="px-2 pt-2.5 flex items-start justify-between">
        <div>
          <div className="h-1.5 w-11 rounded-full bg-accent mb-[3px]" />
          <div className="h-1.5 w-8 rounded-full bg-pop" />
        </div>
        <div className="w-2 h-2 rounded-full bg-pop" />
      </div>
      {/* Navy hero card with amber ring + pill */}
      <div className="mx-1.5 mt-2 h-[34px] rounded-xl bg-hero flex items-center px-2 gap-1.5">
        <div className="flex-1 min-w-0">
          <div className="h-[3px] w-9 rounded-full bg-white/80 mb-[3px]" />
          <div className="h-[3px] w-6 rounded-full bg-white/50 mb-1.5" />
          <div className="h-2 w-8 rounded-full bg-pop" />
        </div>
        <svg viewBox="0 0 24 24" className="w-[22px] h-[22px] shrink-0 -rotate-90" fill="none" strokeWidth="3.5">
          <circle cx="12" cy="12" r="9" stroke="rgba(255,255,255,0.22)" />
          <circle cx="12" cy="12" r="9" className="text-pop" stroke="currentColor" strokeLinecap="round" strokeDasharray="45 57" />
        </svg>
      </div>
      {/* Section title */}
      <div className="px-2 mt-2.5">
        <div className="h-[3px] w-12 rounded-full bg-accent" />
      </div>
      {/* Cream + white + navy cards */}
      <div className="px-1.5 mt-1.5 grid grid-cols-2 gap-1">
        <div className="h-[22px] rounded-lg bg-app-surface p-1">
          <div className="h-[2px] w-5 rounded-full bg-blue-500 mb-[2px]" />
          <div className="h-[2px] w-3 rounded-full bg-field" />
        </div>
        <div className="h-[34px] row-span-2 rounded-lg bg-tint p-1">
          <div className="h-[2px] w-5 rounded-full bg-blue-500 mb-[2px]" />
          <div className="h-[2px] w-3 rounded-full bg-amber-300 mb-1.5" />
          <div className="h-3.5 rounded-md bg-amber-200" />
        </div>
        <div className="h-[22px] rounded-lg bg-tint p-1">
          <div className="h-[2px] w-5 rounded-full bg-blue-500 mb-[2px]" />
          <div className="h-[2px] w-3 rounded-full bg-amber-300" />
        </div>
      </div>
      <MiniNav fab />
    </div>
  );
}

function ClassicMini() {
  return (
    <div className="w-full h-full bg-app-bg relative overflow-hidden">
      {/* Header */}
      <div className="h-5 bg-app-surface flex items-center px-1.5 gap-1">
        <div className="w-2.5 h-2.5 rounded-md bg-accent" />
        <div className="flex-1 h-1 rounded-full bg-field" />
        <div className="w-3 h-1.5 rounded-full bg-field" />
      </div>
      {/* Summary strip */}
      <div className="mx-1 mt-1 h-4 bg-app-surface rounded-lg flex items-center px-1.5 gap-1.5">
        <div className="w-7 h-1 rounded-full bg-emerald-400" />
        <div className="w-5 h-1 rounded-full bg-rose-400" />
        <div className="flex-1" />
        <div className="w-5 h-1.5 rounded-full bg-tint" />
      </div>
      {/* Cards */}
      {[1, 2, 3].map(i => (
        <div key={i} className="mx-1 mt-1 h-7 bg-app-surface rounded-xl flex items-center px-1.5 gap-1.5">
          <div className="w-3.5 h-3.5 rounded-lg bg-tint shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="h-1.5 w-9 rounded-full bg-accent mb-0.5" />
            <div className="h-1 w-6 rounded-full bg-field" />
          </div>
          <div className="h-2 w-5 rounded-full bg-amber-300" />
        </div>
      ))}
      <MiniNav />
    </div>
  );
}

function ModernMini() {
  return (
    <div className="w-full h-full bg-app-bg relative overflow-hidden">
      {/* Header */}
      <div className="h-5 bg-app-surface flex items-center px-1.5 gap-1">
        <div className="w-2.5 h-2.5 rounded-full bg-accent" />
        <div className="flex-1 h-1 rounded-full bg-field" />
        <div className="w-3 h-1.5 rounded-full bg-field" />
      </div>
      {/* Metric pills */}
      <div className="mx-1 mt-1 flex gap-1">
        <div className="flex-1 h-4 bg-app-surface rounded-xl flex items-center justify-center">
          <div className="h-1.5 w-6 rounded-full bg-blue-500" />
        </div>
        <div className="flex-1 h-4 bg-emerald-50 rounded-xl flex items-center justify-center">
          <div className="h-1.5 w-5 rounded-full bg-emerald-400" />
        </div>
        <div className="flex-1 h-4 bg-rose-50 rounded-xl flex items-center justify-center">
          <div className="h-1.5 w-4 rounded-full bg-rose-400" />
        </div>
      </div>
      {/* Spacious rounded cards */}
      {[1, 2].map(i => (
        <div key={i} className={`mx-1 mt-1.5 rounded-2xl p-1.5 ${i === 1 ? 'bg-app-surface' : 'bg-tint'}`}>
          <div className="flex items-start gap-1.5">
            <div className="w-5 h-5 rounded-xl bg-field shrink-0" />
            <div className="flex-1">
              <div className="h-1.5 w-10 rounded-full bg-accent mb-1" />
              <div className="h-1 w-7 rounded-full bg-field" />
            </div>
            <div className="h-2 w-5 rounded-full bg-amber-400" />
          </div>
          <div className="mt-1.5 flex gap-1">
            <div className="flex-1 h-1 rounded-full bg-field" />
            <div className="flex-1 h-1 rounded-full bg-field" />
            <div className="flex-1 h-1 rounded-full bg-amber-300" />
          </div>
        </div>
      ))}
      <MiniNav />
    </div>
  );
}

function NewsprintMini() {
  return (
    <div className="w-full h-full relative overflow-hidden" style={{ background: '#fff' }}>
      {/* Thin header with hard lines */}
      <div className="h-[14px] bg-app-surface flex items-center px-1.5 gap-1" style={{ borderBottom: '1.5px solid rgba(0,0,0,0.18)' }}>
        <div className="w-[14px] h-[6px] bg-accent shrink-0" style={{ borderRadius: '1px' }} />
        <div className="flex-1 h-[1px] bg-field" />
        <div className="w-3 h-[1px] bg-field" />
      </div>
      {/* KPI summary bar — hairline bordered */}
      <div className="mx-1 mt-0.5 h-[12px] bg-app-surface flex items-center px-1 gap-1" style={{ border: '1px solid rgba(0,0,0,0.14)', borderRadius: '2px' }}>
        <div className="h-[1.5px] w-6 rounded-full bg-emerald-500" />
        <div className="h-[1.5px] w-4 rounded-full bg-rose-400" />
        <div className="flex-1" />
        <div className="h-[1.5px] w-3 bg-accent/60 rounded-full" />
      </div>
      {/* Dense ruled rows */}
      {[1, 2, 3, 4, 5].map(i => (
        <div key={i} className="mx-1 mt-0.5 h-[16px] flex items-center px-1 gap-1" style={{ background: i % 2 ? '#fff' : 'rgb(var(--n-50, 248 248 248))', border: '1px solid rgba(0,0,0,0.1)', borderRadius: '1px' }}>
          <div className="w-2 h-2 bg-field shrink-0" style={{ borderRadius: '1px' }} />
          <div className="flex-1">
            <div className="h-[1.5px] w-7 rounded-full bg-accent" />
          </div>
          <div className="h-[3px] w-3 rounded-full bg-pop" />
        </div>
      ))}
      <MiniNav />
    </div>
  );
}

function BubbleMini() {
  return (
    <div className="w-full h-full bg-app-bg relative overflow-hidden">
      {/* Pill header */}
      <div className="h-5 bg-app-surface flex items-center px-2 gap-1" style={{ borderRadius: '0' }}>
        <div className="w-3 h-3 rounded-full bg-accent shrink-0" />
        <div className="flex-1 h-1.5 rounded-full bg-field" />
        <div className="w-4 h-3 rounded-full bg-field" />
      </div>
      {/* Pill metric row */}
      <div className="px-1.5 mt-1.5 flex gap-1">
        <div className="flex-1 h-5 rounded-full bg-app-surface flex items-center justify-center">
          <div className="h-1.5 w-5 rounded-full bg-blue-500" />
        </div>
        <div className="flex-1 h-5 rounded-full bg-tint flex items-center justify-center">
          <div className="h-1.5 w-4 rounded-full bg-pop" />
        </div>
      </div>
      {/* Pill-shaped floating cards */}
      {[1, 2].map(i => (
        <div key={i} className={`mx-1.5 mt-2 rounded-full flex items-center px-2 gap-1.5 ${i === 1 ? 'h-[28px] bg-app-surface' : 'h-[28px] bg-tint'}`}
          style={{ boxShadow: '0 6px 16px -4px rgba(0,0,0,0.22)' }}>
          <div className="w-4 h-4 rounded-full bg-accent/20 shrink-0 flex items-center justify-center">
            <div className="w-1.5 h-1.5 rounded-full bg-accent" />
          </div>
          <div className="flex-1">
            <div className="h-1.5 w-9 rounded-full bg-accent mb-[2px]" />
            <div className="h-1 w-5 rounded-full bg-field" />
          </div>
          <div className="h-2 w-5 rounded-full bg-pop" />
        </div>
      ))}
      <MiniNav />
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
  fontScale = 1,
  onFontScaleChange,
  onFontScaleReset,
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
    setConfirmLayout({ id: 'studio', name: 'Flat Studio', isReset: true });
  };

  const currentMeta = LAYOUTS.find(l => l.id === currentLayout) || LAYOUTS[0];
  const CurrentIcon = currentMeta.icon;

  return (
    <div className="min-h-screen bg-app-bg flex flex-col">
      {/* Page header */}
      <div className="bg-app-bg sticky top-0 z-10"
        style={{ paddingTop: 'max(env(safe-area-inset-top, 0px), 8px)' }}>
        <div className="flex items-center gap-3 px-4 h-16">
          <button onClick={onBack}
            className="w-10 h-10 rounded-full bg-app-surface flex items-center justify-center text-accent active:scale-95 transition-all">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-t-primary leading-tight">Design Studio</h1>
            <p className="text-xs text-t-muted">Choose your workspace style</p>
          </div>
        </div>
      </div>

      <div className="flex-1 px-4 pt-1 pb-28 space-y-5">
        {/* Current design hero */}
        <div className="bg-hero text-hero-text rounded-3xl p-5 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/10 text-pop flex items-center justify-center shrink-0">
              <CurrentIcon className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-t11 font-semibold text-white/70 uppercase tracking-wider">Current Design</p>
              <p className="text-lg font-bold leading-tight truncate">
                {LAYOUTS.find(l => l.id === currentLayout)?.name || 'Flat Studio'}
              </p>
            </div>
          </div>
          {currentLayout !== 'studio' && (
            <button onClick={handleResetToClassic}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-full bg-pop text-white text-sm font-semibold active:scale-95 transition-all">
              <RotateCcw className="w-4 h-4" />
              Reset to Flat Studio
            </button>
          )}
        </div>

        {/* Text size — scales every piece of text in the app */}
        {onFontScaleChange && (
          <div className="bg-app-surface rounded-3xl p-4 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
                <Type className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-t-primary leading-tight">Text Size</p>
                <p className="text-xs text-t-muted mt-0.5">Makes all text in the app larger or smaller</p>
              </div>
              {fontScale !== 1 && onFontScaleReset && (
                <button type="button" onClick={onFontScaleReset}
                  className="px-3 py-1.5 rounded-full bg-field text-xs font-semibold text-t-primary active:scale-95 transition-all">
                  Reset
                </button>
              )}
            </div>
            <div className="flex items-center gap-3 bg-field rounded-2xl p-2">
              <button type="button" onClick={() => onFontScaleChange(-1)} aria-label="Decrease text size"
                className="w-12 h-12 rounded-full bg-app-surface text-accent flex items-center justify-center active:scale-90 transition-transform">
                <Minus className="w-5 h-5" strokeWidth={2.5} />
              </button>
              <div className="flex-1 text-center">
                <p className="text-lg font-bold text-t-primary leading-tight">Aa · {Math.round(fontScale * 100)}%</p>
                <p className="text-xs text-t-muted">Sample text at this size</p>
              </div>
              <button type="button" onClick={() => onFontScaleChange(1)} aria-label="Increase text size"
                className="w-12 h-12 rounded-full bg-accent text-accent-text flex items-center justify-center active:scale-90 transition-transform">
                <Plus className="w-5 h-5" strokeWidth={2.5} />
              </button>
            </div>
          </div>
        )}

        {/* Layout cards */}
        <div className="space-y-3">
          {LAYOUTS.map((layout) => {
            const isSelected = currentLayout === layout.id;
            const isPreviewing = previewLayout === layout.id;
            const PreviewComponent = layout.preview;
            const Icon = layout.icon;

            return (
              <div key={layout.id}
                className={`rounded-3xl overflow-hidden transition-colors ${
                  isSelected ? 'bg-tint' : 'bg-app-surface'
                }`}>
                <div className="flex gap-4 p-4">
                  {/* Miniature preview */}
                  <div className="w-[88px] h-[140px] rounded-2xl overflow-hidden bg-app-bg shrink-0">
                    <PreviewComponent />
                  </div>

                  {/* Info + actions */}
                  <div className="flex-1 flex flex-col justify-between min-w-0">
                    <div>
                      <div className="flex items-center gap-2 mb-1.5">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          isSelected ? 'bg-hero text-pop' : 'bg-tint text-accent'
                        }`}>
                          <Icon className="w-[18px] h-[18px]" />
                        </div>
                        <span className="text-sm font-bold text-t-primary leading-tight">{layout.name}</span>
                      </div>
                      <p className="text-xs text-t-secondary leading-snug mb-1.5">{layout.desc}</p>
                      <div className="flex flex-wrap gap-1">
                        {layout.traits.map(trait => (
                          <span key={trait} className="px-2 py-0.5 rounded-full bg-field text-t11 font-semibold text-t-secondary">{trait}</span>
                        ))}
                      </div>
                    </div>

                    {/* Buttons */}
                    <div className="flex gap-2 mt-3">
                      {!isSelected && (
                        <button
                          onClick={() => handlePreview(layout.id)}
                          className={`flex-1 min-h-[40px] px-2 rounded-full text-xs font-semibold flex items-center justify-center gap-1 transition-all active:scale-95 ${
                            isPreviewing
                              ? 'bg-pop-soft text-pop-dark'
                              : 'bg-field text-t-primary'
                          }`}>
                          <Eye className="w-3.5 h-3.5" />
                          {isPreviewing ? 'Previewing' : 'Preview'}
                        </button>
                      )}
                      {!isSelected && (
                        <button
                          onClick={() => setConfirmLayout(layout)}
                          className="flex-1 min-h-[40px] px-2 rounded-full text-xs font-semibold bg-accent text-accent-text flex items-center justify-center gap-1 transition-all active:scale-95">
                          <Check className="w-3.5 h-3.5" />
                          Apply
                        </button>
                      )}
                      {isSelected && (
                        <div className="flex-1 min-h-[40px] px-2 rounded-full text-xs font-semibold bg-app-surface text-accent flex items-center justify-center gap-1">
                          <Check className="w-3.5 h-3.5" />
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
        <div className="p-4 rounded-2xl bg-tint flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-app-surface text-accent flex items-center justify-center shrink-0">
            <Palette className="w-5 h-5" />
          </div>
          <p className="text-xs text-t-secondary leading-relaxed pt-0.5">
            <span className="font-semibold text-t-primary">Design Studio is independent of your theme.</span>
            {' '}Mix any layout with any color theme — your data, payments, and labour records are never affected.
          </p>
        </div>
      </div>

      {/* Apply confirmation bottom sheet */}
      {confirmLayout && (
        <div className="fixed inset-0 z-50 flex items-end"
          onClick={(e) => { if (e.target === e.currentTarget) setConfirmLayout(null); }}>
          <div className="absolute inset-0 bg-black/40" onClick={() => setConfirmLayout(null)} />
          <div className="relative w-full bg-app-surface rounded-t-3xl shadow-lg px-5 pt-3 pb-8 animate-slide-up"
            style={{ paddingBottom: 'max(2rem, env(safe-area-inset-bottom, 2rem))' }}>
            <div className="w-10 h-1 rounded-full bg-field mx-auto mb-5" />
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
                {confirmLayout.isReset ? <RotateCcw className="w-5 h-5" /> : <Sparkles className="w-5 h-5" />}
              </div>
              <h3 className="text-base font-bold text-t-primary">
                {confirmLayout.isReset ? 'Reset to Flat Studio?' : `Apply ${confirmLayout.name}?`}
              </h3>
            </div>
            <p className="text-sm text-t-secondary mb-5 leading-relaxed">
              {confirmLayout.isReset
                ? 'Layout will be restored to the default Flat Studio design. Your theme and business data will not be affected.'
                : `This changes the layout of Z. Embroidery to ${confirmLayout.name}. Your business data and current theme will not be affected.`}
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmLayout(null)}
                className="flex-1 py-3 rounded-full bg-field text-t-primary text-sm font-semibold active:scale-95 transition-all">
                Cancel
              </button>
              <button
                onClick={handleApplyConfirm}
                className="flex-1 py-3 rounded-full bg-accent text-accent-text text-sm font-semibold active:scale-95 transition-all">
                {confirmLayout.isReset ? 'Reset to Flat Studio' : `Apply ${confirmLayout.name}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
