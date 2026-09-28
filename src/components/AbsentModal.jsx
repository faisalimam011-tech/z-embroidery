import React, { useState, useEffect } from 'react';
import { X, Ban, AlertCircle, User } from 'lucide-react';

export default function AbsentModal({ isOpen, onClose, onSave, labourName = 'Dilshad', workers = [] }) {
  const today = new Date().toISOString().slice(0, 10);
  const [selectedWorker, setSelectedWorker] = useState(labourName);
  const [date, setDate] = useState(today);
  const [reason, setReason] = useState('');
  const [dayType, setDayType] = useState('FULL');
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSelectedWorker(labourName);
      setDate(today);
      setReason('');
      setDayType('FULL');
      setErrors({});
      setIsSaving(false);
    }
  }, [isOpen, labourName]);

  const handleSave = async () => {
    const errs = {};
    if (!date) errs.date = 'Date is required.';
    if (!selectedWorker) errs.worker = 'Select a worker.';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setIsSaving(true);
    const result = await onSave({ labourName: selectedWorker, date, reason: reason.trim(), dayType });
    setIsSaving(false);
    if (result !== false) onClose();
  };

  if (!isOpen) return null;

  const displayName = selectedWorker || labourName;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-gradient-to-r from-rose-600 to-red-600 px-5 py-3.5 flex items-center justify-between text-white">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-white/20 rounded-lg">
              <Ban className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-base leading-none">Mark Absent</h3>
              <p className="text-xs text-white/80 mt-0.5">{displayName}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-white/20 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">

          {/* Worker selector — only shown when multiple workers available */}
          {workers.length > 0 && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center gap-1">
                <User className="w-3.5 h-3.5" /> Labour Worker
              </label>
              <select
                value={selectedWorker}
                onChange={e => { setSelectedWorker(e.target.value); setErrors(p => ({ ...p, worker: null })); }}
                className={`w-full px-3 py-2.5 rounded-xl border text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 bg-white transition-all ${
                  errors.worker ? 'border-rose-400 focus:border-rose-400 focus:ring-rose-100' : 'border-slate-300 focus:border-rose-400 focus:ring-rose-100'
                }`}
              >
                {workers.map(w => (
                  <option key={w.id || w.name} value={w.name}>{w.name}</option>
                ))}
              </select>
              {errors.worker && (
                <p className="text-xs text-rose-500 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> {errors.worker}
                </p>
              )}
            </div>
          )}

          {/* Date */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Absent Date <span className="text-rose-500">*</span>
            </label>
            <input
              type="date"
              value={date}
              onChange={e => { setDate(e.target.value); setErrors(p => ({ ...p, date: null })); }}
              className={`w-full px-3 py-2.5 rounded-xl border text-sm focus:outline-none transition-all ${
                errors.date ? 'border-rose-400 bg-rose-50' : 'border-slate-300 focus:border-rose-400 focus:ring-2 focus:ring-rose-100'
              }`}
            />
            {errors.date && (
              <p className="text-xs text-rose-500 mt-1 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> {errors.date}
              </p>
            )}
          </div>

          {/* Absence Duration */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Absence Duration
            </label>
            <select
              value={dayType}
              onChange={e => setDayType(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800 focus:outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100 bg-white"
            >
              <option value="FULL">Full Day Absent</option>
              <option value="HALF">Half Day Absent</option>
            </select>
          </div>

          {/* Reason */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Reason (Optional)
            </label>
            <input
              type="text"
              value={reason}
              onChange={e => setReason(e.target.value)}
              placeholder="e.g. Sick, Family emergency, Eid..."
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 pb-5 flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white bg-rose-600 hover:bg-rose-700 transition-colors disabled:opacity-60 flex items-center justify-center gap-1.5"
          >
            <Ban className="w-4 h-4" />
            {isSaving ? 'Saving...' : 'Mark Absent'}
          </button>
        </div>
      </div>
    </div>
  );
}
