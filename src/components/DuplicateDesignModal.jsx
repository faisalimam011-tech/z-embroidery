import React from 'react';
import { X, AlertTriangle, AlertCircle, ExternalLink } from 'lucide-react';
import { getThumbUrl } from '../utils/supabaseStorage';

const MONTH_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function fmtDate(iso) {
  if (!iso) return '';
  const [, m, d] = iso.split('-');
  return `${d} ${MONTH_SHORT[Number(m) - 1]}`;
}

/**
 * DuplicateDesignModal — shown before saving when a new image looks similar to an
 * existing design. Uses pHash; no AI, no external API.
 *
 * Props:
 *   matches          [{work, slotIndex, similarity, thumbUrl}] — top 3 matches
 *   onContinue       () — user chose "Continue Anyway"
 *   onCancel         () — user chose "Cancel Upload"
 *   onViewExisting   (work) — user wants to see existing design (optional)
 */
export default function DuplicateDesignModal({ matches = [], onContinue, onCancel, onViewExisting }) {
  if (!matches.length) return null;

  const topMatch = matches[0];
  const isDuplicate = topMatch.similarity >= 92;
  const title = isDuplicate ? 'Possible Duplicate Design' : 'Similar Design Found';
  const subtitle = isDuplicate
    ? 'This design appears to already exist in the system.'
    : `${matches.length > 1 ? `${matches.length} similar designs were` : 'A similar design was'} found. Check before saving.`;

  return (
    <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center sm:p-4 bg-black/40">
      <div className="bg-app-surface rounded-t-3xl sm:rounded-3xl shadow-lg w-full sm:max-w-sm max-h-[94dvh] flex flex-col overflow-hidden animate-slide-up">

        {/* Drag handle (mobile bottom sheet) */}
        <div className="sm:hidden flex justify-center pt-3 shrink-0">
          <span className="w-10 h-1 rounded-full bg-field" />
        </div>

        {/* Header */}
        <div className="px-5 pt-4 pb-3 sm:pt-5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              isDuplicate ? 'bg-rose-50 text-rose-600' : 'bg-pop-soft text-pop-dark'
            }`}>
              {isDuplicate ? <AlertCircle className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-t-primary leading-tight">{title}</h3>
              <p className="text-xs text-t-muted leading-snug mt-0.5">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close"
            className="w-10 h-10 rounded-full bg-field text-t-secondary flex items-center justify-center shrink-0 active:scale-95 transition-transform cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Match list */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-2 space-y-3">
          {matches.map((match, idx) => {
            const w = match.work;
            const label = w.designNumber || w.compDesignNumber || null;
            const pct = match.similarity;

            return (
              <div
                key={`${w.id}-${match.slotIndex}`}
                className={`flex gap-3 p-3 rounded-2xl ${
                  pct >= 92 ? 'bg-rose-50' :
                  pct >= 84 ? 'bg-tint' :
                  'bg-field'
                }`}
              >
                {/* Thumbnail */}
                <div className="w-16 h-16 shrink-0 rounded-2xl overflow-hidden bg-app-surface">
                  {match.thumbUrl ? (
                    <img
                      src={match.thumbUrl}
                      alt="Existing design"
                      className="w-full h-full object-cover"
                      onError={e => { e.currentTarget.style.display = 'none'; }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-t-muted text-t10">No img</div>
                  )}
                </div>

                {/* Metadata */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <span className={`text-xs font-extrabold tabular-nums ${
                      pct >= 92 ? 'text-rose-600' : pct >= 84 ? 'text-pop-dark' : 'text-t-secondary'
                    }`}>
                      {pct}% similar
                    </span>
                    {idx === 0 && matches.length > 1 && (
                      <span className="text-t10 font-semibold bg-app-surface text-t-secondary px-2 py-0.5 rounded-full">Top match</span>
                    )}
                  </div>
                  <p className="text-sm font-bold text-t-primary truncate mt-0.5">{w.clientName || '—'}</p>
                  {w.date && <p className="text-xs text-t-secondary">{fmtDate(w.date)}</p>}
                  {w.addaNumber && (
                    <p className="text-xs text-t-secondary">Adaa #{w.addaNumber}</p>
                  )}
                  {label && (
                    <p className="text-t10 text-t-muted font-mono truncate">{label}</p>
                  )}

                  {onViewExisting && (
                    <button
                      type="button"
                      onClick={() => onViewExisting(w)}
                      className="mt-2 inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-app-surface text-accent text-xs font-semibold active:scale-95 transition-transform cursor-pointer"
                    >
                      <ExternalLink className="w-3 h-3" />
                      View Existing
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-5 pt-4 pb-safe-bottom flex gap-3 shrink-0">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-3 rounded-full bg-field text-t-primary text-sm font-semibold active:scale-95 transition-all cursor-pointer"
          >
            Cancel Upload
          </button>
          <button
            type="button"
            onClick={onContinue}
            className="flex-1 py-3 rounded-full bg-accent text-accent-text text-sm font-semibold active:scale-95 transition-all cursor-pointer"
          >
            Continue Anyway
          </button>
        </div>
      </div>
    </div>
  );
}
