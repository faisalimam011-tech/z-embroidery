import React, { useState, useMemo } from 'react';
import {
  ChevronLeft, ChevronRight, RefreshCw, X,
  Scissors, Pencil, Trash2, CalendarDays,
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

function WorkerAvatar({ worker, size = 40, onDark = false }) {
  const s = `${size}px`;
  if (worker?.profilePicture) {
    return (
      <img
        src={worker.profilePicture}
        alt={worker.name}
        style={{ width: s, height: s }}
        className="rounded-2xl object-cover shrink-0"
      />
    );
  }
  return (
    <div
      style={{ width: s, height: s }}
      className={`rounded-2xl flex items-center justify-center font-bold shrink-0 text-lg ${
        onDark ? 'bg-white/15 text-pop' : 'bg-app-surface text-accent'
      }`}
    >
      {worker?.name?.charAt(0) || '?'}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 rounded-2xl bg-tint">
      <div className="w-12 h-12 rounded-xl bg-app-surface text-accent flex items-center justify-center mb-3">
        <Scissors className="w-6 h-6" />
      </div>
      <p className="text-sm font-semibold text-t-secondary">No stitch records</p>
      <p className="text-xs text-t-muted mt-1 text-center">No stitch entries found for the selected period.<br />Try another month.</p>
    </div>
  );
}

function StitchRecordRow({ record, onEdit, onDelete, isDeleteMode, index = 0 }) {
  const odd = index % 2 === 0;
  return (
    <div className={`flex items-center gap-3 rounded-2xl p-4 ${odd ? 'bg-app-surface' : 'bg-tint'}`}>
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-accent ${odd ? 'bg-tint' : 'bg-app-surface'}`}>
        <Scissors className="w-5 h-5" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-t-primary">{formatDay(record.date)}</p>
        {record.reason && (
          <p className="text-xs text-t-muted truncate">{record.reason}</p>
        )}
      </div>
      <span className="text-sm font-bold text-t-primary shrink-0">
        {formatStitches(record.stitchCount)} stitches
      </span>
      <button
        onClick={() => onEdit(record)}
        className="w-10 h-10 flex items-center justify-center rounded-full bg-field text-accent active:scale-95 transition-all shrink-0"
        title="Edit"
      >
        <Pencil className="w-4 h-4" />
      </button>
      {isDeleteMode && (
        <button
          onClick={() => onDelete(record.id)}
          className="w-10 h-10 flex items-center justify-center rounded-full bg-rose-50 text-rose-600 active:scale-95 transition-all shrink-0"
          title="Delete"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

function WorkerStitchSection({ worker, records, onEdit, onDelete, hero = false }) {
  const isDeleteMode = useDeleteMode();

  const total = useMemo(
    () => records.reduce((s, r) => s + (Number(r.stitchCount) || 0), 0),
    [records],
  );

  return (
    <div className="space-y-3">
      {/* Worker profile header */}
      <div className={`rounded-3xl p-4 flex items-center gap-3 ${hero ? 'bg-hero text-hero-text' : 'bg-tint'}`}>
        <WorkerAvatar worker={worker} size={48} onDark={hero} />
        <div className="flex-1 min-w-0">
          <p className="text-base font-bold truncate">{worker?.name || 'Unknown'}</p>
          <p className={`text-xs ${hero ? 'text-white/70' : 'text-t-muted'}`}>Labour Worker</p>
        </div>
        {total > 0 && (
          <div className="text-right shrink-0">
            <p className={`text-xl font-bold ${hero ? 'text-pop' : 'text-accent'}`}>{formatStitches(total)}</p>
            <p className={`text-t11 ${hero ? 'text-white/70' : 'text-t-muted'}`}>{records.length} {records.length === 1 ? 'entry' : 'entries'}</p>
          </div>
        )}
      </div>

      {/* Records list */}
      {records.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="space-y-3">
          {records.map((record, idx) => (
            <StitchRecordRow
              key={record.id || idx}
              record={record}
              index={idx}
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
        <div className="flex items-center gap-3 px-1 pt-2 pb-4">
          <button
            onClick={onBack}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-app-surface text-accent active:scale-90 transition-all shrink-0"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold text-t-primary leading-tight">Stitch <span className="text-pop">History</span></h1>
            <p className="text-xs text-t-muted mt-0.5">Labour stitch production records</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
            <Scissors className="w-5 h-5" />
          </div>
        </div>

        {/* Month Navigator */}
        <div className="mb-3 p-3 bg-app-surface rounded-2xl">
          <div className="flex items-center justify-between gap-2">
            <button
              onClick={() => onShiftMonth && onShiftMonth(-1)}
              disabled={isLoading || isAllTime}
              className="w-10 h-10 flex items-center justify-center rounded-full bg-field text-accent transition-all active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed shrink-0"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <button
              onClick={openPicker}
              disabled={isLoading}
              className="flex-1 flex items-center justify-center gap-2 py-2 rounded-full transition-colors disabled:opacity-70 group"
            >
              {isLoading && <RefreshCw className="w-4 h-4 animate-spin text-accent shrink-0" />}
              <CalendarDays className="w-4 h-4 text-pop-dark shrink-0" />
              <span className="text-base font-bold text-t-primary">
                {displayLabel}
              </span>
            </button>

            <button
              onClick={() => onShiftMonth && onShiftMonth(1)}
              disabled={isLoading || isAllTime}
              className="w-10 h-10 flex items-center justify-center rounded-full bg-field text-accent transition-all active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed shrink-0"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Current month shortcut */}
          {!isAllTime && !(activeMonthInfo?.year === currentMonthInfo.year && activeMonthInfo?.monthIndex === currentMonthInfo.monthIndex) && (
            <div className="mt-2 flex justify-center">
              <button
                onClick={() => onSetCurrentMonth && onSetCurrentMonth()}
                disabled={isLoading}
                className="px-4 min-h-[36px] rounded-full bg-tint text-xs font-semibold text-pop-dark disabled:opacity-50"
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
              className={`px-5 min-h-[40px] rounded-full text-sm font-semibold transition-all active:scale-95 ${
                selectedWorker === 'All'
                  ? 'bg-accent text-accent-text'
                  : 'bg-app-surface text-t-secondary'
              }`}
            >
              All Labour
            </button>
            {activeWorkers.map(w => (
              <button
                key={w.name}
                onClick={() => setSelectedWorker(w.name)}
                className={`px-5 min-h-[40px] rounded-full text-sm font-semibold transition-all active:scale-95 ${
                  selectedWorker === w.name
                    ? 'bg-accent text-accent-text'
                    : 'bg-app-surface text-t-secondary'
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
              <div className="bg-hero text-hero-text rounded-3xl p-4 flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-white/70 font-medium">{displayLabel} Production</p>
                  <p className="text-3xl font-bold mt-1 leading-tight">{formatStitches(summaryTotal)}</p>
                  <p className="text-xs text-white/70 mt-0.5">total stitches</p>
                  <p className="inline-block mt-3 rounded-full bg-pop text-white px-3 py-1 text-xs font-semibold">
                    {summaryCount} {summaryCount === 1 ? 'entry' : 'entries'} · {summaryWorkerCount} {summaryWorkerCount === 1 ? 'worker' : 'workers'}
                  </p>
                </div>
                <div className="w-14 h-14 rounded-2xl bg-white/15 text-pop flex items-center justify-center shrink-0">
                  <Scissors className="w-7 h-7" />
                </div>
              </div>
            )}

            {/* Per-worker sections */}
            <div className="space-y-5">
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
            hero
          />
        )}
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
            <div className="flex justify-center pt-3 sm:hidden">
              <div className="w-10 h-1 bg-field rounded-full" />
            </div>
            <div className="px-5 pt-4 pb-1 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
                  <CalendarDays className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-t-primary">Select Period</h3>
              </div>
              <button
                onClick={() => setIsPickerOpen(false)}
                className="w-9 h-9 flex items-center justify-center rounded-full bg-field text-t-secondary active:scale-95 transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="px-5 pt-3 pb-6">
              {/* Year navigation */}
              <div className="flex items-center justify-between mb-4">
                <button
                  onClick={() => setPickerYear(y => y - 1)}
                  className="w-10 h-10 flex items-center justify-center rounded-full bg-field text-accent transition-all active:scale-90"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <span className="text-base font-bold text-t-primary">{pickerYear}</span>
                <button
                  onClick={() => setPickerYear(y => y + 1)}
                  className="w-10 h-10 flex items-center justify-center rounded-full bg-field text-accent transition-all active:scale-90"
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
                      className={`relative py-3 rounded-full text-sm transition-all active:scale-95 ${
                        isSelected
                          ? 'bg-accent text-accent-text font-semibold'
                          : isCurrent
                            ? 'bg-tint text-accent font-semibold'
                            : 'bg-field text-t-primary font-medium'
                      }`}
                    >
                      {MONTH_SHORT[idx]}
                      {isCurrent && !isSelected && (
                        <span className="absolute top-1.5 right-3 w-1.5 h-1.5 rounded-full bg-pop" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Bottom options */}
              <div className="mt-4 space-y-2">
                <button
                  onClick={() => { onSetCurrentMonth && onSetCurrentMonth(); setIsPickerOpen(false); }}
                  className="w-full py-3 rounded-full text-sm font-semibold bg-field text-t-primary active:scale-95 transition-all"
                >
                  Current Month
                </button>
                <button
                  onClick={handleAllTime}
                  className={`w-full py-3 rounded-full text-sm font-semibold active:scale-95 transition-all ${
                    isAllTime
                      ? 'bg-pop text-white'
                      : 'bg-tint text-pop-dark'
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
