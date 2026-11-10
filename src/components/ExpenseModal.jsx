import React, { useState, useEffect } from 'react';
import { X, Check, ShoppingBag, Tag } from 'lucide-react';

const EXPENSE_CATEGORIES = [
  'Thread / Material',
  'Electricity',
  'Rent',
  'Labour',
  'Machine Repair',
  'Transport',
  'Other',
];

export default function ExpenseModal({
  isOpen,
  onClose,
  onSave,
  editingItem
}) {
  const [formData, setFormData] = useState({
    date: new Date().toISOString().slice(0, 10),
    productName: '',
    quantity: '',
    price: '',
    total: 0
  });
  const [category, setCategory] = useState(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [draftId, setDraftId] = useState(() => crypto.randomUUID());

  useEffect(() => {
    setIsSubmitting(false);
    setDraftId(crypto.randomUUID());
    if (editingItem) {
      setFormData({
        date: editingItem.date || new Date().toISOString().slice(0, 10),
        productName: editingItem.productName || '',
        quantity: editingItem.quantity !== undefined && editingItem.quantity !== null ? editingItem.quantity : '',
        price: editingItem.price !== undefined && editingItem.price !== null ? editingItem.price : '',
        total: editingItem.total !== undefined ? editingItem.total : 0
      });
      setCategory(editingItem.category || null);
    } else {
      setFormData({
        date: new Date().toISOString().slice(0, 10),
        productName: '',
        quantity: '',
        price: '',
        total: 0
      });
      setCategory(null);
    }
  }, [editingItem, isOpen]);

  if (!isOpen) return null;

  const handleQtyPriceChange = (field, val) => {
    const updated = { ...formData, [field]: val };
    const q = Number(updated.quantity) || 0;
    const p = Number(updated.price) || 0;
    // If quantity is given, total = qty * price; otherwise if only price is given, total = price
    const calculatedTotal = q > 0 ? (q * p) : p;
    updated.total = calculatedTotal;
    setFormData(updated);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    // No field is mandatory! Blank can also be saved
    const submission = {
      id: editingItem?.id || ('exp-' + draftId),
      date: formData.date || '',
      productName: formData.productName ? formData.productName.trim() : '',
      quantity: formData.quantity !== '' ? Number(formData.quantity) : '',
      price: formData.price !== '' ? Number(formData.price) : '',
      total: Number(formData.total) || 0,
      category: category || null
    };
    const saved = await onSave(submission);
    setIsSubmitting(false);
    if (saved) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/40 overflow-y-auto">
      <div
        className="bg-app-surface rounded-3xl shadow-lg w-full max-w-lg overflow-hidden animate-bounce-in"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 pt-5 pb-1 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-base text-t-primary leading-tight">
                {editingItem ? 'Edit Material Expense' : 'Add Material Expense'}
              </h3>
              <p className="text-xs text-t-muted">
                Record fabric, zari, thread, needles or raw material costs
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-field text-t-secondary flex items-center justify-center shrink-0 active:scale-95 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Date */}
          <div>
            <label className="block text-xs font-semibold text-t-muted mb-1.5">
              Date
            </label>
            <div className="relative">
              <input
                type="date"
                value={formData.date}
                onChange={e => setFormData({ ...formData, date: e.target.value })}
                className="w-full bg-field text-t-primary px-4 py-3 rounded-xl text-sm focus:outline-none box-border appearance-none"
              />
            </div>
          </div>

          {/* Product Name */}
          <div>
            <label className="block text-xs font-semibold text-t-muted mb-1.5">
              Product Name / Material
            </label>
            <input
              type="text"
              placeholder="e.g. Zari Thread Reel, Velvet Cloth, Needles, Lace..."
              value={formData.productName}
              onChange={e => setFormData({ ...formData, productName: e.target.value })}
              className="w-full px-4 py-3 rounded-xl bg-field text-sm focus:outline-none"
            />
          </div>

          {/* Category */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-t-muted mb-2">
              <Tag className="w-3.5 h-3.5" />
              <span>Category <span className="text-t-muted font-normal">(optional)</span></span>
            </label>
            <div className="flex flex-wrap gap-2">
              {EXPENSE_CATEGORIES.map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(prev => prev === cat ? null : cat)}
                  className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-all active:scale-95 cursor-pointer ${
                    category === cat
                      ? 'bg-accent text-accent-text'
                      : 'bg-field text-t-secondary'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Quantity & Price */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-t-muted mb-1.5">
                Quantity
              </label>
              <input
                type="number"
                min="0"
                step="any"
                placeholder="e.g. 5 (meters, reels, box)"
                value={formData.quantity}
                onChange={e => handleQtyPriceChange('quantity', e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-field text-sm focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-t-muted mb-1.5">
                Price (₹)
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-t-muted font-bold">₹</span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  placeholder="e.g. 450"
                  value={formData.price}
                  onChange={e => handleQtyPriceChange('price', e.target.value)}
                  className="w-full pl-9 pr-4 py-3 rounded-xl bg-field text-sm focus:outline-none font-semibold"
                />
              </div>
            </div>
          </div>

          {/* Auto Calculated Total */}
          <div className="bg-tint rounded-2xl p-4 flex items-center justify-between">
            <div className="text-xs text-t-secondary">
              <span className="font-semibold block text-xs">Total Expense (₹):</span>
              <span className="text-xs text-t-muted">
                {formData.quantity && formData.price
                  ? `${formData.quantity} × ₹${formData.price}`
                  : (formData.price ? `₹${formData.price}` : '₹0')}
              </span>
            </div>
            <div className="text-2xl font-bold text-t-primary">
              ₹{(formData.total || 0).toLocaleString('en-IN')}
            </div>
          </div>

          <p className="text-xs text-t-muted">
            * All fields are optional. You can submit a blank or partially filled form.
          </p>

          {/* Modal Actions */}
          <div className="pt-1 pb-2 sm:pb-1 flex flex-col-reverse sm:flex-row items-stretch sm:items-center sm:justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-6 py-3 rounded-full text-sm font-semibold bg-field text-t-primary active:scale-95 transition-all text-center"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={`w-full sm:w-auto px-7 py-3 rounded-full text-sm font-semibold bg-accent text-accent-text transition-all flex items-center justify-center gap-2 ${
                isSubmitting ? 'cursor-not-allowed opacity-60' : 'active:scale-95'
              }`}
            >
              <Check className="w-4 h-4" />
              <span>{isSubmitting ? 'Saving...' : editingItem ? 'Update Expense' : 'Save Expense'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
