import React, { useState, useEffect } from 'react';
import { X, IndianRupee, Calendar, CreditCard, FileText, Check, AlertCircle, ChevronDown } from 'lucide-react';
import { CLIENT_LIST } from '../utils/sampleData';

// Flat form styling shared by every field in this sheet.
const LABEL_CLS = 'block text-xs font-semibold text-t-secondary mb-1.5';
const FIELD_CLS = 'w-full bg-field text-t-primary rounded-xl px-4 py-3 text-sm placeholder:text-t-muted focus:outline-none transition-colors';
const FIELD_ERR_CLS = ' outline outline-2 outline-rose-300';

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
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/40">
      <div
        className="bg-app-surface rounded-t-3xl sm:rounded-3xl w-full max-w-md shadow-lg max-h-[94dvh] sm:max-h-[90dvh] flex flex-col overflow-hidden animate-slide-up"
        onClick={e => e.stopPropagation()}
      >
        {/* Drag handle (mobile bottom sheet) */}
        <div className="sm:hidden flex justify-center pt-3 shrink-0">
          <span className="w-10 h-1 rounded-full bg-field" />
        </div>

        {/* Header */}
        <div className="px-5 pt-4 pb-3 sm:pt-5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <IndianRupee className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-t-primary leading-tight truncate">
                {editingItem ? 'Edit Payment Record' : 'Record Client Payment'}
              </h2>
              <p className="text-xs text-t-muted truncate">
                Payment received from {formData.clientName}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-10 h-10 rounded-full bg-field text-t-secondary flex items-center justify-center shrink-0 active:scale-95 transition-transform"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 min-h-0 overflow-y-auto px-5 pt-2 pb-4 space-y-4">
          {/* Client Selection */}
          <div>
            <label className={LABEL_CLS}>
              Client Name *
            </label>
            <div className="relative">
              <select
                value={formData.clientName}
                onChange={e => setFormData(prev => ({ ...prev, clientName: e.target.value }))}
                className={`${FIELD_CLS} appearance-none pr-10 font-semibold`}
              >
                {clientList.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-t-muted absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* Amount & Date in 2 columns */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Amount */}
            <div>
              <label className={LABEL_CLS}>
                Amount Received (₹) *
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-t-muted font-bold text-sm">
                  ₹
                </span>
                <input
                  type="number"
                  min="1"
                  step="any"
                  placeholder="e.g. 25000"
                  value={formData.amount}
                  onChange={e => setFormData(prev => ({ ...prev, amount: e.target.value }))}
                  className={`${FIELD_CLS} pl-9 font-extrabold text-emerald-700${errors.amount ? FIELD_ERR_CLS : ''}`}
                />
              </div>
              {errors.amount && (
                <p className="text-xs text-rose-600 mt-1.5 flex items-center gap-1 font-medium">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>{errors.amount}</span>
                </p>
              )}
            </div>

            {/* Date */}
            <div>
              <label className={LABEL_CLS}>
                Payment Date *
              </label>
              <div className="relative">
                <input
                  type="date"
                  value={formData.date}
                  onChange={e => setFormData(prev => ({ ...prev, date: e.target.value }))}
                  className={`${FIELD_CLS} font-medium`}
                />
              </div>
            </div>
          </div>

          {/* Payment Mode */}
          <div>
            <label className={LABEL_CLS}>
              Payment Method
            </label>
            <div className="flex flex-wrap gap-2">
              {PAYMENT_MODES.map(mode => {
                const isSelected = formData.paymentMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, paymentMode: mode }))}
                    className={`px-4 py-2.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 active:scale-95 ${
                      isSelected
                        ? 'bg-accent text-accent-text'
                        : 'bg-field text-t-secondary'
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                    <span className="truncate">{mode}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Notes / Reference */}
          <div>
            <label className={LABEL_CLS}>
              Notes / Reference (Optional)
            </label>
            <textarea
              rows="2"
              placeholder="e.g. UTR #123456, cheque no, advance payment, etc."
              value={formData.notes}
              onChange={e => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              className={`${FIELD_CLS} resize-none`}
            />
          </div>
          </div>

          {/* Action Buttons */}
          <div className="px-5 pt-3 pb-safe-bottom flex items-center gap-3 sm:justify-end shrink-0 bg-app-surface">
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 px-6 py-3 rounded-full bg-field text-t-primary text-sm font-semibold text-center active:scale-95 transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={`flex-1 sm:flex-none px-7 py-3 rounded-full bg-accent text-accent-text text-sm font-semibold whitespace-nowrap flex items-center justify-center gap-2 transition-all ${
                isSubmitting ? 'cursor-not-allowed opacity-60' : 'active:scale-95'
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
