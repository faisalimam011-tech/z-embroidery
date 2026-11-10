import React, { useState, useEffect } from 'react';
import { X, Check, AlertCircle, Wallet } from 'lucide-react';

export default function LabourModal({ isOpen, onClose, onSave, editingItem, defaultLabour = '', workers = [] }) {
  const today = new Date().toISOString().slice(0, 10);

  const [formData, setFormData] = useState({
    labourName: defaultLabour,
    date: today,
    kharcha: '',
    details: '',
    settled: false,
    settledDate: null
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [draftId, setDraftId] = useState(() => crypto.randomUUID());

  useEffect(() => {
    setIsSubmitting(false);
    setDraftId(crypto.randomUUID());
    if (editingItem) {
      setFormData({
        labourName: editingItem.labourName || defaultLabour,
        date: editingItem.date || today,
        kharcha: editingItem.kharcha !== undefined ? editingItem.kharcha : '',
        details: editingItem.details || '',
        settled: Boolean(editingItem.settled),
        settledDate: editingItem.settledDate || null
      });
    } else {
      setFormData({
        labourName: defaultLabour,
        date: today,
        kharcha: '',
        details: '',
        settled: false,
        settledDate: null
      });
    }
    setErrors({});
  }, [editingItem, defaultLabour, isOpen]);

  const validate = () => {
    const errs = {};
    if (!formData.labourName) errs.labourName = 'Please select a worker name.';
    if (!formData.date) errs.date = 'Date is required.';
    if (formData.kharcha === '' || isNaN(formData.kharcha) || Number(formData.kharcha) <= 0) {
      errs.kharcha = 'Please enter a valid amount greater than 0.';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!validate()) return;

    setIsSubmitting(true);
    const payload = {
      ...formData,
      id: editingItem ? editingItem.id : `${formData.labourName.toLowerCase()}-${draftId}`,
      kharcha: Number(formData.kharcha),
      settled: Boolean(formData.settled),
      settledDate: formData.settled ? (formData.settledDate || today) : null,
      updatedAt: editingItem?.updatedAt
    };

    const saved = await onSave(payload);
    setIsSubmitting(false);
    if (saved) onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/40">
      <div
        className="bg-app-surface rounded-t-3xl sm:rounded-3xl shadow-lg w-full sm:max-w-md max-h-[92vh] overflow-y-auto animate-slide-up"
        onClick={e => e.stopPropagation()}
      >
        {/* Drag handle (mobile only) */}
        <div className="flex justify-center pt-3 sm:hidden">
          <div className="w-10 h-1 rounded-full bg-field" />
        </div>

        {/* Header */}
        <div className="px-5 pt-4 pb-1 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-base text-t-primary leading-tight">
                {editingItem ? 'Edit Labour Entry' : `Add Entry for ${formData.labourName}`}
              </h3>
              <p className="text-xs text-t-muted mt-0.5">
                Record worker payment, date, and details
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded-full bg-field text-t-secondary active:scale-95 transition-all shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Select Labour */}
          <div>
            <label className="block text-xs font-medium text-t-muted mb-1.5">
              Labour Name <span className="text-rose-500">*</span>
            </label>
            <div className={`grid gap-1 p-1 bg-field rounded-full ${workers.length <= 2 ? 'grid-cols-2' : workers.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
              {workers.map(worker => (
                <button
                  key={worker.id || worker.name}
                  type="button"
                  onClick={() => setFormData({ ...formData, labourName: worker.name })}
                  className={`py-2.5 px-3 rounded-full font-semibold text-sm transition-all active:scale-95 flex items-center justify-center gap-2 ${
                    formData.labourName === worker.name
                      ? 'bg-accent text-accent-text'
                      : 'text-t-secondary'
                  }`}
                >
                  <span>{worker.name}</span>
                  {formData.labourName === worker.name && <Check className="w-4 h-4" />}
                </button>
              ))}
            </div>
          </div>

          {/* Date */}
          <div>
            <label className="block text-xs font-medium text-t-muted mb-1.5">
              Date <span className="text-rose-500">*</span>
            </label>
            <input
              type="date"
              value={formData.date}
              onChange={e => {
                setFormData({ ...formData, date: e.target.value });
                if (errors.date) setErrors(prev => ({ ...prev, date: null }));
              }}
              className={`w-full text-t-primary px-4 py-3 rounded-xl text-sm focus:outline-none transition-all appearance-none ${
                errors.date ? 'outline outline-2 outline-rose-300' : ''
              }`}
            />
            {errors.date && (
              <p className="text-xs text-rose-500 mt-1.5 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3.5 h-3.5" /> {errors.date}
              </p>
            )}
          </div>

          {/* Kharcha (Amount) */}
          <div>
            <label className="block text-xs font-medium text-t-muted mb-1.5">
              Payment Amount (₹) <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-t-muted font-bold">₹</span>
              <input
                type="number"
                min="1"
                step="any"
                placeholder="e.g. 600"
                value={formData.kharcha}
                onChange={e => {
                  setFormData({ ...formData, kharcha: e.target.value });
                  if (errors.kharcha) setErrors(prev => ({ ...prev, kharcha: null }));
                }}
                className={`w-full pl-9 pr-4 py-3 rounded-xl text-base font-bold focus:outline-none transition-all ${
                  errors.kharcha ? 'outline outline-2 outline-rose-300' : ''
                }`}
              />
            </div>
            {errors.kharcha && (
              <p className="text-xs text-rose-500 mt-1.5 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3.5 h-3.5" /> {errors.kharcha}
              </p>
            )}
          </div>

          {/* Details / Reason */}
          <div>
            <label className="block text-xs font-medium text-t-muted mb-1.5">
              Reason / Notes (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Advance, Mobile recharge, Overtime..."
              value={formData.details}
              onChange={e => setFormData({ ...formData, details: e.target.value })}
              className="w-full px-4 py-3 rounded-xl text-sm focus:outline-none"
            />
          </div>

          {/* Modal Actions */}
          <div className="pt-2 pb-2 flex flex-col-reverse sm:flex-row items-stretch sm:items-center sm:justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-5 py-3 rounded-full text-sm font-semibold bg-field text-t-primary active:scale-95 transition-all text-center"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={`w-full sm:w-auto px-7 py-3 rounded-full text-sm font-semibold active:scale-95 transition-all flex items-center justify-center gap-2 ${
                isSubmitting
                  ? 'bg-field text-t-muted cursor-not-allowed opacity-75'
                  : 'bg-accent text-accent-text'
              }`}
            >
              <Check className="w-4 h-4" />
              {isSubmitting ? 'Saving...' : editingItem ? 'Update Entry' : 'Save Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
