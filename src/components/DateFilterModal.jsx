import React, { useState, useEffect } from 'react';
import { X, Calendar, Filter, RotateCcw, Check, ArrowRight, Zap, Lightbulb } from 'lucide-react';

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/40 overflow-y-auto">
      <div
        className="bg-app-surface rounded-3xl shadow-lg w-full max-w-lg p-5 animate-bounce-in"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-hero text-pop flex items-center justify-center shrink-0">
              <Filter className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-t-primary leading-tight">
                Date Range Filter
              </h2>
              <p className="text-xs text-t-muted mt-0.5">
                Filter dashboard, client orders, labour, and expenses
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-field text-t-muted transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleApply} className="space-y-5">
          {/* Quick Presets */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-t-muted mb-2">
              <Zap className="w-3.5 h-3.5 text-pop-dark shrink-0" />
              Quick Select (1-Click Presets)
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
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
                  className="min-h-[40px] px-2 py-2 text-xs font-semibold rounded-full bg-field text-t-primary active:bg-accent-soft active:scale-95 transition-all text-center"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Date Inputs: From Date to To Date */}
          <div className="bg-tint p-4 rounded-2xl space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* From Date */}
              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-t-muted mb-1.5">
                  <Calendar className="w-3.5 h-3.5 text-accent" />
                  <span>From Date</span>
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={e => setStartDate(e.target.value)}
                  className="w-full text-t-primary px-4 py-3 rounded-xl text-sm appearance-none box-border"
                />
              </div>

              {/* To Date */}
              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-t-muted mb-1.5">
                  <Calendar className="w-3.5 h-3.5 text-accent" />
                  <span>To Date</span>
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={e => setEndDate(e.target.value)}
                  className="w-full text-t-primary px-4 py-3 rounded-xl text-sm appearance-none box-border"
                />
              </div>
            </div>

            {/* Active Range Preview */}
            <div className="flex items-center justify-between gap-2 text-xs px-1 text-t-secondary font-medium">
              <span className="flex items-center gap-1 flex-wrap">
                <span>Range:</span>
                <span className="font-bold text-t-primary">
                  {startDate ? startDate : 'Start'}
                </span>
                <ArrowRight className="w-3 h-3 text-t-muted" />
                <span className="font-bold text-t-primary">
                  {endDate ? endDate : 'Till Now'}
                </span>
              </span>
              {isFilterActive && (
                <span className="text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-0.5 rounded-full text-xs shrink-0">
                  Filter Ready
                </span>
              )}
            </div>
          </div>

          {/* Info note */}
          <div className="flex items-start gap-3 bg-field p-3 rounded-2xl">
            <div className="w-8 h-8 rounded-xl bg-tint text-pop-dark flex items-center justify-center shrink-0">
              <Lightbulb className="w-4 h-4" />
            </div>
            <p className="text-xs text-t-secondary leading-relaxed">
              <strong className="text-t-primary">Note:</strong> When a filter is applied, Dashboard stat cards (Revenue, Expenses, Net Profit), client orders, labour expenses, and material expenses will reflect only the selected date range.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center sm:justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-full text-sm font-semibold text-t-secondary bg-field active:scale-95 transition-all flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Clear Filter (All Data)</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="w-1/2 sm:w-auto min-h-[44px] px-5 py-2.5 rounded-full text-sm font-semibold text-t-secondary bg-field active:scale-95 transition-all text-center"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="w-1/2 sm:w-auto min-h-[44px] px-6 py-2.5 rounded-full text-sm font-semibold bg-accent text-accent-text active:scale-95 transition-all flex items-center justify-center gap-1.5"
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
