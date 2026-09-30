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

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl w-full sm:max-w-sm border border-slate-100 overflow-hidden animate-in fade-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200">

        {/* Header */}
        <div className={`px-5 py-3.5 flex items-center justify-between text-white ${
          isEditMode ? 'bg-gradient-to-r from-indigo-600 to-violet-600' : 'bg-gradient-to-r from-sky-600 to-blue-600'
        }`}>
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-white/20 rounded-lg">
              {isEditMode ? <Edit2 className="w-4 h-4" /> : <Scissors className="w-4 h-4" />}
            </div>
            <h3 className="font-bold text-base">{isEditMode ? 'Edit Stitch Entry' : 'Add Stitch Count'}</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-white/20 transition-colors cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <div className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center gap-1">
              <User className="w-3.5 h-3.5" /> Labour Worker <span className="text-rose-500">*</span>
            </label>
            <select
              value={labourName}
              onChange={e => { setLabourName(e.target.value); setErrors(p => ({ ...p, labourName: null })); }}
              className={`w-full px-3 py-2.5 rounded-xl border text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 bg-white transition-all ${
                errors.labourName ? 'border-rose-400 focus:ring-rose-100' : 'border-slate-300 focus:border-sky-400 focus:ring-sky-100'
              }`}
            >
              <option value="">— Select Worker —</option>
              {workers.map(w => <option key={w.id || w.name} value={w.name}>{w.name}</option>)}
            </select>
            {errors.labourName && (
              <p className="text-xs text-rose-500 mt-1 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />{errors.labourName}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Date <span className="text-rose-500">*</span>
            </label>
            <input
              type="date"
              value={date}
              onChange={e => { setDate(e.target.value); setErrors(p => ({ ...p, date: null })); }}
              className={`w-full px-3 py-2.5 rounded-xl border text-sm focus:outline-none transition-all ${
                errors.date ? 'border-rose-400 bg-rose-50' : 'border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100'
              }`}
            />
            {errors.date && (
              <p className="text-xs text-rose-500 mt-1 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />{errors.date}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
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
              className={`w-full px-3 py-2.5 rounded-xl border text-sm focus:outline-none transition-all ${
                errors.stitchCount ? 'border-rose-400 bg-rose-50' : 'border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100'
              }`}
            />
            {errors.stitchCount && (
              <p className="text-xs text-rose-500 mt-1 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />{errors.stitchCount}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Reason / Notes <span className="text-slate-400 font-normal lowercase">(optional)</span>
            </label>
            <input
              type="text"
              value={reason}
              onChange={e => setReason(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSave()}
              placeholder="e.g. Design A, Bulk order, Special work..."
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100 transition-all"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 pb-6 pt-1 flex gap-2 border-t border-slate-100">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold text-white transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-md disabled:opacity-60 ${
              isEditMode ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200' : 'bg-sky-600 hover:bg-sky-700 shadow-sky-200'
            }`}
          >
            {isEditMode ? <Edit2 className="w-4 h-4" /> : <Scissors className="w-4 h-4" />}
            {isSaving ? 'Saving...' : isEditMode ? 'Save Changes' : 'Save Stitch'}
          </button>
        </div>
      </div>
    </div>
  );
}
