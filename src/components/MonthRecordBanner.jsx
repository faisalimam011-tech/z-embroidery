import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, RefreshCw, X } from 'lucide-react';
import { identifyMonthFromRange, formatRangeLabel, getMonthRange } from '../utils/dateHelper';

const MONTH_NAMES = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December'
];
const MONTH_SHORT = [
  'Jan','Feb','Mar','Apr','May','Jun',
  'Jul','Aug','Sep','Oct','Nov','Dec'
];

export default function MonthRecordBanner({
  dateRange,
  onShiftMonth,
  onSetCurrentMonth,
  onClearFilter,
  onSelectPeriod,
  workCount = 0,
  labourCount = 0,
  expenseCount = 0,
  isLoading = false,
}) {
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(() => getMonthRange().year);

  const currentMonthInfo = getMonthRange();
  const activeMonthInfo = identifyMonthFromRange(dateRange.startDate, dateRange.endDate);
  const isAllTime = !dateRange.startDate && !dateRange.endDate;

  const isCurrentMonth =
    activeMonthInfo &&
    activeMonthInfo.year === currentMonthInfo.year &&
    activeMonthInfo.monthIndex === currentMonthInfo.monthIndex;

  let displayMode = 'month';
  if (isAllTime) displayMode = 'alltime';
  else if (!activeMonthInfo) displayMode = 'custom';

  const rangeLabel = isAllTime
    ? 'Complete History'
    : formatRangeLabel(dateRange.startDate, dateRange.endDate);

  const openPicker = () => {
    setPickerYear(activeMonthInfo ? activeMonthInfo.year : currentMonthInfo.year);
    setIsPickerOpen(true);
  };

  const handlePickerSelectMonth = (monthIndex) => {
    onSelectPeriod(monthIndex, pickerYear);
    setIsPickerOpen(false);
  };

  const handleAllTime = () => {
    onClearFilter();
    setIsPickerOpen(false);
  };

  return (
    <>
      <div className="mb-4 px-3.5 sm:px-4 py-3 bg-app-surface rounded-2xl border border-app-border">
        {/* Top row: label + current badge/button */}
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-[10px] font-semibold text-t-muted uppercase tracking-wider">
            Monthly Record
          </span>
          {isCurrentMonth ? (
            <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
              Current
            </span>
          ) : (
            <button
              onClick={onSetCurrentMonth}
              disabled={isLoading}
              className="text-[10px] font-semibold text-accent hover:text-accent-dark px-2 py-0.5 rounded-lg hover:bg-accent-soft transition-colors disabled:opacity-50"
            >
              → Current Month
            </button>
          )}
        </div>

        {/* Month navigation row */}
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={() => onShiftMonth(-1)}
            disabled={isLoading || isAllTime}
            title="Previous Month"
            className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-app-bg text-t-secondary hover:text-t-primary transition-all active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed shrink-0"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <button
            onClick={openPicker}
            disabled={isLoading}
            className="flex-1 flex items-center justify-center gap-2 py-1.5 rounded-xl hover:bg-app-bg transition-colors disabled:opacity-70 group"
          >
            {isLoading && (
              <RefreshCw className="w-4 h-4 animate-spin text-accent shrink-0" />
            )}
            {displayMode === 'month' && (
              <span className="text-base sm:text-lg font-semibold text-t-primary group-hover:text-accent transition-colors">
                {activeMonthInfo.monthName}{' '}
                <span className="font-normal text-t-secondary text-sm sm:text-base">
                  {activeMonthInfo.year}
                </span>
              </span>
            )}
            {displayMode === 'alltime' && (
              <span className="text-base font-semibold text-t-primary group-hover:text-accent transition-colors">
                All Time
              </span>
            )}
            {displayMode === 'custom' && (
              <span className="text-sm font-medium text-t-secondary group-hover:text-accent transition-colors">
                {rangeLabel}
              </span>
            )}
          </button>

          <button
            onClick={() => onShiftMonth(1)}
            disabled={isLoading || isAllTime}
            title="Next Month"
            className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-app-bg text-t-secondary hover:text-t-primary transition-all active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed shrink-0"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Range label + counts */}
        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-app-border pt-2">
          <span className="text-[11px] text-t-muted truncate">{rangeLabel}</span>
          <span className="text-[10px] text-t-muted shrink-0">
            {workCount} Orders · {labourCount} Labour · {expenseCount} Exp
          </span>
        </div>
      </div>

      {/* Period Picker Modal */}
      {isPickerOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/60 backdrop-blur-sm"
          onClick={() => setIsPickerOpen(false)}
        >
          <div
            className="bg-app-surface w-full sm:max-w-xs rounded-t-3xl sm:rounded-3xl border border-app-border shadow-2xl animate-slide-up"
            onClick={e => e.stopPropagation()}
          >
            {/* Drag handle (mobile only) */}
            <div className="flex justify-center pt-2.5 pb-0.5 sm:hidden">
              <div className="w-8 h-1 bg-app-border rounded-full" />
            </div>

            {/* Header */}
            <div className="px-5 py-3 flex items-center justify-between border-b border-app-border">
              <h3 className="text-[15px] font-semibold text-t-primary">Select Period</h3>
              <button
                onClick={() => setIsPickerOpen(false)}
                className="p-1.5 rounded-lg hover:bg-app-bg transition-colors"
              >
                <X className="w-4 h-4 text-t-muted" />
              </button>
            </div>

            <div className="px-5 py-4">
              {/* Year navigation */}
              <div className="flex items-center justify-between mb-4">
                <button
                  onClick={() => setPickerYear(y => y - 1)}
                  className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-app-bg text-t-secondary hover:text-t-primary transition-all active:scale-90"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <span className="text-base font-semibold text-t-primary">{pickerYear}</span>
                <button
                  onClick={() => setPickerYear(y => y + 1)}
                  className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-app-bg text-t-secondary hover:text-t-primary transition-all active:scale-90"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>

              {/* Month grid */}
              <div className="grid grid-cols-3 gap-2">
                {MONTH_NAMES.map((name, idx) => {
                  const isSelected =
                    activeMonthInfo &&
                    activeMonthInfo.monthIndex === idx &&
                    activeMonthInfo.year === pickerYear;
                  const isCurrent =
                    currentMonthInfo.monthIndex === idx &&
                    currentMonthInfo.year === pickerYear;
                  return (
                    <button
                      key={idx}
                      onClick={() => handlePickerSelectMonth(idx)}
                      className={`relative py-2.5 rounded-xl text-sm transition-all active:scale-95 ${
                        isSelected
                          ? 'bg-accent text-accent-text font-semibold'
                          : isCurrent
                            ? 'border border-accent text-accent font-medium hover:bg-accent-soft'
                            : 'bg-app-bg text-t-primary font-normal hover:bg-app-border'
                      }`}
                    >
                      {MONTH_SHORT[idx]}
                      {isCurrent && !isSelected && (
                        <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-accent" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* All Time option */}
              <div className="mt-4 pt-3 border-t border-app-border">
                <button
                  onClick={handleAllTime}
                  className={`w-full py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isAllTime
                      ? 'bg-accent-soft text-accent border border-accent/30'
                      : 'text-t-secondary hover:bg-app-bg'
                  }`}
                >
                  {isAllTime ? '✓ Viewing All Time' : 'View All Time'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
