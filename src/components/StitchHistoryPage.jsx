import React, { useState, useMemo } from 'react';
import {
  ChevronLeft, ChevronRight, RefreshCw, X,
  Scissors, Pencil, Trash2,
} from 'lucide-react';
import { identifyMonthFromRange, formatRangeLabel, getMonthRange, getMonthRangeFromParts } from '../utils/dateHelper';
import { useDeleteMode } from '../contexts/DeleteModeContext';

const MONTH_NAMES = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];
const MONTH_SHORT = [
  'Jan','Feb','Mar','Apr','May','Jun',
  'Jul','Aug','Sep','Oct','Nov','Dec',
];

function formatStitches(val) {
  return (val || 0).toLocaleString('en-IN');
}

function formatDay(dateStr) {
  if (!dateStr) return '';
  const [, m, d] = dateStr.split('-');
  return `${d} ${MONTH_SHORT[Number(m) - 1]}`;
}

function WorkerAvatar({ worker, size = 40 }) {
  const s = `${size}px`;
  if (worker?.profilePicture) {
    return (
      <img
        src={worker.profilePicture}
        alt={worker.name}
        style={{ width: s, height: s }}
        className="rounded-full object-cover border border-app-border shrink-0"
      />
    );
  }
  return (
    <div
      style={{ width: s, height: s }}
      className="rounded-full bg-accent-soft border border-app-border flex items-center justify-center text-accent font-semibold shrink-0 text-[15px]"
    >
      {worker?.name?.charAt(0) || '?'}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4">
      <div className="w-12 h-12 rounded-2xl bg-app-bg border border-app-border flex items-center justify-center mb-3">
        <Scissors className="w-6 h-6 text-t-muted" />
      </div>
      <p className="text-[14px] font-medium text-t-secondary">No stitch records</p>
      <p className="text-[12px] text-t-muted mt-1 text-center">No stitch entries found for the selected period.<br />Try another month.</p>
    </div>
  );
}

function StitchRecordRow({ record, onEdit, onDelete, isDeleteMode }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <div className="w-7 h-7 rounded-full bg-accent-soft border border-app-border flex items-center justify-center shrink-0">
        <Scissors className="w-3.5 h-3.5 text-accent" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[12px] font-medium text-t-primary">{formatDay(record.date)}</p>
        {record.reason && (
          <p className="text-[11px] text-t-muted truncate">{record.reason}</p>
        )}
      </div>
      <span className="text-[13px] font-semibold text-t-primary shrink-0">
        {formatStitches(record.stitchCount)} stitches
      </span>
      <button
        onClick={() => onEdit(record)}
        className="p-1.5 rounded-lg hover:bg-app-bg transition-colors ml-1 shrink-0"
        title="Edit"
      >
        <Pencil className="w-3.5 h-3.5 text-t-muted" />
      </button>
      {isDeleteMode && (
        <button
          onClick={() => onDelete(record.id)}
          className="p-1.5 rounded-lg hover:bg-app-bg transition-colors shrink-0"
          title="Delete"
        >
          <Trash2 className="w-3.5 h-3.5 text-rose-500" />
        </button>
      )}
    </div>
  );
}

function WorkerStitchSection({ worker, records, onEdit, onDelete }) {
  const { isDeleteMode } = useDeleteMode();

  const total = useMemo(
    () => records.reduce((s, r) => s + (Number(r.stitchCount) || 0), 0),
    [records],
  );

  return (
    <div className="space-y-3">
      {/* Worker profile header */}
      <div className="bg-app-surface border border-app-border rounded-2xl px-4 py-3 flex items-center gap-3">
        <WorkerAvatar worker={worker} size={42} />
        <div className="flex-1 min-w-0">
          <p className="text-[15px] font-semibold text-t-primary">{worker?.name || 'Unknown'}</p>
          <p className="text-[12px] text-t-muted">Labour Worker</p>
        </div>
        {total > 0 && (
          <div className="text-right shrink-0">
            <p className="text-[16px] font-semibold text-accent">{formatStitches(total)}</p>
            <p className="text-[10px] text-t-muted">{records.length} {records.length === 1 ? 'entry' : 'entries'}</p>
          </div>
        )}
      </div>

      {/* Records list */}
      {records.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="bg-app-surface border border-app-border rounded-2xl overflow-hidden divide-y divide-app-border">
          {records.map((record, idx) => (
            <StitchRecordRow
              key={record.id || idx}
              record={record}
              onEdit={onEdit}
              onDelete={onDelete}
              isDeleteMode={isDeleteMode}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function StitchHistoryPage({
  stitchData = [],
  workers = [],
  dateRange = { startDate: '', endDate: '' },
  onShiftMonth,
  onSetCurrentMonth,
  onSelectPeriod,
  onClearFilter,
  isLoading = false,
  onBack,
  onEdit,
  onDelete,
  defaultWorkerName = '',
}) {
  const [selectedWorker, setSelectedWorker] = useState(() => defaultWorkerName || 'All');
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(() => getMonthRange().year);

  const currentMonthInfo = getMonthRange();
  const activeMonthInfo = identifyMonthFromRange(dateRange.startDate, dateRange.endDate);
  const isAllTime = !dateRange.startDate && !dateRange.endDate;

  const displayLabel = isAllTime
    ? 'All Time'
    : activeMonthInfo
      ? `${activeMonthInfo.monthName} ${activeMonthInfo.year}`
      : formatRangeLabel(dateRange.startDate, dateRange.endDate);

  const openPicker = () => {
    setPickerYear(activeMonthInfo ? activeMonthInfo.year : currentMonthInfo.year);
    setIsPickerOpen(true);
  };

  const handlePickerSelectMonth = (monthIndex) => {
    onSelectPeriod && onSelectPeriod(monthIndex, pickerYear);
    setIsPickerOpen(false);
  };

  const handleAllTime = () => {
    onClearFilter && onClearFilter();
    setIsPickerOpen(false);
  };

  const activeWorkers = workers.filter(w => w.isActive !== false);

  // Group stitchData by worker, sorted newest-first within each group
  const workerRecordsMap = useMemo(() => {
    const map = {};
    activeWorkers.forEach(w => { map[w.name] = []; });
    stitchData.forEach(s => {
      if (!map[s.labourName]) map[s.labourName] = [];
      map[s.labourName].push(s);
    });
    Object.values(map).forEach(arr => arr.sort((a, b) => b.date.localeCompare(a.date)));
    return map;
  }, [stitchData, activeWorkers]);

  // Summary totals (All Labour view)
  const summaryTotal = useMemo(
    () => stitchData.reduce((s, r) => s + (Number(r.stitchCount) || 0), 0),
    [stitchData],
  );
  const summaryCount = stitchData.length;
  const summaryWorkerCount = useMemo(
    () => new Set(stitchData.map(r => r.labourName)).size,
    [stitchData],
  );

  // Single-worker totals (for the selected worker's summary area)
  const singleWorkerRecords = selectedWorker !== 'All' ? (workerRecordsMap[selectedWorker] || []) : [];
  const singleWorkerTotal = useMemo(
    () => singleWorkerRecords.reduce((s, r) => s + (Number(r.stitchCount) || 0), 0),
    [singleWorkerRecords],
  );

  return (
    <>
      <div className="max-w-lg mx-auto pb-28">

        {/* Header */}
        <div className="flex items-start gap-3 px-1 pt-2 pb-4">
          <button
            onClick={onBack}
            className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-app-bg text-t-secondary hover:text-t-primary transition-all active:scale-90 shrink-0 mt-0.5"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-[18px] font-semibold text-t-primary leading-tight">Stitch History</h1>
            <p className="text-[12px] text-t-muted mt-0.5">Labour stitch production records</p>
          </div>
        </div>

        {/* Month Navigator */}
        <div className="mb-3 px-3.5 sm:px-4 py-3 bg-app-surface rounded-2xl border border-app-border">
          <div className="flex items-center justify-between gap-2">
            <button
              onClick={() => onShiftMonth && onShiftMonth(-1)}
              disabled={isLoading || isAllTime}
              className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-app-bg text-t-secondary hover:text-t-primary transition-all active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed shrink-0"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <button
              onClick={openPicker}
              disabled={isLoading}
              className="flex-1 flex items-center justify-center gap-2 py-1.5 rounded-xl hover:bg-app-bg transition-colors disabled:opacity-70 group"
            >
              {isLoading && <RefreshCw className="w-4 h-4 animate-spin text-accent shrink-0" />}
              <span className="text-base sm:text-lg font-semibold text-t-primary group-hover:text-accent transition-colors">
                {displayLabel}
              </span>
            </button>

            <button
              onClick={() => onShiftMonth && onShiftMonth(1)}
              disabled={isLoading || isAllTime}
              className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-app-bg text-t-secondary hover:text-t-primary transition-all active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed shrink-0"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Current month shortcut */}
          {!isAllTime && !(activeMonthInfo?.year === currentMonthInfo.year && activeMonthInfo?.monthIndex === currentMonthInfo.monthIndex) && (
            <div className="mt-2 pt-2 border-t border-app-border flex justify-center">
              <button
                onClick={() => onSetCurrentMonth && onSetCurrentMonth()}
                disabled={isLoading}
                className="text-[11px] font-medium text-accent hover:text-accent-dark transition-colors disabled:opacity-50"
              >
                → Current Month
              </button>
            </div>
          )}
        </div>

        {/* Worker filter chips */}
        <div className="mb-4 overflow-x-auto pb-1">
          <div className="flex gap-2 min-w-max">
            <button
              onClick={() => setSelectedWorker('All')}
              className={`px-4 py-2 rounded-xl text-[13px] font-medium transition-all ${
                selectedWorker === 'All'
                  ? 'bg-accent text-accent-text'
                  : 'bg-app-bg border border-app-border text-t-secondary hover:text-t-primary'
              }`}
            >
              All Labour
            </button>
            {activeWorkers.map(w => (
              <button
                key={w.name}
                onClick={() => setSelectedWorker(w.name)}
                className={`px-4 py-2 rounded-xl text-[13px] font-medium transition-all ${
                  selectedWorker === w.name
                    ? 'bg-accent text-accent-text'
                    : 'bg-app-bg border border-app-border text-t-secondary hover:text-t-primary'
                }`}
              >
                {w.name}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        {selectedWorker === 'All' ? (
          <div className="space-y-3">
            {/* Summary card */}
            {summaryCount > 0 && (
              <div className="bg-app-surface border border-app-border rounded-2xl px-4 py-4 mb-2">
                <p className="text-[12px] text-t-muted font-normal">{displayLabel} Production</p>
                <p className="text-[22px] font-semibold text-t-primary mt-1">{formatStitches(summaryTotal)}</p>
                <p className="text-[11px] text-t-muted mt-0.5">total stitches</p>
                <p className="text-[12px] text-t-secondary mt-2 font-medium">
                  {summaryCount} {summaryCount === 1 ? 'entry' : 'entries'} · {summaryWorkerCount} {summaryWorkerCount === 1 ? 'worker' : 'workers'}
                </p>
              </div>
            )}

            {/* Per-worker sections */}
            <div className="space-y-6">
              {activeWorkers
                .filter(w => (workerRecordsMap[w.name] || []).length > 0)
                .map(w => (
                  <WorkerStitchSection
                    key={w.name}
                    worker={w}
                    records={workerRecordsMap[w.name] || []}
                    onEdit={onEdit}
                    onDelete={onDelete}
                  />
                ))
              }
              {activeWorkers.every(w => (workerRecordsMap[w.name] || []).length === 0) && (
                <EmptyState />
              )}
            </div>
          </div>
        ) : (
          <WorkerStitchSection
            worker={activeWorkers.find(w => w.name === selectedWorker)}
            records={workerRecordsMap[selectedWorker] || []}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        )}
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
            <div className="flex justify-center pt-2.5 pb-0.5 sm:hidden">
              <div className="w-8 h-1 bg-app-border rounded-full" />
            </div>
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
                  const isSelected = activeMonthInfo && activeMonthInfo.monthIndex === idx && activeMonthInfo.year === pickerYear;
                  const isCurrent = currentMonthInfo.monthIndex === idx && currentMonthInfo.year === pickerYear;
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

              {/* Bottom options */}
              <div className="mt-4 pt-3 border-t border-app-border space-y-1">
                <button
                  onClick={() => { onSetCurrentMonth && onSetCurrentMonth(); setIsPickerOpen(false); }}
                  className="w-full py-2.5 rounded-xl text-sm font-medium text-t-secondary hover:bg-app-bg transition-all"
                >
                  Current Month
                </button>
                <button
                  onClick={handleAllTime}
                  className={`w-full py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isAllTime
                      ? 'bg-accent-soft text-accent border border-accent/30'
                      : 'text-t-muted hover:bg-app-bg'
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
