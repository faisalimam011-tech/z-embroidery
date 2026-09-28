import React, { useState, useEffect } from 'react';
import { X, Calendar, Filter, RotateCcw, Check, ArrowRight } from 'lucide-react';

export default function DateFilterModal({
  isOpen,
  onClose,
  dateRange,
  onApplyFilter,
  onClearFilter
}) {
  const [startDate, setStartDate] = useState(dateRange?.startDate || '');
  const [endDate, setEndDate] = useState(dateRange?.endDate || '');

  useEffect(() => {
    if (isOpen) {
      setStartDate(dateRange?.startDate || '');
      setEndDate(dateRange?.endDate || '');
    }
  }, [isOpen, dateRange]);

  if (!isOpen) return null;

  const formatDateStr = (d) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Quick Preset Handlers
  const handlePreset = (type) => {
    const today = new Date();
    const todayStr = formatDateStr(today);

    switch (type) {
      case 'today':
        setStartDate(todayStr);
        setEndDate(todayStr);
        break;

      case 'yesterday': {
        const y = new Date();
        y.setDate(y.getDate() - 1);
        const yStr = formatDateStr(y);
        setStartDate(yStr);
        setEndDate(yStr);
        break;
      }

      case 'this-week': {
        const curr = new Date();
        const firstDay = new Date(curr.setDate(curr.getDate() - curr.getDay() + (curr.getDay() === 0 ? -6 : 1))); // Monday
        setStartDate(formatDateStr(firstDay));
        setEndDate(todayStr);
        break;
      }

      case 'this-month': {
        const first = new Date(today.getFullYear(), today.getMonth(), 1);
        const last = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        setStartDate(formatDateStr(first));
        setEndDate(formatDateStr(last));
        break;
      }

      case 'last-month': {
        const first = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        const last = new Date(today.getFullYear(), today.getMonth(), 0);
        setStartDate(formatDateStr(first));
        setEndDate(formatDateStr(last));
        break;
      }

      case 'all':
        setStartDate('');
        setEndDate('');
        break;

      default:
        break;
    }
  };

  const handleApply = (e) => {
    e.preventDefault();
    onApplyFilter({ startDate, endDate });
    onClose();
  };

  const handleReset = () => {
    setStartDate('');
    setEndDate('');
    onClearFilter();
    onClose();
  };

  const isFilterActive = Boolean(startDate || endDate);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div 
        className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-white/20 rounded-xl backdrop-blur-sm">
              <Filter className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold leading-tight">
                Date Range Filter
              </h2>
              <p className="text-xs text-blue-100">
                Filter dashboard, client orders, labour, and expenses
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleApply} className="p-6 space-y-5">
          {/* Quick Presets */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              ⚡ Quick Select (1-Click Presets)
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {[
                { id: 'today', label: 'Today' },
                { id: 'yesterday', label: 'Yesterday' },
                { id: 'this-week', label: 'This Week' },
                { id: 'this-month', label: 'This Month' },
                { id: 'last-month', label: 'Last Month' },
                { id: 'all', label: 'All Time' }
              ].map(p => (
                <button
                  type="button"
                  key={p.id}
                  onClick={() => handlePreset(p.id)}
                  className="px-2 py-2 text-xs font-bold rounded-xl bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200 border border-slate-200/80 text-slate-700 transition-all text-center"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Date Inputs: From Date to To Date */}
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* From Date */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                  <span>From Date</span>
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={e => setStartDate(e.target.value)}
                  className="w-full bg-white text-slate-800 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 appearance-none box-border"
                />
              </div>

              {/* To Date */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                  <span>To Date</span>
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={e => setEndDate(e.target.value)}
                  className="w-full bg-white text-slate-800 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 appearance-none box-border"
                />
              </div>
            </div>

            {/* Active Range Preview */}
            <div className="flex items-center justify-between text-xs pt-1 px-1 text-slate-600 font-medium">
              <span className="flex items-center gap-1">
                <span>Range:</span>
                <span className="font-bold text-slate-800">
                  {startDate ? startDate : 'Start'}
                </span>
                <ArrowRight className="w-3 h-3 text-slate-400" />
                <span className="font-bold text-slate-800">
                  {endDate ? endDate : 'Till Now'}
                </span>
              </span>
              {isFilterActive && (
                <span className="text-emerald-700 font-bold bg-emerald-100/80 px-2 py-0.5 rounded-full text-[11px]">
                  Filter Ready
                </span>
              )}
            </div>
          </div>

          {/* Info note */}
          <p className="text-[11px] text-slate-500 italic bg-blue-50/60 p-2.5 rounded-xl border border-blue-100 leading-relaxed">
            💡 <strong>Note:</strong> When a filter is applied, Dashboard stat cards (Revenue, Expenses, Net Profit), client orders, labour expenses, and material expenses will reflect only the selected date range.
          </p>

          {/* Action Buttons */}
          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center sm:justify-between gap-2.5 pt-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear Filter (All Data)</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="w-1/2 sm:w-auto px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors text-center"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="w-1/2 sm:w-auto px-6 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white shadow-md shadow-indigo-200 transition-all flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Apply Filter</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
