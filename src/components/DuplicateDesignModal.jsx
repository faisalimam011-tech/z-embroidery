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
    <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/70 backdrop-blur-xs">
      <div className="bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl w-full sm:max-w-sm border border-slate-100 overflow-hidden animate-in fade-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200">

        {/* Header */}
        <div className={`px-5 py-3.5 flex items-center justify-between text-white ${
          isDuplicate ? 'bg-gradient-to-r from-rose-600 to-orange-500' : 'bg-gradient-to-r from-amber-500 to-orange-400'
        }`}>
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-white/20 rounded-lg">
              {isDuplicate ? <AlertCircle className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            </div>
            <div>
              <h3 className="font-bold text-sm leading-tight">{title}</h3>
              <p className="text-xs text-white/80 leading-tight mt-0.5">{subtitle}</p>
            </div>
          </div>
          <button onClick={onCancel} className="p-1.5 rounded-full hover:bg-white/20 transition-colors cursor-pointer shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Match list */}
        <div className="max-h-[52vh] overflow-y-auto px-4 py-3 space-y-3">
          {matches.map((match, idx) => {
            const w = match.work;
            const label = w.designNumber || w.compDesignNumber || null;
            const pct = match.similarity;

            return (
              <div
                key={`${w.id}-${match.slotIndex}`}
                className={`flex gap-3 p-3 rounded-2xl border ${
                  pct >= 92 ? 'border-rose-200 bg-rose-50/50' :
                  pct >= 84 ? 'border-amber-200 bg-amber-50/50' :
                  'border-slate-200 bg-slate-50/50'
                }`}
              >
                {/* Thumbnail */}
                <div className="w-16 h-16 shrink-0 rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                  {match.thumbUrl ? (
                    <img
                      src={match.thumbUrl}
                      alt="Existing design"
                      className="w-full h-full object-cover"
                      onError={e => { e.currentTarget.style.display = 'none'; }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-300 text-[10px]">No img</div>
                  )}
                </div>

                {/* Metadata */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <span className={`text-xs font-extrabold tabular-nums ${
                      pct >= 92 ? 'text-rose-600' : pct >= 84 ? 'text-amber-600' : 'text-slate-600'
                    }`}>
                      {pct}% similar
                    </span>
                    {idx === 0 && matches.length > 1 && (
                      <span className="text-[9px] font-semibold bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-md">Top match</span>
                    )}
                  </div>
                  <p className="text-sm font-bold text-slate-800 truncate mt-0.5">{w.clientName || '—'}</p>
                  {w.date && <p className="text-[11px] text-slate-500">{fmtDate(w.date)}</p>}
                  {w.addaNumber && (
                    <p className="text-[11px] text-slate-500">Adaa #{w.addaNumber}</p>
                  )}
                  {label && (
                    <p className="text-[10px] text-slate-400 font-mono truncate">{label}</p>
                  )}

                  {onViewExisting && (
                    <button
                      type="button"
                      onClick={() => onViewExisting(w)}
                      className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-sky-600 hover:text-sky-700 cursor-pointer"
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
        <div className="px-4 pb-5 pt-2 flex gap-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer border border-slate-200"
          >
            Cancel Upload
          </button>
          <button
            type="button"
            onClick={onContinue}
            className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white bg-sky-600 hover:bg-sky-700 shadow-md shadow-sky-200 transition-colors cursor-pointer active:scale-95"
          >
            Continue Anyway
          </button>
        </div>
      </div>
    </div>
  );
}
