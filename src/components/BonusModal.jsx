import React, { useState, useEffect } from 'react';
import { X, Gift, AlertTriangle } from 'lucide-react';

const BOUNCE_CSS = `
@keyframes modalBounce {
  0%   { transform: scale(0.4); opacity: 0; }
  55%  { transform: scale(1.08); opacity: 1; }
  75%  { transform: scale(0.95); }
  90%  { transform: scale(1.02); }
  100% { transform: scale(1); }
}
.bonus-modal-bounce { animation: modalBounce 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
`;

export default function BonusModal({ isOpen, onClose, onSave, workers = [], editingItem = null }) {
  const today = new Date().toISOString().slice(0, 10);
  const [worker, setWorker] = useState('');
  const [date, setDate] = useState(today);
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (editingItem) {
        setWorker(editingItem.labourName || workers[0]?.name || '');
        setDate(editingItem.date || today);
        setAmount(String(editingItem.bonusAmount || ''));
        setReason(editingItem.bonusReason || '');
      } else {
        setWorker(workers[0]?.name || '');
        setDate(today);
        setAmount('');
        setReason('');
      }
      setSaving(false);
    }
  }, [isOpen, editingItem]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isOpen) return null;

  const amountNum = Number(amount) || 0;
  const canSave = worker && date && amountNum > 0;

  const handleSave = async () => {
    if (!canSave || saving) return;
    setSaving(true);
    try {
      await onSave({ worker, date, amount: amountNum, reason: reason.trim(), ...(editingItem ? { id: editingItem.id } : {}) });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <style>{BOUNCE_CSS}</style>
      <div
        className="bonus-modal-bounce bg-white rounded-3xl shadow-2xl w-full max-w-sm border border-slate-100 flex flex-col max-h-[92vh]"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-4 rounded-t-3xl flex items-center justify-between text-white shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-white/20 rounded-xl">
              <Gift className="w-4 h-4" />
            </div>
            <h3 className="font-black text-base">{editingItem ? 'Edit Bonus / Incentive' : 'Add Bonus / Incentive'}</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-white/20 transition-colors cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 p-5 space-y-4">
          {editingItem?.settled ? (
            <div className="flex items-start gap-2 px-3 py-2.5 bg-amber-50 border border-amber-200 rounded-xl">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-[11px] text-amber-800 font-medium leading-snug">
                This record is part of a settled period. Editing it may affect the outstanding balance but will not reverse any payment already made.
              </p>
            </div>
          ) : (
            <p className="text-xs text-slate-500 bg-emerald-50 border border-emerald-100 rounded-xl px-3 py-2">
              Bonus / Incentive <strong>adds</strong> to the worker's payable. It will appear as a green entry and be included in the next settlement.
            </p>
          )}

          {/* Worker */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block">Worker</label>
            <select
              value={worker}
              onChange={e => setWorker(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-300 focus:border-emerald-400"
            >
              {workers.map(w => (
                <option key={w.name} value={w.name}>{w.name}</option>
              ))}
            </select>
          </div>

          {/* Date */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block">Date</label>
            <input
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-300 focus:border-emerald-400"
            />
          </div>

          {/* Amount */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block">Bonus Amount (₹)</label>
            <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 border-emerald-300 bg-emerald-50 focus-within:border-emerald-400">
              <span className="text-sm font-bold text-slate-500">₹</span>
              <input
                type="number"
                min={1}
                step={1}
                value={amount}
                onChange={e => setAmount(e.target.value)}
                placeholder="e.g. 500"
                className="flex-1 bg-transparent text-sm font-bold text-slate-800 focus:outline-none"
                autoFocus
              />
            </div>
          </div>

          {/* Reason */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block">Reason <span className="font-normal text-slate-400">(optional)</span></label>
            <input
              type="text"
              value={reason}
              onChange={e => setReason(e.target.value)}
              placeholder="e.g. Eid bonus, Festival incentive…"
              maxLength={100}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-300 focus:border-emerald-400"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 pb-5 pt-2 space-y-2 shrink-0">
          <button
            onClick={handleSave}
            disabled={!canSave || saving}
            className="w-full py-3.5 rounded-2xl text-sm font-black text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 shadow-lg shadow-emerald-200 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {saving ? 'Saving…' : editingItem ? `Save Changes (+₹${amountNum > 0 ? amountNum.toLocaleString('en-IN') : '0'})` : `Add +₹${amountNum > 0 ? amountNum.toLocaleString('en-IN') : '0'} Bonus`}
          </button>
          <button
            onClick={onClose}
            className="w-full py-2.5 rounded-xl text-sm font-semibold text-slate-500 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
