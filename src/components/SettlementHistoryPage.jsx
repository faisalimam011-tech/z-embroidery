import React, { useState, useMemo } from 'react';
import {
  ChevronLeft, ChevronRight, ChevronDown, ChevronUp,
  RefreshCw, X, Receipt, Wallet, CheckCircle2, UserX, Sun, Gift,
} from 'lucide-react';
import { identifyMonthFromRange, formatRangeLabel, getMonthRange, getMonthRangeFromParts } from '../utils/dateHelper';

const MONTH_NAMES = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];
const MONTH_SHORT = [
  'Jan','Feb','Mar','Apr','May','Jun',
  'Jul','Aug','Sep','Oct','Nov','Dec',
];

function formatCurrency(val) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(val || 0);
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

function MonthAccordion({ monthKey, monthLabel, events, isOpen, onToggle }) {
  const settlements = events.filter(e => e.type === 'settlement');
  const kharcha = events.filter(e => e.type === 'kharcha');
  const bonuses = events.filter(e => e.type === 'bonus');
  const absents = events.filter(e => e.type === 'absent');
  const holidays = events.filter(e => e.type === 'holiday');

  const totalSettled = settlements.reduce((s, e) => s + (e.data.paidAmount ?? e.data.netPaid ?? 0), 0);
  const totalKharcha = kharcha.reduce((s, e) => s + (Number(e.data.kharcha) || 0), 0);
  const totalBonus = bonuses.reduce((s, e) => s + (Number(e.data.bonusAmount) || 0), 0);
  const absentDays = absents.length;

  const sortedEvents = [...events].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="bg-app-surface border border-app-border rounded-2xl overflow-hidden">
      {/* Accordion header */}
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-app-bg transition-colors text-left"
      >
        <div>
          <p className="text-[14px] font-semibold text-t-primary">{monthLabel}</p>
          <p className="text-[11px] text-t-muted mt-0.5">
            {totalSettled > 0
              ? `${formatCurrency(totalSettled)} settled`
              : 'No settlement'
            }
            {events.length > 0 && ` · ${events.length} record${events.length !== 1 ? 's' : ''}`}
          </p>
        </div>
        {isOpen
          ? <ChevronUp className="w-4 h-4 text-t-muted shrink-0" />
          : <ChevronDown className="w-4 h-4 text-t-muted shrink-0" />
        }
      </button>

      {/* Expanded content */}
      {isOpen && (
        <div className="border-t border-app-border">
          {/* Summary strip */}
          {(totalSettled > 0 || totalKharcha > 0 || totalBonus > 0 || absentDays > 0) && (
            <div className="px-4 py-3 bg-app-bg border-b border-app-border flex flex-wrap gap-x-4 gap-y-1">
              {totalSettled > 0 && (
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-t-muted">Settled</span>
                  <span className="text-[13px] font-semibold text-emerald-700">{formatCurrency(totalSettled)}</span>
                </div>
              )}
              {totalBonus > 0 && (
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-t-muted">Bonus</span>
                  <span className="text-[13px] font-semibold text-emerald-600">+{formatCurrency(totalBonus)}</span>
                </div>
              )}
              {totalKharcha > 0 && (
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-t-muted">Kharcha</span>
                  <span className="text-[13px] font-semibold text-amber-700">{formatCurrency(totalKharcha)}</span>
                </div>
              )}
              {absentDays > 0 && (
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-t-muted">Absent</span>
                  <span className="text-[13px] font-semibold text-rose-700">{absentDays} day{absentDays !== 1 ? 's' : ''}</span>
                </div>
              )}
              {holidays.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-t-muted">Holiday</span>
                  <span className="text-[13px] font-semibold text-blue-600">{holidays.length} day{holidays.length !== 1 ? 's' : ''}</span>
                </div>
              )}
            </div>
          )}

          {/* Timeline */}
          {sortedEvents.length === 0 ? (
            <div className="py-6 text-center text-[12px] text-t-muted">No records</div>
          ) : (
            <div className="divide-y divide-app-border">
              {sortedEvents.map((event, idx) => {
                if (event.type === 'settlement') {
                  const s = event.data;
                  const displayAmount = s.paidAmount ?? s.netPaid ?? 0;
                  const isPartial = s.carryForward > 0;
                  const hasPeriod = s.fromDate && s.toDate;
                  const periodLabel = hasPeriod
                    ? `${formatDay(s.fromDate)} – ${formatDay(s.toDate)}`
                    : null;
                  return (
                    <div key={`s-${s.id}-${idx}`} className="flex items-start gap-3 px-4 py-3">
                      <div className="w-7 h-7 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0 mt-0.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="text-[12px] font-medium text-t-primary">
                            {isPartial ? 'Partial Settlement' : 'Settlement'}
                          </p>
                          {isPartial && (
                            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 border border-amber-200">
                              ₹{Math.round(s.carryForward).toLocaleString('en-IN')} carry fwd
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-t-muted">
                          {periodLabel || formatDay(event.date)}
                          {!periodLabel && ` · settled`}
                        </p>
                        {s.description && (
                          <p className="text-[11px] text-t-muted italic truncate mt-0.5">{s.description}</p>
                        )}
                      </div>
                      <span className="text-[13px] font-semibold text-emerald-700 shrink-0">
                        {formatCurrency(displayAmount)}
                      </span>
                    </div>
                  );
                }
                if (event.type === 'bonus') {
                  return (
                    <div key={`b-${event.data.id}-${idx}`} className="flex items-center gap-3 px-4 py-3 bg-emerald-50/40">
                      <div className="w-7 h-7 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
                        <Gift className="w-3.5 h-3.5 text-emerald-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[12px] font-medium text-emerald-700">Bonus / Incentive</p>
                        <p className="text-[11px] text-t-muted truncate">
                          {formatDay(event.date)}{event.data.bonusReason ? ` · ${event.data.bonusReason}` : ''}
                        </p>
                      </div>
                      <span className="text-[13px] font-semibold text-emerald-700 shrink-0">
                        +{formatCurrency(event.data.bonusAmount)}
                      </span>
                    </div>
                  );
                }
                if (event.type === 'kharcha') {
                  return (
                    <div key={`k-${event.data.id}-${idx}`} className="flex items-center gap-3 px-4 py-3">
                      <div className="w-7 h-7 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                        <Wallet className="w-3.5 h-3.5 text-amber-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[12px] font-medium text-t-primary">Kharcha</p>
                        <p className="text-[11px] text-t-muted truncate">
                          {formatDay(event.date)}{event.data.details ? ` · ${event.data.details}` : ''}
                        </p>
                      </div>
                      <span className="text-[13px] font-semibold text-amber-700 shrink-0">
                        {formatCurrency(event.data.kharcha)}
                      </span>
                    </div>
                  );
                }
                if (event.type === 'absent') {
                  return (
                    <div key={`a-${event.data.id}-${idx}`} className="flex items-center gap-3 px-4 py-3">
                      <div className="w-7 h-7 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center shrink-0">
                        <UserX className="w-3.5 h-3.5 text-rose-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[12px] font-medium text-t-primary">Absent</p>
                        <p className="text-[11px] text-t-muted">
                          {formatDay(event.date)} · {event.data.isHalfDay ? 'Half Day' : 'Full Day'}
                          {event.data.absenceReason ? ` · ${event.data.absenceReason}` : ''}
                        </p>
                      </div>
                      <span className="text-[12px] text-rose-600 shrink-0">
                        {event.data.isHalfDay ? '½ day' : '1 day'}
                      </span>
                    </div>
                  );
                }
                if (event.type === 'holiday') {
                  return (
                    <div key={`h-${event.data.id}-${idx}`} className="flex items-center gap-3 px-4 py-3">
                      <div className="w-7 h-7 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0">
                        <Sun className="w-3.5 h-3.5 text-blue-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[12px] font-medium text-blue-700">Holiday</p>
                        <p className="text-[11px] text-t-muted">
                          {formatDay(event.date)}
                          {event.data.holidayReason ? ` · ${event.data.holidayReason}` : ''}
                        </p>
                      </div>
                      <span className="text-[12px] text-blue-600 shrink-0">₹0</span>
                    </div>
                  );
                }
                return null;
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function WorkerLedger({ worker, events, defaultOpenKey }) {
  const [openKey, setOpenKey] = useState(defaultOpenKey || null);

  const totalSettled = useMemo(
    () => events.filter(e => e.type === 'settlement').reduce((s, e) => s + (e.data.paidAmount ?? e.data.netPaid ?? 0), 0),
    [events],
  );

  if (events.length === 0 && !worker) return null;

  const groupedByMonth = useMemo(() => {
    const map = {};
    events.forEach(event => {
      const [y, m] = event.date.split('-');
      const key = `${y}-${m}`;
      if (!map[key]) map[key] = { key, label: `${MONTH_NAMES[Number(m) - 1]} ${y}`, events: [] };
      map[key].events.push(event);
    });
    return Object.values(map).sort((a, b) => b.key.localeCompare(a.key));
  }, [events]);

  return (
    <div className="space-y-3">
      {/* Worker profile header */}
      <div className="bg-app-surface border border-app-border rounded-2xl px-4 py-3 flex items-center gap-3">
        <WorkerAvatar worker={worker} size={42} />
        <div className="flex-1 min-w-0">
          <p className="text-[15px] font-semibold text-t-primary">{worker?.name || 'Unknown'}</p>
          <p className="text-[12px] text-t-muted">Labour Worker</p>
        </div>
        {totalSettled > 0 && (
          <div className="text-right shrink-0">
            <p className="text-[16px] font-semibold text-accent">{formatCurrency(totalSettled)}</p>
            <p className="text-[10px] text-t-muted">settled</p>
          </div>
        )}
      </div>

      {/* Month accordions */}
      {groupedByMonth.length === 0 ? (
        <EmptyState />
      ) : groupedByMonth.map(group => (
        <MonthAccordion
          key={group.key}
          monthKey={group.key}
          monthLabel={group.label}
          events={group.events}
          isOpen={openKey === group.key}
          onToggle={() => setOpenKey(prev => prev === group.key ? null : group.key)}
        />
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4">
      <div className="w-12 h-12 rounded-2xl bg-app-bg border border-app-border flex items-center justify-center mb-3">
        <Receipt className="w-6 h-6 text-t-muted" />
      </div>
      <p className="text-[14px] font-medium text-t-secondary">No settlement records</p>
      <p className="text-[12px] text-t-muted mt-1 text-center">No records found for the selected period.<br />Try another month.</p>
    </div>
  );
}

export default function SettlementHistoryPage({
  settlementData = [],
  workers = [],
  labourData = [],
  dateRange = { startDate: '', endDate: '' },
  onShiftMonth,
  onSetCurrentMonth,
  onSelectPeriod,
  onClearFilter,
  isLoading = false,
  onBack,
}) {
  const [selectedWorker, setSelectedWorker] = useState('All');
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

  // Filter settlement records by dateRange
  const periodSettlements = useMemo(() => {
    if (isAllTime) return settlementData;
    return settlementData.filter(s =>
      (!dateRange.startDate || s.settledDate >= dateRange.startDate) &&
      (!dateRange.endDate || s.settledDate <= dateRange.endDate)
    );
  }, [settlementData, dateRange, isAllTime]);

  // Kharcha entries from labourData (already date-filtered by App.jsx)
  const periodKharcha = useMemo(() =>
    labourData.filter(l => !l.isAbsent && !l.isHoliday && !l.isBonus && Number(l.kharcha) > 0),
  [labourData]);

  const periodBonus = useMemo(() =>
    labourData.filter(l => l.isBonus && Number(l.bonusAmount) > 0),
  [labourData]);

  const periodAbsent = useMemo(() =>
    labourData.filter(l => l.isAbsent),
  [labourData]);

  const periodHoliday = useMemo(() =>
    labourData.filter(l => l.isHoliday),
  [labourData]);

  // Determine default open month key (current month)
  const defaultOpenKey = activeMonthInfo
    ? `${activeMonthInfo.year}-${String(activeMonthInfo.monthIndex + 1).padStart(2, '0')}`
    : isAllTime
      ? `${currentMonthInfo.year}-${String(currentMonthInfo.monthIndex + 1).padStart(2, '0')}`
      : null;

  // Build per-worker events
  const workerEventsMap = useMemo(() => {
    const map = {};
    workers.forEach(w => { map[w.name] = []; });

    periodSettlements.forEach(s => {
      if (!map[s.labourName]) map[s.labourName] = [];
      map[s.labourName].push({ date: s.settledDate, type: 'settlement', data: s });
    });
    periodKharcha.forEach(k => {
      if (!map[k.labourName]) map[k.labourName] = [];
      map[k.labourName].push({ date: k.date, type: 'kharcha', data: k });
    });
    periodBonus.forEach(b => {
      if (!map[b.labourName]) map[b.labourName] = [];
      map[b.labourName].push({ date: b.date, type: 'bonus', data: b });
    });
    periodAbsent.forEach(a => {
      if (!map[a.labourName]) map[a.labourName] = [];
      map[a.labourName].push({ date: a.date, type: 'absent', data: a });
    });
    periodHoliday.forEach(h => {
      if (!map[h.labourName]) map[h.labourName] = [];
      map[h.labourName].push({ date: h.date, type: 'holiday', data: h });
    });
    return map;
  }, [periodSettlements, periodKharcha, periodBonus, periodAbsent, periodHoliday, workers]);

  const activeWorkers = workers.filter(w => w.isActive !== false);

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
            <h1 className="text-[18px] font-semibold text-t-primary leading-tight">Settlement History</h1>
            <p className="text-[12px] text-t-muted mt-0.5">Labour payment & activity records</p>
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
          <div className="space-y-6">
            {activeWorkers.map(w => {
              const events = workerEventsMap[w.name] || [];
              return (
                <WorkerLedger
                  key={w.name}
                  worker={w}
                  events={events}
                  defaultOpenKey={defaultOpenKey}
                />
              );
            })}
            {activeWorkers.every(w => (workerEventsMap[w.name] || []).length === 0) && (
              <EmptyState />
            )}
          </div>
        ) : (
          <WorkerLedger
            worker={activeWorkers.find(w => w.name === selectedWorker)}
            events={workerEventsMap[selectedWorker] || []}
            defaultOpenKey={defaultOpenKey}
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
