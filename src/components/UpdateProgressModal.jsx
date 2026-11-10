import React, { useState, useEffect } from 'react';
import { X, Check, TrendingUp, AlertCircle } from 'lucide-react';

export default function UpdateProgressModal({ isOpen, onClose, item, onSave }) {
  const [completedPieces, setCompletedPieces] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const totalPieces = Number(item?.pieces) || 0;

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setIsSubmitting(false);
    setCompletedPieces(item?.completedPieces != null ? String(item.completedPieces) : '');
  }, [isOpen, item]);

  if (!isOpen || !item) return null;

  const completed = completedPieces === '' ? null : Number(completedPieces);
  const isValid = completed === null || (completed >= 0 && completed <= totalPieces);
  const progress = totalPieces > 0 && completed != null
    ? Math.min(Math.round((completed / totalPieces) * 100), 100)
    : null;
  const remaining = completed != null ? Math.max(totalPieces - completed, 0) : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    const val = completedPieces === '' ? null : Number(completedPieces);
    if (val !== null && (val < 0 || val > totalPieces)) {
      setError(`Must be between 0 and ${totalPieces}`);
      return;
    }
    setIsSubmitting(true);
    const ok = await onSave(item.id, val);
    setIsSubmitting(false);
    if (ok !== false) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/40">
      <div
        className="bg-app-surface rounded-t-3xl sm:rounded-3xl shadow-lg w-full sm:max-w-sm overflow-hidden animate-slide-up"
        onClick={e => e.stopPropagation()}
      >
        {/* Drag handle (mobile bottom sheet) */}
        <div className="sm:hidden flex justify-center pt-3">
          <span className="w-10 h-1 rounded-full bg-field" />
        </div>

        {/* Header */}
        <div className="px-5 pt-4 pb-3 sm:pt-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-pop-soft text-pop-dark flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-base font-bold text-t-primary leading-tight">Update Progress</p>
              <p className="text-xs text-t-muted truncate">{item.clientName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-10 h-10 rounded-full bg-field text-t-secondary flex items-center justify-center shrink-0 active:scale-95 transition-transform cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-5 pt-2 pb-safe-bottom space-y-4">
          {/* Order summary */}
          <div className="flex items-center justify-between px-4 py-3 bg-tint rounded-2xl">
            <span className="text-xs text-t-secondary font-medium">Total Pieces</span>
            <span className="text-sm font-bold text-t-primary">{totalPieces.toLocaleString('en-IN')} pcs</span>
          </div>

          {/* Completed Pieces Input */}
          <div>
            <label className="block text-xs font-semibold text-t-secondary mb-1.5">
              Completed Pieces
            </label>
            <input
              type="number"
              min="0"
              max={totalPieces}
              step="1"
              value={completedPieces}
              onChange={e => { setCompletedPieces(e.target.value); setError(''); }}
              placeholder={`0 – ${totalPieces.toLocaleString('en-IN')}`}
              autoFocus
              className={`w-full bg-field text-t-primary rounded-xl px-4 py-3 text-sm font-semibold placeholder:text-t-muted placeholder:font-normal focus:outline-none transition-colors${error ? ' outline outline-2 outline-rose-300' : ''}`}
            />
            {error && (
              <p className="text-xs text-rose-600 mt-1.5 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3.5 h-3.5" /> {error}
              </p>
            )}
          </div>

          {/* Live progress preview */}
          {completed != null && totalPieces > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-t-secondary">{completed.toLocaleString('en-IN')} / {totalPieces.toLocaleString('en-IN')} pcs</span>
                <span className={`${progress === 100 ? 'text-emerald-700' : 'text-pop-dark'}`}>{progress}%</span>
              </div>
              <div className="h-2.5 bg-field rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${progress === 100 ? 'bg-emerald-500' : 'bg-pop'}`}
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-xs text-t-muted">
                {remaining === 0 ? '✓ All pieces completed' : `${remaining.toLocaleString('en-IN')} pcs remaining`}
              </p>
            </div>
          )}

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 rounded-full bg-field text-t-primary text-sm font-semibold active:scale-95 transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !isValid}
              className={`flex-1 px-4 py-3 rounded-full text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
                isSubmitting || !isValid
                  ? 'bg-field text-t-muted cursor-not-allowed'
                  : 'bg-accent text-accent-text active:scale-95'
              }`}
            >
              <Check className="w-4 h-4" />
              <span>{isSubmitting ? 'Saving...' : 'Save Progress'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
