import React, { useState, useEffect } from 'react';
import { X, Check, IndianRupee, AlertCircle, User } from 'lucide-react';

export default function LabourModal({ isOpen, onClose, onSave, editingItem, defaultLabour = 'Dilshad' }) {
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div 
        className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className={`px-6 py-4 text-white flex items-center justify-between ${
          formData.labourName === 'Dilshad' 
            ? 'bg-gradient-to-r from-amber-600 to-orange-600' 
            : 'bg-gradient-to-r from-sky-600 to-blue-600'
        }`}>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-white/20 rounded-xl backdrop-blur-sm">
              <User className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-lg">
                {editingItem ? 'Edit Labour Entry' : `Add Entry for ${formData.labourName}`}
              </h3>
              <p className="text-xs text-white/90">
                Record worker payment, date, and details
              </p>
            </div>
          </div>
          <button 
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/20 text-white/90 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Select Labour */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Labour Name <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {['Dilshad', 'Sahil'].map(name => (
                <button
                  key={name}
                  type="button"
                  onClick={() => setFormData({ ...formData, labourName: name })}
                  className={`py-2.5 px-3 rounded-xl font-bold text-sm border transition-all flex items-center justify-center gap-2 ${
                    formData.labourName === name
                      ? name === 'Dilshad'
                        ? 'bg-amber-500 text-white border-amber-600 shadow-sm'
                        : 'bg-sky-500 text-white border-sky-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span>{name}</span>
                  {formData.labourName === name && <Check className="w-4 h-4" />}
                </button>
              ))}
            </div>
          </div>

          {/* Date */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Date <span className="text-rose-500">*</span>
            </label>
            <input
              type="date"
              value={formData.date}
              onChange={e => {
                setFormData({ ...formData, date: e.target.value });
                if (errors.date) setErrors(prev => ({ ...prev, date: null }));
              }}
              className={`w-full bg-white text-slate-800 px-4 py-2.5 rounded-xl border text-sm focus:outline-none transition-all box-border appearance-none ${
                errors.date ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100'
              }`}
            />
            {errors.date && (
              <p className="text-xs text-rose-500 mt-1 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3.5 h-3.5" /> {errors.date}
              </p>
            )}
          </div>

          {/* Kharcha (Amount) */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Payment Amount (₹) <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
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
                className={`w-full pl-9 pr-4 py-2.5 rounded-xl border text-base font-bold focus:outline-none transition-all ${
                  errors.kharcha ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100'
                }`}
              />
            </div>
            {errors.kharcha && (
              <p className="text-xs text-rose-500 mt-1 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3.5 h-3.5" /> {errors.kharcha}
              </p>
            )}
          </div>

          {/* Details / Reason */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Reason / Notes (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Advance, Mobile recharge, Overtime..."
              value={formData.details}
              onChange={e => setFormData({ ...formData, details: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          {/* Modal Actions */}
          <div className="pt-4 pb-6 sm:pb-2 flex flex-col-reverse sm:flex-row items-stretch sm:items-center sm:justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-5 py-3 sm:py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors text-center"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={`w-full sm:w-auto px-7 py-3 sm:py-2.5 rounded-xl text-sm font-bold text-white shadow-lg transition-all flex items-center justify-center gap-2 ${
                isSubmitting
                  ? 'bg-slate-400 cursor-not-allowed opacity-75'
                  : formData.labourName === 'Dilshad'
                    ? 'bg-amber-600 hover:bg-amber-700 shadow-amber-200'
                    : 'bg-sky-600 hover:bg-sky-700 shadow-sky-200'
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
