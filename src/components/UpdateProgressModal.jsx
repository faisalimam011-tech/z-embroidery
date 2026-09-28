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
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs">
      <div
        className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-100 w-full max-w-sm overflow-hidden animate-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-violet-600 to-indigo-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-white/20 rounded-xl">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <p className="font-bold text-sm leading-tight">Update Progress</p>
              <p className="text-[11px] text-violet-100 truncate max-w-[180px]">{item.clientName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/20 text-white/80 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Order summary */}
          <div className="flex items-center justify-between px-3.5 py-2.5 bg-slate-50 rounded-2xl border border-slate-200">
            <span className="text-xs text-slate-500 font-medium">Total Pieces</span>
            <span className="text-sm font-bold text-slate-800">{totalPieces.toLocaleString('en-IN')} pcs</span>
          </div>

          {/* Completed Pieces Input */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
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
              className={`w-full px-4 py-3 rounded-xl border text-sm font-semibold focus:outline-none transition-all ${
                error ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300 focus:border-violet-500 focus:ring-2 focus:ring-violet-100'
              }`}
            />
            {error && (
              <p className="text-xs text-rose-500 mt-1 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3.5 h-3.5" /> {error}
              </p>
            )}
          </div>

          {/* Live progress preview */}
          {completed != null && totalPieces > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-slate-600">{completed.toLocaleString('en-IN')} / {totalPieces.toLocaleString('en-IN')} pcs</span>
                <span className={`${progress === 100 ? 'text-emerald-700' : 'text-violet-700'}`}>{progress}%</span>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${progress === 100 ? 'bg-emerald-500' : 'bg-violet-500'}`}
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500">
                {remaining === 0 ? '✓ All pieces completed' : `${remaining.toLocaleString('en-IN')} pcs remaining`}
              </p>
            </div>
          )}

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 border border-slate-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !isValid}
              className={`flex-1 px-4 py-2.5 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2 transition-all ${
                isSubmitting || !isValid
                  ? 'bg-slate-300 cursor-not-allowed'
                  : 'bg-violet-600 hover:bg-violet-700 active:scale-95 shadow-sm shadow-violet-200'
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
