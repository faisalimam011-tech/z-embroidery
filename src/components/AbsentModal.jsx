import React, { useState, useEffect } from 'react';
import { X, Ban, AlertCircle, User, Palmtree, PowerOff, AlertTriangle } from 'lucide-react';

export default function AbsentModal({ isOpen, onClose, onSave, labourName = 'Dilshad', workers = [], editingItem = null }) {
  const today = new Date().toISOString().slice(0, 10);
  const [selectedWorker, setSelectedWorker] = useState(labourName);
  const [date, setDate] = useState(today);
  const [reason, setReason] = useState('');
  const [dayType, setDayType] = useState('FULL');
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (editingItem) {
        setSelectedWorker(editingItem.labourName || labourName);
        setDate(editingItem.date || today);
        setReason(editingItem.absenceReason || editingItem.holidayReason || '');
        setDayType(editingItem.isHoliday ? 'HOLIDAY' : editingItem.isHalfDay ? 'HALF' : 'FULL');
      } else {
        setSelectedWorker(labourName);
        setDate(today);
        setReason('');
        setDayType('FULL');
      }
      setErrors({});
      setIsSaving(false);
    }
  }, [isOpen, labourName, editingItem]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSave = async () => {
    const errs = {};
    if (!date) errs.date = 'Date is required.';
    if (!selectedWorker) errs.worker = 'Select a worker.';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setIsSaving(true);
    const result = await onSave({ labourName: selectedWorker, date, reason: reason.trim(), dayType, ...(editingItem ? { id: editingItem.id } : {}) });
    setIsSaving(false);
    if (result !== false) onClose();
  };

  if (!isOpen) return null;

  const isHoliday = dayType === 'HOLIDAY';
  const isMachineClosed = dayType === 'MACHINE_CLOSED';
  const displayName = selectedWorker || labourName;

  const headerTile = isMachineClosed
    ? 'bg-field text-t-secondary'
    : isHoliday
      ? 'bg-blue-100 text-blue-600'
      : 'bg-rose-100 text-rose-600';

  const headerIcon = isMachineClosed
    ? <PowerOff className="w-5 h-5" />
    : isHoliday
      ? <Palmtree className="w-5 h-5" />
      : <Ban className="w-5 h-5" />;

  const headerTitle = editingItem ? 'Edit Attendance' : isMachineClosed ? 'Machine Closed' : isHoliday ? 'Mark Holiday' : 'Mark Absent';
  const headerSub = isMachineClosed ? 'Business-level status' : displayName;

  const labelCls = 'block text-xs font-medium text-t-muted mb-1.5';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/40">
      <div className="bg-app-surface rounded-t-3xl sm:rounded-3xl shadow-lg w-full sm:max-w-sm max-h-[92vh] overflow-y-auto animate-slide-up">
        {/* Drag handle (mobile only) */}
        <div className="flex justify-center pt-3 sm:hidden">
          <div className="w-10 h-1 rounded-full bg-field" />
        </div>

        {/* Header */}
        <div className="px-5 pt-4 pb-1 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${headerTile}`}>
              {headerIcon}
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-base text-t-primary leading-tight">{headerTitle}</h3>
              <p className="text-xs text-t-muted mt-0.5 truncate">{headerSub}</p>
            </div>
          </div>
          <button onClick={onClose} className="w-9 h-9 flex items-center justify-center rounded-full bg-field text-t-secondary active:scale-95 transition-all shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">

          {/* Settled-period warning when editing a settled record */}
          {editingItem?.settled && (
            <div className="flex items-start gap-3 px-3.5 py-3 bg-tint rounded-2xl">
              <div className="w-8 h-8 rounded-xl bg-app-surface text-pop-dark flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <p className="text-xs text-t-primary font-medium leading-snug pt-0.5">
                This record is part of a settled period. Editing it may affect the outstanding balance but will not reverse any payment already made.
              </p>
            </div>
          )}

          {/* Machine Closed note */}
          {isMachineClosed && (
            <div className="flex items-start gap-3 px-3.5 py-3 bg-field rounded-2xl">
              <div className="w-8 h-8 rounded-xl bg-app-surface text-t-secondary flex items-center justify-center shrink-0">
                <PowerOff className="w-4 h-4" />
              </div>
              <p className="text-xs text-t-secondary font-medium leading-snug pt-0.5">
                Machine Closed applies to the entire business for this date. No worker's salary will be deducted.
              </p>
            </div>
          )}

          {/* Worker selector — hidden for Machine Closed */}
          {workers.length > 0 && !isMachineClosed && (
            <div>
              <label className={`${labelCls} flex items-center gap-1`}>
                <User className="w-3.5 h-3.5" /> Labour Worker
              </label>
              <select
                value={selectedWorker}
                onChange={e => { setSelectedWorker(e.target.value); setErrors(p => ({ ...p, worker: null })); }}
                className={`w-full px-4 py-3 rounded-xl text-sm font-semibold text-t-primary focus:outline-none transition-all ${
                  errors.worker ? 'outline outline-2 outline-rose-300' : ''
                }`}
              >
                {workers.map(w => (
                  <option key={w.id || w.name} value={w.name}>{w.name}</option>
                ))}
              </select>
              {errors.worker && (
                <p className="text-xs text-rose-500 mt-1.5 flex items-center gap-1 font-medium">
                  <AlertCircle className="w-3 h-3" /> {errors.worker}
                </p>
              )}
            </div>
          )}

          {/* Date */}
          <div>
            <label className={labelCls}>
              Date <span className="text-rose-500">*</span>
            </label>
            <input
              type="date"
              value={date}
              onChange={e => { setDate(e.target.value); setErrors(p => ({ ...p, date: null })); }}
              className={`w-full px-4 py-3 rounded-xl text-sm focus:outline-none transition-all ${
                errors.date ? 'outline outline-2 outline-rose-300' : ''
              }`}
            />
            {errors.date && (
              <p className="text-xs text-rose-500 mt-1.5 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3 h-3" /> {errors.date}
              </p>
            )}
          </div>

          {/* Status */}
          <div>
            <label className={labelCls}>
              Status
            </label>
            <select
              value={dayType}
              onChange={e => setDayType(e.target.value)}
              className="w-full px-4 py-3 rounded-xl text-sm font-semibold text-t-primary focus:outline-none"
            >
              <option value="FULL">Full Day Absent</option>
              <option value="HALF">Half Day Absent</option>
              <option value="HOLIDAY">Holiday (₹0 deduction)</option>
              {!editingItem && <option value="MACHINE_CLOSED">Machine Closed</option>}
            </select>
          </div>

          {/* Holiday note */}
          {isHoliday && (
            <div className="flex items-center gap-3 px-3.5 py-3 bg-blue-50 rounded-2xl">
              <div className="w-8 h-8 rounded-xl bg-app-surface text-blue-600 flex items-center justify-center shrink-0">
                <Palmtree className="w-4 h-4" />
              </div>
              <p className="text-xs text-blue-700 font-medium leading-snug">
                Holiday will not reduce salary. No deduction applied.
              </p>
            </div>
          )}

          {/* Reason */}
          <div>
            <label className={labelCls}>
              {isMachineClosed ? 'Note (Optional)' : isHoliday ? 'Holiday Name (Optional)' : 'Reason (Optional)'}
            </label>
            <input
              type="text"
              value={reason}
              onChange={e => setReason(e.target.value)}
              placeholder={isMachineClosed ? 'e.g. Machine maintenance, Electricity issue…' : isHoliday ? 'e.g. Eid, Diwali, Republic Day…' : 'e.g. Sick, Family emergency…'}
              className="w-full px-4 py-3 rounded-xl text-sm focus:outline-none"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 pb-6 flex gap-2.5">
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-full text-sm font-semibold bg-field text-t-primary active:scale-95 transition-all"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex-1 py-3 rounded-full text-sm font-semibold bg-accent text-accent-text active:scale-95 transition-all disabled:opacity-60 flex items-center justify-center gap-1.5"
          >
            {isMachineClosed ? <PowerOff className="w-4 h-4" /> : isHoliday ? <Palmtree className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
            {isSaving ? 'Saving…' : editingItem ? 'Save Changes' : isMachineClosed ? 'Mark Machine Closed' : isHoliday ? 'Mark Holiday' : 'Mark Absent'}
          </button>
        </div>
      </div>
    </div>
  );
}
