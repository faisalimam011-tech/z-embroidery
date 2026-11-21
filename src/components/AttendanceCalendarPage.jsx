import React, { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, CalendarDays, UserX, Sun, PowerOff, UserCheck, Clock, Trash2, Ban, Check, Plus, X, AlertCircle } from 'lucide-react';
import { getDayStatuses } from '../utils/dayStatus';

const MONTH_NAMES = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];
const MONTH_SHORT = [
  'Jan','Feb','Mar','Apr','May','Jun',
  'Jul','Aug','Sep','Oct','Nov','Dec',
];
const DAY_LABELS = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];

function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfWeek(year, month) {
  const d = new Date(year, month, 1).getDay();
  return d === 0 ? 6 : d - 1; // Mon=0 … Sun=6
}

function WorkerAvatar({ worker, size = 36 }) {
  const s = `${size}px`;
  if (worker?.profilePicture) {
    return (
      <img src={worker.profilePicture} alt={worker.name}
        style={{ width: s, height: s }}
        className="rounded-full object-cover shrink-0" />
    );
  }
  return (
    <div style={{ width: s, height: s }}
      className="rounded-full bg-tint flex items-center justify-center text-accent font-bold shrink-0 text-t11">
      {worker?.name?.charAt(0) || '?'}
    </div>
  );
}

export default function AttendanceCalendarPage({
  labourData = [],
  workers = [],
  onBack,
  onDeleteAbsent,
  onAddAbsent,
}) {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selectedWorker, setSelectedWorker] = useState(() => workers[0]?.name || '');

  const shiftMonth = (dir) => {
    setMonth(prev => {
      let m = prev + dir;
      if (m < 0) { setYear(y => y - 1); return 11; }
      if (m > 11) { setYear(y => y + 1); return 0; }
      return m;
    });
  };

  const goToday = () => { setYear(today.getFullYear()); setMonth(today.getMonth()); };

  const daysInMonth = getDaysInMonth(year, month);
  const firstDow = getFirstDayOfWeek(year, month);

  const pad = (n) => String(n).padStart(2, '0');
  const yyyymmdd = (d) => `${year}-${pad(month + 1)}-${pad(d)}`;

  // build lookup: date → {id, halfDay, reason}
  const absentMap = useMemo(() => {
    const map = {};
    labourData
      .filter(l => l.labourName === selectedWorker && l.isAbsent)
      .forEach(l => {
        map[l.date] = { id: l.id, halfDay: l.isHalfDay, reason: l.absenceReason };
      });
    return map;
  }, [labourData, selectedWorker]);

  // holiday lookup: date → {id, reason}
  const holidayMap = useMemo(() => {
    const map = {};
    labourData
      .filter(l => l.labourName === selectedWorker && l.isHoliday)
      .forEach(l => {
        map[l.date] = { id: l.id, reason: l.holidayReason || '' };
      });
    return map;
  }, [labourData, selectedWorker]);

  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const handleDeleteConfirm = () => {
    if (confirmDeleteId && onDeleteAbsent) {
      onDeleteAbsent(confirmDeleteId);
    }
    setConfirmDeleteId(null);
  };

  // ── Multi-select / mark-absent mode ──────────────────────
  const [selectMode, setSelectMode] = useState(false);
  const [selectedDates, setSelectedDates] = useState(new Set());
  const [markType, setMarkType] = useState('FULL');  // FULL | HALF | HOLIDAY
  const [markReason, setMarkReason] = useState('');
  const [isSavingMark, setIsSavingMark] = useState(false);

  const enterSelectMode = () => { setSelectMode(true); setSelectedDates(new Set()); setMarkType('FULL'); setMarkReason(''); };
  const exitSelectMode  = () => { setSelectMode(false); setSelectedDates(new Set()); };

  const toggleDate = (dateStr) => {
    setSelectedDates(prev => {
      const next = new Set(prev);
      if (next.has(dateStr)) next.delete(dateStr); else next.add(dateStr);
      return next;
    });
  };

  const handleMarkSelected = async () => {
    if (!onAddAbsent || selectedDates.size === 0) return;
    setIsSavingMark(true);
    for (const date of [...selectedDates].sort()) {
      await onAddAbsent({ labourName: selectedWorker, date, reason: markReason.trim(), dayType: markType });
    }
    setIsSavingMark(false);
    exitSelectMode();
  };

  // Machine Closed — business-level day status from localStorage
  const [allDayStatuses] = useState(() => getDayStatuses());
  const machineClosedMap = useMemo(() => {
    const map = {};
    Object.entries(allDayStatuses).forEach(([date, s]) => {
      if (s.type === 'MACHINE_CLOSED') map[date] = { note: s.note || '' };
    });
    return map;
  }, [allDayStatuses]);

  // summary
  const prefix = `${year}-${pad(month + 1)}`;
  const fullAbsents = Object.entries(absentMap).filter(([d, v]) => d.startsWith(prefix) && !v.halfDay).length;
  const halfAbsents = Object.entries(absentMap).filter(([d, v]) => d.startsWith(prefix) && v.halfDay).length;
  const holidayCount = Object.keys(holidayMap).filter(d => d.startsWith(prefix)).length;
  const machineClosedCount = Object.keys(machineClosedMap).filter(d => d.startsWith(prefix)).length;
  const presentDays = daysInMonth - fullAbsents - halfAbsents - holidayCount - machineClosedCount;

  const todayStr = today.toISOString().slice(0, 10);
  const isCurrentMonth = year === today.getFullYear() && month === today.getMonth();

  // build calendar cells
  const cells = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <div className="min-h-screen bg-app-bg pb-28">
      {/* Header */}
      <div className="bg-app-bg sticky top-0 z-20 px-4 py-3">
        <div className="max-w-lg mx-auto">
          <div className="flex items-center gap-3">
            <button type="button" onClick={selectMode ? exitSelectMode : onBack} className="w-10 h-10 flex items-center justify-center rounded-full bg-app-surface text-accent active:scale-90 transition-all cursor-pointer shrink-0">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="flex-1 min-w-0">
              <h2 className="text-xl font-bold text-t-primary leading-tight">{selectMode ? 'Select Dates' : 'Attendance'}</h2>
              <p className="text-xs text-t-muted">{selectMode ? `${selectedDates.size} selected · tap dates on calendar` : 'Worker Calendar'}</p>
            </div>
            {onAddAbsent && !selectMode && (
              <button
                type="button"
                onClick={enterSelectMode}
                className="flex items-center gap-1.5 px-3 h-10 rounded-full bg-rose-100 text-rose-600 text-xs font-semibold active:scale-95 transition-all cursor-pointer shrink-0"
              >
                <Ban className="w-4 h-4" /> Mark Absent
              </button>
            )}
            {!selectMode && (
              <div className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
                <CalendarDays className="w-5 h-5" />
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 pt-2 space-y-5">
        {/* Worker chips */}
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-hide">
          {workers.map(w => (
            <button
              key={w.id}
              type="button"
              onClick={() => setSelectedWorker(w.name)}
              className={`flex items-center gap-2 pl-2 pr-4 min-h-[40px] rounded-full text-sm font-semibold whitespace-nowrap transition-all active:scale-95 cursor-pointer shrink-0 ${
                selectedWorker === w.name
                  ? 'bg-accent text-accent-text'
                  : 'bg-app-surface text-t-secondary'
              }`}
            >
              <WorkerAvatar worker={w} size={24} />
              {w.name}
            </button>
          ))}
        </div>

        {/* Calendar card — month navigator + grid + legend */}
        <div className="bg-hero text-hero-text rounded-3xl p-4">
          {/* Month Navigator */}
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => shiftMonth(-1)} className="w-10 h-10 flex items-center justify-center rounded-full bg-white/10 text-white active:scale-90 transition-all cursor-pointer shrink-0">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="flex-1 text-center text-base font-bold">
              {MONTH_NAMES[month]} {year}
            </div>
            <button type="button" onClick={() => shiftMonth(1)} className="w-10 h-10 flex items-center justify-center rounded-full bg-white/10 text-white active:scale-90 transition-all cursor-pointer shrink-0">
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
          {!isCurrentMonth && (
            <div className="flex justify-center mt-2">
              <button type="button" onClick={goToday} className="px-4 min-h-[36px] rounded-full bg-pop text-white text-xs font-semibold active:scale-95 transition-all cursor-pointer">
                Today
              </button>
            </div>
          )}

          {/* Day headers */}
          <div className="grid grid-cols-7 mt-4">
            {DAY_LABELS.map(d => (
              <div key={d} className={`py-2 text-center text-xs font-medium ${d === 'Sun' ? 'text-rose-300' : 'text-white/60'}`}>
                {d}
              </div>
            ))}
          </div>

          {/* Day cells */}
          <div className="grid grid-cols-7 gap-y-1">
            {cells.map((day, idx) => {
              if (!day) return <div key={`e-${idx}`} className="aspect-square" />;

              const dateStr = yyyymmdd(day);
              const absentInfo = absentMap[dateStr];
              const holidayInfo = holidayMap[dateStr];
              const mcInfo = machineClosedMap[dateStr];
              const isToday = isCurrentMonth && dateStr === todayStr;
              const isFuture = dateStr > todayStr;
              const isAbsent = !!absentInfo && !absentInfo.halfDay;
              const isHalf = !!absentInfo && absentInfo.halfDay;
              const isHoliday = !isAbsent && !isHalf && !!holidayInfo;
              const isMC = !isAbsent && !isHalf && !isHoliday && !!mcInfo;
              const dow = (firstDow + day - 1) % 7; // 0=Mon … 6=Sun
              const isSunday = dow === 6;

              let cellBg = '';
              let numColor = isSunday ? 'text-rose-300' : 'text-white';
              if (isToday) { cellBg = 'bg-pop'; numColor = 'text-white font-bold'; }
              else if (isAbsent) { cellBg = 'bg-rose-400/30'; numColor = 'text-rose-200 font-semibold'; }
              else if (isHalf) { cellBg = 'bg-amber-400/30'; numColor = 'text-amber-200 font-semibold'; }
              else if (isHoliday) { cellBg = 'bg-white/20'; numColor = 'text-white font-semibold'; }
              else if (isMC) { cellBg = 'bg-white/10'; numColor = 'text-white/50'; }
              else if (!isFuture && !isSunday) { cellBg = 'bg-white/[0.07]'; }

              const titleText = mcInfo?.note
                ? `Machine Closed: ${mcInfo.note}`
                : holidayInfo?.reason
                  ? `Holiday: ${holidayInfo.reason}`
                  : absentInfo?.reason
                    ? absentInfo.reason
                    : isToday ? 'Today' : '';

              const isSelected = selectedDates.has(dateStr);
              const isFutureDay = dateStr > todayStr;

              return (
                <div
                  key={`d-${day}`}
                  title={titleText}
                  className="aspect-square flex items-center justify-center"
                >
                  <button
                    type="button"
                    onClick={selectMode && !isFutureDay ? () => toggleDate(dateStr) : undefined}
                    disabled={selectMode && isFutureDay}
                    className={`w-10 h-10 rounded-full flex flex-col items-center justify-center transition-all ${
                      selectMode && !isFutureDay ? 'active:scale-90 cursor-pointer' : 'cursor-default'
                    } ${isSelected ? 'ring-2 ring-white ring-offset-1 ring-offset-transparent scale-110' : ''} ${cellBg}`}
                  >
                    {selectMode && isSelected ? (
                      <Check className="w-5 h-5 text-white" />
                    ) : (
                      <>
                        <span className={`text-sm leading-none ${numColor}`}>{day}</span>
                        {isAbsent && <span className="text-t8 text-rose-200 font-semibold mt-0.5 leading-none">ABS</span>}
                        {isHalf && <span className="text-t8 text-amber-200 font-semibold mt-0.5 leading-none">½</span>}
                        {isHoliday && <span className="text-t8 text-white font-semibold mt-0.5 leading-none">HOL</span>}
                        {isMC && <span className="text-t8 text-white/50 font-semibold mt-0.5 leading-none">MC</span>}
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Legend */}
          <div className="flex items-center gap-x-4 gap-y-2 text-xs text-white/70 flex-wrap mt-4">
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-white/[0.12] shrink-0" />Present</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-rose-400/40 shrink-0" />Full Absent</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-amber-400/40 shrink-0" />Half Day</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-white/30 shrink-0" />Holiday</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-white/15 shrink-0" />Mach. Closed</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-pop shrink-0" />Today</span>
          </div>
        </div>

        {/* Summary strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="bg-app-surface rounded-2xl p-3.5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-t11 text-t-muted font-medium leading-none">Present</p>
              <p className="text-xl font-bold text-emerald-600 mt-1 leading-none">{Math.max(0, presentDays)}</p>
              <p className="text-t11 text-t-muted mt-1 leading-none">days</p>
            </div>
          </div>
          <div className="bg-tint rounded-2xl p-3.5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <UserX className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-t11 text-t-muted font-medium leading-none">Absent</p>
              <p className="text-xl font-bold text-rose-600 mt-1 leading-none">{fullAbsents}</p>
              <p className="text-t11 text-t-muted mt-1 leading-none">{halfAbsents > 0 ? `+${halfAbsents} half` : 'days'}</p>
            </div>
          </div>
          <div className="bg-app-surface rounded-2xl p-3.5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-200 text-amber-900 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-t11 text-t-muted font-medium leading-none">Half Day</p>
              <p className="text-xl font-bold text-pop-dark mt-1 leading-none">{halfAbsents}</p>
              <p className="text-t11 text-t-muted mt-1 leading-none">days</p>
            </div>
          </div>
          <div className="bg-tint rounded-2xl p-3.5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
              <Sun className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-t11 text-blue-600 font-medium leading-none">Holiday</p>
              <p className="text-xl font-bold text-blue-700 mt-1 leading-none">{holidayCount}</p>
              <p className="text-t11 text-t-muted mt-1 leading-none">₹0 ded.</p>
            </div>
          </div>
          <div className="bg-app-surface rounded-2xl p-3.5 flex items-center gap-3 col-span-2 sm:col-span-1">
            <div className="w-10 h-10 rounded-xl bg-field text-t-secondary flex items-center justify-center shrink-0">
              <PowerOff className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-t11 text-t-muted font-medium leading-none">Closed</p>
              <p className="text-xl font-bold text-t-secondary mt-1 leading-none">{machineClosedCount}</p>
              <p className="text-t11 text-t-muted mt-1 leading-none">₹0 ded.</p>
            </div>
          </div>
        </div>

        {/* Attendance details list for month */}
        {(Object.keys(absentMap).length > 0 || Object.keys(holidayMap).length > 0 || Object.keys(machineClosedMap).length > 0) && (() => {
          const absentEntries = Object.entries(absentMap)
            .filter(([d]) => d.startsWith(prefix))
            .map(([date, info]) => ({ date, kind: 'absent', info }));
          const holidayEntries = Object.entries(holidayMap)
            .filter(([d]) => d.startsWith(prefix))
            .map(([date, info]) => ({ date, kind: 'holiday', info }));
          const mcEntries = Object.entries(machineClosedMap)
            .filter(([d]) => d.startsWith(prefix))
            .map(([date, info]) => ({ date, kind: 'machine_closed', info }));
          const allEntries = [...absentEntries, ...holidayEntries, ...mcEntries].sort((a, b) => a.date.localeCompare(b.date));
          if (allEntries.length === 0) return null;
          return (
            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <p className="text-base font-bold text-t-primary">Attendance Details — {MONTH_NAMES[month]}</p>
              </div>
              <div className="space-y-3">
                {allEntries.map(({ date, kind, info }, idx) => {
                  const [, m, d] = date.split('-');
                  const odd = idx % 2 === 0;
                  const rowBg = odd ? 'bg-app-surface' : 'bg-tint';
                  if (kind === 'holiday') {
                    return (
                      <div key={`h-${date}`} className={`flex items-center gap-3 rounded-2xl p-4 ${rowBg}`}>
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-blue-100 text-blue-600">
                          <Sun className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-t-primary">{d} {MONTH_SHORT[Number(m) - 1]}</p>
                          {info.reason && <p className="text-xs text-blue-600 truncate">{info.reason}</p>}
                        </div>
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700 whitespace-nowrap">
                          Holiday · ₹0
                        </span>
                        {onDeleteAbsent && info.id && (
                          <button
                            onClick={() => setConfirmDeleteId(info.id)}
                            className="w-9 h-9 flex items-center justify-center rounded-full bg-rose-50 text-rose-500 active:scale-95 transition-all shrink-0"
                            title="Remove holiday"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    );
                  }
                  if (kind === 'machine_closed') {
                    return (
                      <div key={`mc-${date}`} className={`flex items-center gap-3 rounded-2xl p-4 ${rowBg}`}>
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-field text-t-secondary">
                          <PowerOff className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-t-primary">{d} {MONTH_SHORT[Number(m) - 1]}</p>
                          {info.note && <p className="text-xs text-t-muted truncate">{info.note}</p>}
                        </div>
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-field text-t-secondary whitespace-nowrap">
                          Mach. Closed · ₹0
                        </span>
                      </div>
                    );
                  }
                  return (
                    <div key={`a-${date}`} className={`flex items-center gap-3 rounded-2xl p-4 ${rowBg}`}>
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${info.halfDay ? 'bg-amber-200 text-amber-900' : 'bg-rose-100 text-rose-600'}`}>
                        <UserX className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-t-primary">{d} {MONTH_SHORT[Number(m) - 1]}</p>
                        {info.reason && <p className="text-xs text-t-muted truncate">{info.reason}</p>}
                      </div>
                      <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full whitespace-nowrap ${info.halfDay ? 'bg-amber-200 text-amber-900' : 'bg-rose-100 text-rose-700'}`}>
                        {info.halfDay ? 'Half Day' : 'Full Absent'}
                      </span>
                      {onDeleteAbsent && info.id && (
                        <button
                          onClick={() => setConfirmDeleteId(info.id)}
                          className="w-9 h-9 flex items-center justify-center rounded-full bg-rose-50 text-rose-500 active:scale-95 transition-all shrink-0"
                          title="Remove absent"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}
      </div>

      {/* ── Mark Absent bottom action sheet ── */}
      {selectMode && (
        <div className="fixed bottom-0 inset-x-0 z-40 pb-safe">
          <div className="bg-app-surface border-t border-field shadow-2xl rounded-t-3xl p-5 space-y-4 max-w-lg mx-auto">

            {/* Worker + count */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-t-muted uppercase tracking-wider">Marking for</p>
                <p className="text-sm font-bold text-t-primary mt-0.5">{selectedWorker}</p>
              </div>
              <span className={`text-sm font-bold px-3 py-1 rounded-full ${selectedDates.size > 0 ? 'bg-rose-100 text-rose-700' : 'bg-field text-t-muted'}`}>
                {selectedDates.size} date{selectedDates.size !== 1 ? 's' : ''} selected
              </span>
            </div>

            {/* Type picker */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { key: 'FULL',    label: 'Full Day',  cls: 'bg-rose-100 text-rose-700',   active: 'bg-rose-500 text-white' },
                { key: 'HALF',    label: 'Half Day',  cls: 'bg-amber-100 text-amber-800', active: 'bg-amber-500 text-white' },
                { key: 'HOLIDAY', label: 'Holiday',   cls: 'bg-blue-100 text-blue-700',   active: 'bg-blue-500 text-white' },
              ].map(({ key, label, cls, active }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setMarkType(key)}
                  className={`py-2.5 rounded-2xl text-xs font-bold transition-all active:scale-95 ${markType === key ? active : cls}`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Reason */}
            <input
              type="text"
              value={markReason}
              onChange={e => setMarkReason(e.target.value)}
              placeholder={markType === 'HOLIDAY' ? 'Holiday name (optional)…' : 'Reason (optional)…'}
              className="w-full px-4 py-3 rounded-2xl text-sm bg-field text-t-primary focus:outline-none"
            />

            {selectedDates.size === 0 && (
              <p className="flex items-center gap-1.5 text-xs text-t-muted font-medium">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                Calendar me dates tap karo select karne ke liye
              </p>
            )}

            {/* Actions */}
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={exitSelectMode}
                className="flex-1 py-3 rounded-full text-sm font-semibold bg-field text-t-primary active:scale-95 transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleMarkSelected}
                disabled={selectedDates.size === 0 || isSavingMark}
                className="flex-1 py-3 rounded-full text-sm font-semibold bg-rose-500 text-white active:scale-95 transition-all disabled:opacity-40 flex items-center justify-center gap-1.5"
              >
                <Ban className="w-4 h-4" />
                {isSavingMark ? 'Saving…' : `Mark ${selectedDates.size > 0 ? selectedDates.size : ''} Absent`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm delete modal */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/40">
          <div className="bg-app-surface rounded-t-3xl sm:rounded-3xl shadow-lg w-full sm:max-w-xs p-6 animate-slide-up">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-t-primary text-center">Remove Entry?</h3>
            <p className="text-sm text-t-muted text-center mt-1.5">Yeh absent/holiday entry hamesha ke liye delete ho jayegi.</p>
            <div className="flex gap-2.5 mt-5">
              <button
                onClick={() => setConfirmDeleteId(null)}
                className="flex-1 py-3 rounded-full text-sm font-semibold bg-field text-t-primary active:scale-95 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                className="flex-1 py-3 rounded-full text-sm font-semibold bg-rose-500 text-white active:scale-95 transition-all"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
