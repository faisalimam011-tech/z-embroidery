import React, { useState, useEffect } from 'react';
import { X, Gift, AlertTriangle } from 'lucide-react';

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

  const labelCls = 'block text-xs font-medium text-t-muted mb-1.5';

  return (
    <div
      className="fixed inset-0 z-[65] flex items-end sm:items-center justify-center sm:p-4 bg-black/40"
      onClick={onClose}
    >
      <div
        className="bg-app-surface rounded-t-3xl sm:rounded-3xl shadow-lg w-full sm:max-w-sm flex flex-col max-h-[92vh] animate-slide-up"
        onClick={e => e.stopPropagation()}
      >
        {/* Drag handle (mobile only) */}
        <div className="flex justify-center pt-3 sm:hidden shrink-0">
          <div className="w-10 h-1 rounded-full bg-field" />
        </div>

        {/* Header */}
        <div className="px-5 pt-4 pb-1 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
              <Gift className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-t-primary truncate">{editingItem ? 'Edit Bonus / Incentive' : 'Add Bonus / Incentive'}</h3>
          </div>
          <button onClick={onClose} className="w-9 h-9 flex items-center justify-center rounded-full bg-field text-t-secondary active:scale-95 transition-all cursor-pointer shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 p-5 space-y-4">
          {editingItem?.settled ? (
            <div className="flex items-start gap-3 px-3.5 py-3 bg-tint rounded-2xl">
              <div className="w-8 h-8 rounded-xl bg-app-surface text-pop-dark flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <p className="text-xs text-t-primary font-medium leading-snug pt-0.5">
                This record is part of a settled period. Editing it may affect the outstanding balance but will not reverse any payment already made.
              </p>
            </div>
          ) : (
            <p className="text-xs text-t-secondary bg-emerald-50 rounded-2xl px-4 py-3 leading-relaxed">
              Bonus / Incentive <strong>adds</strong> to the worker's payable. It will appear as a green entry and be included in the next settlement.
            </p>
          )}

          {/* Worker */}
          <div>
            <label className={labelCls}>Worker</label>
            <select
              value={worker}
              onChange={e => setWorker(e.target.value)}
              className="w-full px-4 py-3 rounded-xl text-sm text-t-primary focus:outline-none"
            >
              {workers.map(w => (
                <option key={w.name} value={w.name}>{w.name}</option>
              ))}
            </select>
          </div>

          {/* Date */}
          <div>
            <label className={labelCls}>Date</label>
            <input
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              className="w-full px-4 py-3 rounded-xl text-sm text-t-primary focus:outline-none"
            />
          </div>

          {/* Amount */}
          <div>
            <label className={labelCls}>Bonus Amount (₹)</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-t-muted">₹</span>
              <input
                type="number"
                min={1}
                step={1}
                value={amount}
                onChange={e => setAmount(e.target.value)}
                placeholder="e.g. 500"
                className="w-full pl-9 pr-4 py-3 rounded-xl text-base font-bold text-t-primary focus:outline-none"
                autoFocus
              />
            </div>
          </div>

          {/* Reason */}
          <div>
            <label className={labelCls}>Reason <span className="font-normal text-t-muted">(optional)</span></label>
            <input
              type="text"
              value={reason}
              onChange={e => setReason(e.target.value)}
              placeholder="e.g. Eid bonus, Festival incentive…"
              maxLength={100}
              className="w-full px-4 py-3 rounded-xl text-sm text-t-primary focus:outline-none"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 pb-6 pt-2 space-y-2 shrink-0">
          <button
            onClick={handleSave}
            disabled={!canSave || saving}
            className="w-full py-3.5 rounded-full text-sm font-semibold bg-accent text-accent-text active:scale-95 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {saving ? 'Saving…' : editingItem ? `Save Changes (+₹${amountNum > 0 ? amountNum.toLocaleString('en-IN') : '0'})` : `Add +₹${amountNum > 0 ? amountNum.toLocaleString('en-IN') : '0'} Bonus`}
          </button>
          <button
            onClick={onClose}
            className="w-full py-3 rounded-full text-sm font-semibold bg-field text-t-primary active:scale-95 transition-all cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
