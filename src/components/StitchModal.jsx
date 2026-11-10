import React, { useState, useEffect } from 'react';
import { X, Scissors, Edit2, AlertCircle, User } from 'lucide-react';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const today = () => new Date().toISOString().slice(0, 10);

export default function StitchModal({
  isOpen,
  onClose,
  onSave,
  editStitch = null,
  workers = [],
  defaultWorkerName = '',
  stitchData = [],
}) {
  const isEditMode = Boolean(editStitch);

  const [labourName, setLabourName] = useState('');
  const [date, setDate] = useState(today());
  const [stitchCount, setStitchCount] = useState('');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (isEditMode && editStitch) {
      setLabourName(editStitch.labourName || '');
      setDate(editStitch.date || today());
      setStitchCount(editStitch.stitchCount > 0 ? String(editStitch.stitchCount) : '');
      setReason(editStitch.reason || '');
    } else {
      setLabourName(defaultWorkerName || workers[0]?.name || '');
      setDate(today());
      setStitchCount('');
      setReason('');
    }
    setErrors({});
    setIsSaving(false);
  }, [isOpen, editStitch, defaultWorkerName]); // eslint-disable-line

  const handleSave = async () => {
    const errs = {};
    if (!labourName) errs.labourName = 'Select a labour worker.';
    if (!stitchCount || Number(stitchCount) <= 0) errs.stitchCount = 'Enter a valid stitch count.';
    if (!date) errs.date = 'Date is required.';

    // Duplicate protection: same labour + same date
    if (
      !isEditMode &&
      labourName &&
      date &&
      ISO_DATE_RE.test(date) &&
      stitchData.some(s => s.labourName === labourName && s.date === date)
    ) {
      errs.stitchCount = `A stitch entry for ${labourName} on this date already exists.`;
    }

    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const item = isEditMode
      ? { ...editStitch, labourName, date, stitchCount: Number(stitchCount), reason: reason.trim() }
      : {
          id: `${labourName.toLowerCase().replace(/\s+/g, '-')}-stitch-${crypto.randomUUID()}`,
          labourName,
          date,
          stitchCount: Number(stitchCount),
          reason: reason.trim(),
          updatedAt: null,
        };

    setIsSaving(true);
    const result = await onSave(item, isEditMode ? editStitch : null);
    setIsSaving(false);
    if (result !== false) onClose();
  };

  if (!isOpen) return null;

  const labelCls = 'block text-xs font-medium text-t-muted mb-1.5';
  const errorInputCls = 'outline outline-2 outline-rose-300';

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4 bg-black/40">
      <div className="bg-app-surface rounded-t-3xl sm:rounded-3xl shadow-lg w-full sm:max-w-sm max-h-[92vh] overflow-y-auto animate-slide-up">

        {/* Drag handle (mobile only) */}
        <div className="flex justify-center pt-3 sm:hidden">
          <div className="w-10 h-1 rounded-full bg-field" />
        </div>

        {/* Header */}
        <div className="px-5 pt-4 pb-1 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
              {isEditMode ? <Edit2 className="w-5 h-5" /> : <Scissors className="w-5 h-5" />}
            </div>
            <h3 className="font-bold text-base text-t-primary truncate">{isEditMode ? 'Edit Stitch Entry' : 'Add Stitch Count'}</h3>
          </div>
          <button onClick={onClose} className="w-9 h-9 flex items-center justify-center rounded-full bg-field text-t-secondary active:scale-95 transition-all cursor-pointer shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <div className="p-5 space-y-4">
          <div>
            <label className={`${labelCls} flex items-center gap-1`}>
              <User className="w-3.5 h-3.5" /> Labour Worker <span className="text-rose-500">*</span>
            </label>
            <select
              value={labourName}
              onChange={e => { setLabourName(e.target.value); setErrors(p => ({ ...p, labourName: null })); }}
              className={`w-full px-4 py-3 rounded-xl text-sm font-semibold text-t-primary focus:outline-none transition-all ${
                errors.labourName ? errorInputCls : ''
              }`}
            >
              <option value="">— Select Worker —</option>
              {workers.map(w => <option key={w.id || w.name} value={w.name}>{w.name}</option>)}
            </select>
            {errors.labourName && (
              <p className="text-xs text-rose-500 mt-1.5 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3 h-3" />{errors.labourName}
              </p>
            )}
          </div>

          <div>
            <label className={labelCls}>
              Date <span className="text-rose-500">*</span>
            </label>
            <input
              type="date"
              value={date}
              onChange={e => { setDate(e.target.value); setErrors(p => ({ ...p, date: null })); }}
              className={`w-full px-4 py-3 rounded-xl text-sm focus:outline-none transition-all ${
                errors.date ? errorInputCls : ''
              }`}
            />
            {errors.date && (
              <p className="text-xs text-rose-500 mt-1.5 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3 h-3" />{errors.date}
              </p>
            )}
          </div>

          <div>
            <label className={labelCls}>
              Stitch Count <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              value={stitchCount}
              onChange={e => { setStitchCount(e.target.value); setErrors(p => ({ ...p, stitchCount: null })); }}
              onKeyDown={e => e.key === 'Enter' && handleSave()}
              placeholder="e.g. 1250"
              min="1"
              autoFocus={!isEditMode}
              className={`w-full px-4 py-3 rounded-xl text-sm focus:outline-none transition-all ${
                errors.stitchCount ? errorInputCls : ''
              }`}
            />
            {errors.stitchCount && (
              <p className="text-xs text-rose-500 mt-1.5 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3 h-3" />{errors.stitchCount}
              </p>
            )}
          </div>

          <div>
            <label className={labelCls}>
              Reason / Notes <span className="text-t-muted font-normal">(optional)</span>
            </label>
            <input
              type="text"
              value={reason}
              onChange={e => setReason(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSave()}
              placeholder="e.g. Design A, Bulk order, Special work..."
              className="w-full px-4 py-3 rounded-xl text-sm focus:outline-none transition-all"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 pb-6 flex gap-2.5">
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-full text-sm font-semibold bg-field text-t-primary active:scale-95 transition-all cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex-1 py-3 rounded-full text-sm font-semibold bg-accent text-accent-text active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            {isEditMode ? <Edit2 className="w-4 h-4" /> : <Scissors className="w-4 h-4" />}
            {isSaving ? 'Saving...' : isEditMode ? 'Save Changes' : 'Save Stitch'}
          </button>
        </div>
      </div>
    </div>
  );
}
