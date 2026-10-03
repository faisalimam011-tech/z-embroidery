import React, { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, CalendarDays, UserX, Sun, Circle, PowerOff } from 'lucide-react';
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
        className="rounded-full object-cover border border-app-border shrink-0" />
    );
  }
  return (
    <div style={{ width: s, height: s }}
      className="rounded-full bg-accent-soft border border-app-border flex items-center justify-center text-accent font-bold shrink-0 text-[13px]">
      {worker?.name?.charAt(0) || '?'}
    </div>
  );
}

export default function AttendanceCalendarPage({
  labourData = [],
  workers = [],
  onBack,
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

  // build lookup: date → {absent, halfDay, reason}
  const absentMap = useMemo(() => {
    const map = {};
    labourData
      .filter(l => l.labourName === selectedWorker && l.isAbsent)
      .forEach(l => {
        map[l.date] = { halfDay: l.isHalfDay, reason: l.absenceReason };
      });
    return map;
  }, [labourData, selectedWorker]);

  // holiday lookup: date → {reason}
  const holidayMap = useMemo(() => {
    const map = {};
    labourData
      .filter(l => l.labourName === selectedWorker && l.isHoliday)
      .forEach(l => {
        map[l.date] = { reason: l.holidayReason || '' };
      });
    return map;
  }, [labourData, selectedWorker]);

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
      <div className="bg-app-surface border-b border-app-border sticky top-0 z-20 px-4 py-3">
        <div className="max-w-lg mx-auto">
          <div className="flex items-center gap-3">
            <button type="button" onClick={onBack} className="p-2 rounded-xl hover:bg-app-bg transition-colors cursor-pointer">
              <ChevronLeft className="w-5 h-5 text-t-secondary" />
            </button>
            <div className="flex-1 min-w-0">
              <h2 className="text-[15px] font-bold text-t-primary">Attendance</h2>
              <p className="text-[11px] text-t-muted">Worker Calendar</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 pt-4 space-y-4">
        {/* Month Navigator */}
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => shiftMonth(-1)} className="p-2 rounded-xl hover:bg-app-surface border border-app-border transition-colors cursor-pointer">
            <ChevronLeft className="w-4 h-4 text-t-secondary" />
          </button>
          <div className="flex-1 text-center py-2 px-3 rounded-xl bg-app-surface border border-app-border text-[13px] font-bold text-t-primary">
            {MONTH_NAMES[month]} {year}
          </div>
          <button type="button" onClick={() => shiftMonth(1)} className="p-2 rounded-xl hover:bg-app-surface border border-app-border transition-colors cursor-pointer">
            <ChevronRight className="w-4 h-4 text-t-secondary" />
          </button>
          {!isCurrentMonth && (
            <button type="button" onClick={goToday} className="px-3 py-2 rounded-xl bg-accent-soft text-accent text-xs font-semibold border border-accent/20 cursor-pointer">
              Today
            </button>
          )}
        </div>

        {/* Worker chips */}
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-hide">
          {workers.map(w => (
            <button
              key={w.id}
              type="button"
              onClick={() => setSelectedWorker(w.name)}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap border transition-all cursor-pointer shrink-0 ${
                selectedWorker === w.name
                  ? 'bg-accent text-white border-accent shadow-sm'
                  : 'bg-app-surface text-t-secondary border-app-border hover:border-accent/40'
              }`}
            >
              <WorkerAvatar worker={w} size={16} />
              {w.name}
            </button>
          ))}
        </div>

        {/* Summary strip */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          <div className="bg-app-surface border border-app-border rounded-2xl px-3 py-2.5 text-center">
            <p className="text-[10px] text-t-muted uppercase tracking-wide">Present</p>
            <p className="text-[18px] font-bold text-emerald-600 mt-0.5">{Math.max(0, presentDays)}</p>
            <p className="text-[10px] text-t-muted">days</p>
          </div>
          <div className="bg-app-surface border border-app-border rounded-2xl px-3 py-2.5 text-center">
            <p className="text-[10px] text-t-muted uppercase tracking-wide">Absent</p>
            <p className="text-[18px] font-bold text-rose-600 mt-0.5">{fullAbsents}</p>
            <p className="text-[10px] text-t-muted">{halfAbsents > 0 ? `+${halfAbsents} half` : 'days'}</p>
          </div>
          <div className="bg-app-surface border border-app-border rounded-2xl px-3 py-2.5 text-center">
            <p className="text-[10px] text-t-muted uppercase tracking-wide">Half Day</p>
            <p className="text-[18px] font-bold text-amber-600 mt-0.5">{halfAbsents}</p>
            <p className="text-[10px] text-t-muted">days</p>
          </div>
          <div className="bg-app-surface border border-blue-200 rounded-2xl px-3 py-2.5 text-center">
            <p className="text-[10px] text-blue-500 uppercase tracking-wide font-semibold">Holiday</p>
            <p className="text-[18px] font-bold text-blue-600 mt-0.5">{holidayCount}</p>
            <p className="text-[10px] text-blue-400">₹0 ded.</p>
          </div>
          <div className="bg-app-surface border border-slate-200 rounded-2xl px-3 py-2.5 text-center">
            <p className="text-[10px] text-slate-500 uppercase tracking-wide font-semibold">Closed</p>
            <p className="text-[18px] font-bold text-slate-500 mt-0.5">{machineClosedCount}</p>
            <p className="text-[10px] text-slate-400">₹0 ded.</p>
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 text-[11px] text-t-muted flex-wrap">
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-emerald-100 border border-emerald-300 shrink-0" />Present</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-rose-100 border border-rose-300 shrink-0" />Full Absent</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-amber-100 border border-amber-300 shrink-0" />Half Day</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-blue-50 border border-blue-300 shrink-0" /><span className="text-blue-600">Holiday</span></span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-slate-100 border border-slate-300 shrink-0" /><span className="text-slate-500">Mach. Closed</span></span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-accent-soft border border-accent/30 shrink-0" />Today</span>
        </div>

        {/* Calendar grid */}
        <div className="bg-app-surface border border-app-border rounded-2xl overflow-hidden">
          {/* Day headers */}
          <div className="grid grid-cols-7 border-b border-app-border">
            {DAY_LABELS.map(d => (
              <div key={d} className={`py-2 text-center text-[10px] font-bold uppercase tracking-wide ${d === 'Sun' ? 'text-rose-400' : 'text-t-muted'}`}>
                {d}
              </div>
            ))}
          </div>

          {/* Day cells */}
          <div className="grid grid-cols-7">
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
              let numColor = isSunday ? 'text-rose-400' : 'text-t-primary';
              if (isToday) { cellBg = 'bg-accent-soft'; numColor = 'text-accent font-bold'; }
              else if (isAbsent) { cellBg = 'bg-rose-50'; numColor = 'text-rose-600'; }
              else if (isHalf) { cellBg = 'bg-amber-50'; numColor = 'text-amber-700'; }
              else if (isHoliday) { cellBg = 'bg-blue-50'; numColor = 'text-blue-600 font-semibold'; }
              else if (isMC) { cellBg = 'bg-slate-100'; numColor = 'text-slate-400'; }
              else if (!isFuture && !isSunday) { cellBg = 'bg-emerald-50/40'; }

              const titleText = mcInfo?.note
                ? `Machine Closed: ${mcInfo.note}`
                : holidayInfo?.reason
                  ? `Holiday: ${holidayInfo.reason}`
                  : absentInfo?.reason
                    ? absentInfo.reason
                    : isToday ? 'Today' : '';

              return (
                <div
                  key={`d-${day}`}
                  title={titleText}
                  className={`aspect-square flex flex-col items-center justify-center border-r border-b border-app-border/50 text-center p-0.5 ${cellBg} ${idx % 7 === 6 ? 'border-r-0' : ''}`}
                >
                  <span className={`text-[12px] leading-none ${numColor}`}>{day}</span>
                  {isAbsent && <span className="text-[7px] text-rose-500 font-semibold mt-0.5 leading-none">ABS</span>}
                  {isHalf && <span className="text-[7px] text-amber-600 font-semibold mt-0.5 leading-none">½</span>}
                  {isHoliday && <span className="text-[7px] text-blue-600 font-semibold mt-0.5 leading-none">HOL</span>}
                  {isMC && <span className="text-[7px] text-slate-400 font-semibold mt-0.5 leading-none">MC</span>}
                  {isToday && !isAbsent && !isHalf && !isHoliday && !isMC && <span className="w-1 h-1 rounded-full bg-accent mt-0.5" />}
                </div>
              );
            })}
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
            <div className="bg-app-surface border border-app-border rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-app-border bg-app-bg">
                <p className="text-[12px] font-semibold text-t-muted uppercase tracking-wider">Attendance Details — {MONTH_NAMES[month]}</p>
              </div>
              <div className="divide-y divide-app-border">
                {allEntries.map(({ date, kind, info }) => {
                  const [, m, d] = date.split('-');
                  if (kind === 'holiday') {
                    return (
                      <div key={`h-${date}`} className="flex items-center gap-3 px-4 py-3">
                        <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 bg-blue-50 border border-blue-200">
                          <Sun className="w-3.5 h-3.5 text-blue-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[12px] font-semibold text-blue-700">{d} {MONTH_SHORT[Number(m) - 1]}</p>
                          {info.reason && <p className="text-[11px] text-blue-500 truncate">{info.reason}</p>}
                        </div>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700">
                          Holiday · ₹0
                        </span>
                      </div>
                    );
                  }
                  if (kind === 'machine_closed') {
                    return (
                      <div key={`mc-${date}`} className="flex items-center gap-3 px-4 py-3">
                        <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 bg-slate-100 border border-slate-200">
                          <PowerOff className="w-3.5 h-3.5 text-slate-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[12px] font-semibold text-slate-600">{d} {MONTH_SHORT[Number(m) - 1]}</p>
                          {info.note && <p className="text-[11px] text-slate-400 truncate">{info.note}</p>}
                        </div>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-slate-100 text-slate-500">
                          Mach. Closed · ₹0
                        </span>
                      </div>
                    );
                  }
                  return (
                    <div key={`a-${date}`} className="flex items-center gap-3 px-4 py-3">
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${info.halfDay ? 'bg-amber-50 border border-amber-200' : 'bg-rose-50 border border-rose-200'}`}>
                        <UserX className={`w-3.5 h-3.5 ${info.halfDay ? 'text-amber-600' : 'text-rose-600'}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[12px] font-semibold text-t-primary">{d} {MONTH_SHORT[Number(m) - 1]}</p>
                        {info.reason && <p className="text-[11px] text-t-muted truncate">{info.reason}</p>}
                      </div>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-lg ${info.halfDay ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700'}`}>
                        {info.halfDay ? 'Half Day' : 'Full Absent'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
