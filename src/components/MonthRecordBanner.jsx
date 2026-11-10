import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, RefreshCw, X, CalendarDays } from 'lucide-react';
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
      <div className="mb-4 p-4 bg-hero text-hero-text rounded-3xl">
        {/* Top row: label + current badge/button */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="flex items-center gap-2 text-xs font-semibold text-white/70 uppercase tracking-wider">
            <CalendarDays className="w-4 h-4 text-pop shrink-0" />
            Monthly Record
          </span>
          {isCurrentMonth ? (
            <span className="text-xs font-semibold text-white bg-pop px-2.5 py-0.5 rounded-full flex items-center gap-1.5 shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />
              Current
            </span>
          ) : (
            <button
              onClick={onSetCurrentMonth}
              disabled={isLoading}
              className="text-xs font-semibold text-white bg-pop px-3.5 py-1.5 rounded-full active:scale-95 transition-all disabled:opacity-50"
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
            className="w-10 h-10 flex items-center justify-center rounded-full bg-white/10 text-hero-text transition-all active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed shrink-0"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <button
            onClick={openPicker}
            disabled={isLoading}
            className="flex-1 flex items-center justify-center gap-2 py-1.5 rounded-2xl transition-colors disabled:opacity-70"
          >
            {isLoading && (
              <RefreshCw className="w-4 h-4 animate-spin text-pop shrink-0" />
            )}
            {displayMode === 'month' && (
              <span className="text-lg sm:text-xl font-bold text-hero-text">
                {activeMonthInfo.monthName}{' '}
                <span className="font-medium text-white/70 text-sm sm:text-base">
                  {activeMonthInfo.year}
                </span>
              </span>
            )}
            {displayMode === 'alltime' && (
              <span className="text-lg font-bold text-hero-text">
                All Time
              </span>
            )}
            {displayMode === 'custom' && (
              <span className="text-sm font-semibold text-hero-text">
                {rangeLabel}
              </span>
            )}
          </button>

          <button
            onClick={() => onShiftMonth(1)}
            disabled={isLoading || isAllTime}
            title="Next Month"
            className="w-10 h-10 flex items-center justify-center rounded-full bg-white/10 text-hero-text transition-all active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed shrink-0"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Range label + counts */}
        <div className="mt-3 flex items-center justify-between gap-2 bg-white/10 rounded-2xl px-3.5 py-2.5">
          <span className="text-xs text-white/70 truncate">{rangeLabel}</span>
          <span className="text-xs font-semibold text-hero-text shrink-0">
            {workCount} Orders · {labourCount} Labour · {expenseCount} Exp
          </span>
        </div>
      </div>

      {/* Period Picker Modal */}
      {isPickerOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 bg-black/40"
          onClick={() => setIsPickerOpen(false)}
        >
          <div
            className="bg-app-surface w-full sm:max-w-xs rounded-t-3xl sm:rounded-3xl shadow-lg animate-slide-up"
            onClick={e => e.stopPropagation()}
          >
            {/* Drag handle (mobile only) */}
            <div className="flex justify-center pt-3 pb-1 sm:hidden">
              <div className="w-10 h-1 bg-field rounded-full" />
            </div>

            {/* Header */}
            <div className="px-5 pt-3 pb-1 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
                  <CalendarDays className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-t-primary">Select Period</h3>
              </div>
              <button
                onClick={() => setIsPickerOpen(false)}
                className="w-10 h-10 flex items-center justify-center rounded-full bg-field text-t-muted transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 pt-3 pb-6">
              {/* Year navigation */}
              <div className="flex items-center justify-between mb-4">
                <button
                  onClick={() => setPickerYear(y => y - 1)}
                  className="w-10 h-10 flex items-center justify-center rounded-full bg-field text-t-secondary transition-all active:scale-90"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <span className="text-base font-bold text-t-primary">{pickerYear}</span>
                <button
                  onClick={() => setPickerYear(y => y + 1)}
                  className="w-10 h-10 flex items-center justify-center rounded-full bg-field text-t-secondary transition-all active:scale-90"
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
                      className={`relative py-3 rounded-full text-sm transition-all active:scale-95 ${
                        isSelected
                          ? 'bg-accent text-accent-text font-semibold'
                          : isCurrent
                            ? 'bg-pop-soft text-pop-dark font-semibold'
                            : 'bg-field text-t-primary font-medium'
                      }`}
                    >
                      {MONTH_SHORT[idx]}
                      {isCurrent && !isSelected && (
                        <span className="absolute top-2 right-3 w-1.5 h-1.5 rounded-full bg-pop" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* All Time option */}
              <div className="mt-4">
                <button
                  onClick={handleAllTime}
                  className={`w-full py-3 rounded-full text-sm font-semibold transition-all active:scale-95 ${
                    isAllTime
                      ? 'bg-accent-soft text-accent'
                      : 'bg-field text-t-secondary'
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
