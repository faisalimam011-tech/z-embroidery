import React, { useState, useEffect } from 'react';
import { X, IndianRupee, Calendar, CreditCard, FileText, Check, AlertCircle } from 'lucide-react';
import { CLIENT_LIST } from '../utils/sampleData';

const PAYMENT_MODES = [
  'Cash',
  'UPI / GPay / PhonePe',
  'Bank Transfer (NEFT/IMPS)',
  'Cheque',
  'Other'
];

export default function PaymentModal({
  isOpen,
  onClose,
  onSave,
  editingItem = null,
  defaultClient = 'Munna Bhai',
  clientList = CLIENT_LIST
}) {
  const today = new Date().toISOString().slice(0, 10);

  const [formData, setFormData] = useState({
    clientName: defaultClient || 'Munna Bhai',
    date: today,
    amount: '',
    paymentMode: 'UPI / GPay / PhonePe',
    notes: ''
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [draftId, setDraftId] = useState(() => crypto.randomUUID());

  useEffect(() => {
    setIsSubmitting(false);
    setDraftId(crypto.randomUUID());
    if (editingItem) {
      setFormData({
        clientName: editingItem.clientName || defaultClient || 'Munna Bhai',
        date: editingItem.date || today,
        amount: editingItem.amount !== undefined ? editingItem.amount : '',
        paymentMode: editingItem.paymentMode || 'UPI / GPay / PhonePe',
        notes: editingItem.notes || ''
      });
    } else {
      setFormData({
        clientName: defaultClient && defaultClient !== 'All' ? defaultClient : 'Munna Bhai',
        date: today,
        amount: '',
        paymentMode: 'UPI / GPay / PhonePe',
        notes: ''
      });
    }
    setErrors({});
  }, [editingItem, defaultClient, isOpen]);

  if (!isOpen) return null;

  const validate = () => {
    const errs = {};
    if (!formData.clientName) errs.clientName = 'Client name is required';
    if (!formData.amount || Number(formData.amount) <= 0) {
      errs.amount = 'Valid payment amount is required';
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
      id: editingItem ? editingItem.id : 'pay-' + draftId,
      clientName: formData.clientName,
      date: formData.date || today,
      amount: Number(formData.amount),
      paymentMode: formData.paymentMode,
      notes: formData.notes.trim(),
      createdAt: editingItem?.createdAt || new Date().toISOString()
    };

    const saved = await onSave(payload);
    setIsSubmitting(false);
    if (saved) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-4">
      <div 
        className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-slate-100 overflow-hidden my-auto max-h-[92vh] flex flex-col animate-in fade-in zoom-in-95 duration-200"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white p-4 sm:p-5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-white/15 rounded-xl backdrop-blur-xs">
              <IndianRupee className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black">
                {editingItem ? 'Edit Payment Record' : 'Record Client Payment'}
              </h2>
              <p className="text-xs text-emerald-100">
                Payment received from {formData.clientName}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/20 text-white/90 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
          {/* Client Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Client Name *
            </label>
            <select
              value={formData.clientName}
              onChange={e => setFormData(prev => ({ ...prev, clientName: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-800 bg-slate-50/50 focus:bg-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            >
              {clientList.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* Amount & Date in 2 columns */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Amount */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Amount Received (₹) *
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">
                  ₹
                </span>
                <input
                  type="number"
                  min="1"
                  step="any"
                  placeholder="e.g. 25000"
                  value={formData.amount}
                  onChange={e => setFormData(prev => ({ ...prev, amount: e.target.value }))}
                  className={`w-full pl-8 pr-3.5 py-2.5 rounded-xl border text-sm font-black text-emerald-700 focus:outline-none focus:ring-2 ${
                    errors.amount 
                      ? 'border-rose-400 bg-rose-50/30 focus:border-rose-500 focus:ring-rose-100' 
                      : 'border-slate-200 bg-slate-50/50 focus:bg-white focus:border-emerald-500 focus:ring-emerald-100'
                  }`}
                />
              </div>
              {errors.amount && (
                <p className="text-xs text-rose-600 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  <span>{errors.amount}</span>
                </p>
              )}
            </div>

            {/* Date */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Payment Date *
              </label>
              <div className="relative">
                <input
                  type="date"
                  value={formData.date}
                  onChange={e => setFormData(prev => ({ ...prev, date: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-medium text-slate-700 bg-slate-50/50 focus:bg-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
              </div>
            </div>
          </div>

          {/* Payment Mode */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Payment Method
            </label>
            <div className="grid grid-cols-2 gap-2">
              {PAYMENT_MODES.map(mode => {
                const isSelected = formData.paymentMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, paymentMode: mode }))}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold text-left transition-all flex items-center gap-2 border ${
                      isSelected
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-800 font-bold shadow-xs'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${isSelected ? 'bg-emerald-600' : 'bg-slate-300'}`}></span>
                    <span className="truncate">{mode}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Notes / Reference */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Notes / Reference (Optional)
            </label>
            <textarea
              rows="2"
              placeholder="e.g. UTR #123456, cheque no, advance payment, etc."
              value={formData.notes}
              onChange={e => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-700 bg-slate-50/50 focus:bg-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={`px-5 py-2.5 rounded-xl text-white text-xs sm:text-sm font-bold shadow-md flex items-center gap-1.5 transition-all ${
                isSubmitting ? 'bg-emerald-400 cursor-not-allowed opacity-75' : 'bg-emerald-600 hover:bg-emerald-700 active:scale-95 shadow-emerald-200'
              }`}
            >
              <Check className="w-4 h-4" />
              <span>{isSubmitting ? 'Saving...' : editingItem ? 'Update Payment' : 'Save Payment'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
