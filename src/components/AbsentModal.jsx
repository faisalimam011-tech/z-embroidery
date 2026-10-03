import React, { useState, useEffect } from 'react';
import { X, Ban, AlertCircle, User, Palmtree, PowerOff } from 'lucide-react';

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

  const isHoliday = dayType === 'HOLIDAY';
  const isMachineClosed = dayType === 'MACHINE_CLOSED';
  const displayName = selectedWorker || labourName;

  const headerGradient = isMachineClosed
    ? 'from-slate-600 to-slate-500'
    : isHoliday
      ? 'from-blue-600 to-blue-500'
      : 'from-rose-600 to-red-600';

  const headerIcon = isMachineClosed
    ? <PowerOff className="w-4 h-4" />
    : isHoliday
      ? <Palmtree className="w-4 h-4" />
      : <Ban className="w-4 h-4" />;

  const headerTitle = isMachineClosed ? 'Machine Closed' : isHoliday ? 'Mark Holiday' : 'Mark Absent';
  const headerSub = isMachineClosed ? 'Business-level status' : displayName;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className={`bg-gradient-to-r ${headerGradient} px-5 py-3.5 flex items-center justify-between text-white`}>
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-white/20 rounded-lg">
              {headerIcon}
            </div>
            <div>
              <h3 className="font-bold text-base leading-none">{headerTitle}</h3>
              <p className="text-xs text-white/80 mt-0.5">{headerSub}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-white/20 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">

          {/* Machine Closed note */}
          {isMachineClosed && (
            <div className="flex items-start gap-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl">
              <PowerOff className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
              <p className="text-[11px] text-slate-600 font-medium">
                Machine Closed applies to the entire business for this date. No worker's salary will be deducted.
              </p>
            </div>
          )}

          {/* Worker selector — hidden for Machine Closed */}
          {workers.length > 0 && !isMachineClosed && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center gap-1">
                <User className="w-3.5 h-3.5" /> Labour Worker
              </label>
              <select
                value={selectedWorker}
                onChange={e => { setSelectedWorker(e.target.value); setErrors(p => ({ ...p, worker: null })); }}
                className={`w-full px-3 py-2.5 rounded-xl border text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 bg-white transition-all ${
                  errors.worker ? 'border-rose-400 focus:border-rose-400 focus:ring-rose-100' : 'border-slate-300 focus:border-blue-400 focus:ring-blue-100'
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
              Date <span className="text-rose-500">*</span>
            </label>
            <input
              type="date"
              value={date}
              onChange={e => { setDate(e.target.value); setErrors(p => ({ ...p, date: null })); }}
              className={`w-full px-3 py-2.5 rounded-xl border text-sm focus:outline-none transition-all ${
                errors.date ? 'border-rose-400 bg-rose-50' : 'border-slate-300 focus:border-blue-400 focus:ring-2 focus:ring-blue-100'
              }`}
            />
            {errors.date && (
              <p className="text-xs text-rose-500 mt-1 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> {errors.date}
              </p>
            )}
          </div>

          {/* Status */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Status
            </label>
            <select
              value={dayType}
              onChange={e => setDayType(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 bg-white"
            >
              <option value="FULL">Full Day Absent</option>
              <option value="HALF">Half Day Absent</option>
              <option value="HOLIDAY">Holiday (₹0 deduction)</option>
              <option value="MACHINE_CLOSED">Machine Closed — No Work</option>
            </select>
          </div>

          {/* Holiday note */}
          {isHoliday && (
            <div className="flex items-start gap-2 px-3 py-2 bg-blue-50 border border-blue-200 rounded-xl">
              <Palmtree className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
              <p className="text-[11px] text-blue-700 font-medium">
                Holiday will not reduce salary. No deduction applied.
              </p>
            </div>
          )}

          {/* Reason */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              {isMachineClosed ? 'Note (Optional)' : isHoliday ? 'Holiday Name (Optional)' : 'Reason (Optional)'}
            </label>
            <input
              type="text"
              value={reason}
              onChange={e => setReason(e.target.value)}
              placeholder={isMachineClosed ? 'e.g. Machine maintenance, Electricity issue…' : isHoliday ? 'e.g. Eid, Diwali, Republic Day…' : 'e.g. Sick, Family emergency…'}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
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
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold text-white transition-colors disabled:opacity-60 flex items-center justify-center gap-1.5 ${
              isMachineClosed ? 'bg-slate-600 hover:bg-slate-700' : isHoliday ? 'bg-blue-600 hover:bg-blue-700' : 'bg-rose-600 hover:bg-rose-700'
            }`}
          >
            {isMachineClosed ? <PowerOff className="w-4 h-4" /> : isHoliday ? <Palmtree className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
            {isSaving ? 'Saving…' : isMachineClosed ? 'Mark Machine Closed' : isHoliday ? 'Mark Holiday' : 'Mark Absent'}
          </button>
        </div>
      </div>
    </div>
  );
}
