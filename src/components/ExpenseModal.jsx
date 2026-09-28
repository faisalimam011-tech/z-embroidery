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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div 
        className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-rose-600 via-pink-600 to-rose-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-white/20 rounded-xl backdrop-blur-sm">
              <ShoppingBag className="w-5 h-5 text-rose-100" />
            </div>
            <div>
              <h3 className="font-bold text-lg">
                {editingItem ? 'Edit Material Expense' : 'Add Material Expense'}
              </h3>
              <p className="text-xs text-rose-100/90">
                Record fabric, zari, thread, needles or raw material costs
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
          {/* Date */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Date
            </label>
            <div className="relative">
              <input
                type="date"
                value={formData.date}
                onChange={e => setFormData({ ...formData, date: e.target.value })}
                className="w-full bg-white text-slate-800 px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-100 box-border appearance-none"
              />
            </div>
          </div>

          {/* Product Name */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Product Name / Material
            </label>
            <input
              type="text"
              placeholder="e.g. Zari Thread Reel, Velvet Cloth, Needles, Lace..."
              value={formData.productName}
              onChange={e => setFormData({ ...formData, productName: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-100"
            />
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Category <span className="text-slate-400 font-normal normal-case">(optional)</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {EXPENSE_CATEGORIES.map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(prev => prev === cat ? null : cat)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    category === cat
                      ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                      : 'bg-white text-slate-600 border-slate-300 hover:border-rose-400 hover:text-rose-700'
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
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Quantity
              </label>
              <input
                type="number"
                min="0"
                step="any"
                placeholder="e.g. 5 (meters, reels, box)"
                value={formData.quantity}
                onChange={e => handleQtyPriceChange('quantity', e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-100"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Price (₹)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  placeholder="e.g. 450"
                  value={formData.price}
                  onChange={e => handleQtyPriceChange('price', e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-100 font-semibold"
                />
              </div>
            </div>
          </div>

          {/* Auto Calculated Total */}
          <div className="bg-rose-50/70 border border-rose-200 rounded-2xl p-3.5 flex items-center justify-between">
            <div className="text-xs text-rose-900">
              <span className="font-bold block uppercase tracking-wider text-[10px]">Total Expense (₹):</span>
              <span className="text-[11px] text-rose-700">
                {formData.quantity && formData.price 
                  ? `${formData.quantity} × ₹${formData.price}` 
                  : (formData.price ? `₹${formData.price}` : '₹0')}
              </span>
            </div>
            <div className="text-xl font-black text-rose-700">
              ₹{(formData.total || 0).toLocaleString('en-IN')}
            </div>
          </div>

          <p className="text-[11px] text-slate-400 italic">
            * All fields are optional. You can submit a blank or partially filled form.
          </p>

          {/* Modal Actions */}
          <div className="pt-3 pb-4 sm:pb-1 flex flex-col-reverse sm:flex-row items-stretch sm:items-center sm:justify-end gap-2.5">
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
                isSubmitting ? 'bg-rose-400 cursor-not-allowed opacity-75' : 'bg-rose-600 hover:bg-rose-700 active:scale-95 shadow-rose-200'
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
