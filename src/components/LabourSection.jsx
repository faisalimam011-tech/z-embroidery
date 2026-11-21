import React, { useState, useMemo } from 'react';
import {
  Edit2, Trash2, Calendar,
  Check, Clock, ChevronDown, Ban, Scissors, Receipt, CalendarDays,
  X, Phone, MapPin, IndianRupee, Gift, PauseCircle, Palmtree, Search, Wallet, Users,
  Sun, Moon, Activity
} from 'lucide-react';
import SettleConfirmModal from './SettleConfirmModal';
import DeleteConfirmModal from './DeleteConfirmModal';
import { useDeleteMode } from '../contexts/DeleteModeContext';

function PopupInfoRow({ icon: Icon, children }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-9 h-9 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
        <Icon className="w-4 h-4" />
      </div>
      <span className="text-sm font-semibold text-t-primary">{children}</span>
    </div>
  );
}

function WorkerDetailPopup({ worker, onClose }) {
  if (!worker) return null;
  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/40"
      onClick={onClose}
    >
      <div
        className="bg-app-surface rounded-3xl p-5 max-w-xs w-full shadow-lg animate-bounce-in"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex justify-end">
          <button onClick={onClose} className="w-9 h-9 flex items-center justify-center rounded-full bg-field text-t-secondary active:scale-95 transition-all cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="w-24 h-24 rounded-3xl overflow-hidden mx-auto bg-tint mb-3 -mt-2">
          {worker.profilePicture
            ? <img src={worker.profilePicture} alt="" className="w-full h-full object-cover" />
            : <div className="w-full h-full flex items-center justify-center text-accent font-bold text-4xl">{worker.name.charAt(0)}</div>
          }
        </div>
        <h3 className="text-xl font-bold text-t-primary text-center mb-1.5">{worker.name}</h3>
        <div className="flex justify-center mb-5">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${worker.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-field text-t-muted'}`}>
            {worker.isActive ? '● Active' : '● Inactive'}
          </span>
        </div>
        <div className="space-y-3">
          {worker.phone && (
            <PopupInfoRow icon={Phone}>{worker.phone}</PopupInfoRow>
          )}
          {worker.city && (
            <PopupInfoRow icon={MapPin}>{worker.city}</PopupInfoRow>
          )}
          {worker.joiningDate && (
            <PopupInfoRow icon={Calendar}>Joined: {worker.joiningDate}</PopupInfoRow>
          )}
          {worker.salary > 0 && (
            <PopupInfoRow icon={IndianRupee}>₹{worker.salary.toLocaleString('en-IN')} / month</PopupInfoRow>
          )}
        </div>
      </div>
    </div>
  );
}

function MachineMonthlyStat({ labourData = [], idleSessions = [], workers = [] }) {
  const [statMonth, setStatMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });

  const dayWorker   = workers.find(w => w.shift === 'day')   ?? workers[1] ?? workers[0];
  const nightWorker = workers.find(w => w.shift === 'night') ?? workers.find(w => w !== dayWorker) ?? workers[0];

  const stats = useMemo(() => {
    if (!statMonth) return null;
    const [year, month] = statMonth.split('-').map(Number);
    const daysInMonth = new Date(year, month, 0).getDate();

    const monthEntries = labourData.filter(e => e.date?.slice(0, 7) === statMonth);
    const monthIdle    = idleSessions.filter(s => s.businessDate?.slice(0, 7) === statMonth && s.idleEnd);

    // Absent shifts per worker, grouped by date
    const absentByDate = {};
    let dayShiftsOff = 0, nightShiftsOff = 0;

    monthEntries.forEach(e => {
      if (!e.isAbsent) return;
      const val = e.isHalfDay ? 0.5 : 1;
      if (!absentByDate[e.date]) absentByDate[e.date] = { day: 0, night: 0 };
      if (dayWorker && e.labourName === dayWorker.name) {
        absentByDate[e.date].day = Math.max(absentByDate[e.date].day, val);
        dayShiftsOff += val;
      } else if (nightWorker && e.labourName === nightWorker.name) {
        absentByDate[e.date].night = Math.max(absentByDate[e.date].night, val);
        nightShiftsOff += val;
      }
    });

    const fullOffDays = Object.values(absentByDate).filter(d => d.day >= 1 && d.night >= 1).length;
    const runningDays = daysInMonth - fullOffDays;
    const totalAbsentShifts = dayShiftsOff + nightShiftsOff;

    // Idle time
    let idleSecs = 0;
    monthIdle.forEach(s => { idleSecs += Math.max(0, (new Date(s.idleEnd) - new Date(s.idleStart)) / 1000); });
    const idleH = Math.floor(idleSecs / 3600);
    const idleM = Math.floor((idleSecs % 3600) / 60);
    const idleShifts = +(idleSecs / (12 * 3600)).toFixed(1);

    return { daysInMonth, runningDays, fullOffDays, dayShiftsOff, nightShiftsOff, totalAbsentShifts, idleH, idleM, idleShifts };
  }, [statMonth, labourData, idleSessions, dayWorker, nightWorker]);

  const monthLabel = statMonth
    ? new Date(statMonth + '-01').toLocaleString('en-IN', { month: 'long', year: 'numeric' })
    : '';

  return (
    <div className="rounded-3xl bg-app-surface p-4 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <p className="text-sm font-bold text-t-primary leading-none">Machine Stats</p>
            <p className="text-t11 text-t-muted mt-0.5">{monthLabel}</p>
          </div>
        </div>
        <input
          type="month"
          value={statMonth}
          onChange={e => setStatMonth(e.target.value)}
          className="px-3 py-2 rounded-xl text-xs font-semibold text-t-primary focus:outline-none bg-tint shrink-0"
        />
      </div>

      {stats && (
        <div className="grid grid-cols-3 gap-2">
          {/* Running days */}
          <div className="rounded-2xl bg-emerald-50 px-3 py-3">
            <p className="text-t10 font-semibold text-emerald-700 uppercase tracking-wider leading-none">Running</p>
            <p className="text-2xl font-bold text-emerald-800 mt-1 leading-none">{stats.runningDays}</p>
            <p className="text-t10 text-emerald-600 mt-1">of {stats.daysInMonth} days</p>
          </div>

          {/* Machine off */}
          <div className="rounded-2xl bg-rose-50 px-3 py-3">
            <p className="text-t10 font-semibold text-rose-700 uppercase tracking-wider leading-none">Off</p>
            <p className="text-2xl font-bold text-rose-800 mt-1 leading-none">{stats.totalAbsentShifts % 1 === 0 ? stats.totalAbsentShifts : stats.totalAbsentShifts.toFixed(1)}</p>
            <p className="text-t10 text-rose-600 mt-1">shifts absent</p>
            <div className="mt-1.5 space-y-0.5">
              {stats.dayShiftsOff > 0 && (
                <p className="text-t10 text-rose-700 flex items-center gap-1 leading-none">
                  <Sun className="w-2.5 h-2.5 text-amber-500 shrink-0" />
                  {stats.dayShiftsOff % 1 === 0 ? stats.dayShiftsOff : stats.dayShiftsOff.toFixed(1)} day
                </p>
              )}
              {stats.nightShiftsOff > 0 && (
                <p className="text-t10 text-rose-700 flex items-center gap-1 leading-none">
                  <Moon className="w-2.5 h-2.5 text-indigo-400 shrink-0" />
                  {stats.nightShiftsOff % 1 === 0 ? stats.nightShiftsOff : stats.nightShiftsOff.toFixed(1)} night
                </p>
              )}
              {stats.fullOffDays > 0 && (
                <p className="text-t10 text-rose-800 font-semibold leading-none mt-1">{stats.fullOffDays} full day{stats.fullOffDays > 1 ? 's' : ''} closed</p>
              )}
            </div>
          </div>

          {/* Idle time */}
          <div className="rounded-2xl bg-amber-50 px-3 py-3">
            <p className="text-t10 font-semibold text-amber-700 uppercase tracking-wider leading-none">Idle</p>
            <p className="text-2xl font-bold text-amber-800 mt-1 leading-none">{stats.idleH}h</p>
            <p className="text-t10 text-amber-600 mt-1">{stats.idleM}m · {stats.idleShifts} shifts</p>
          </div>
        </div>
      )}
    </div>
  );
}

// Status chip shown on every labour entry (soft tint + darker text, no outline).
function ItemStatusChip({ item, showDue = false }) {
  const base = 'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap';
  if (item.isBonus) {
    return item.settled ? (
      <span className={`${base} bg-field text-t-muted`}><Check className="w-3 h-3" /> Settled</span>
    ) : (
      <span className={`${base} bg-emerald-100 text-emerald-700`}><Gift className="w-3 h-3" /> Bonus</span>
    );
  }
  if (item.isHoliday) {
    return <span className={`${base} bg-blue-100 text-blue-700`}><Palmtree className="w-3 h-3" /> Holiday</span>;
  }
  if (item.isAbsent) {
    return item.settled ? (
      <span className={`${base} bg-field text-t-muted`}><Check className="w-3 h-3" /> Settled</span>
    ) : (
      <span className={`${base} bg-rose-100 text-rose-700`}><Ban className="w-3 h-3" /> Absent</span>
    );
  }
  if (item.settled) {
    return <span className={`${base} bg-emerald-100 text-emerald-700`}><Check className="w-3 h-3" /> Paid</span>;
  }
  if (showDue) {
    return <span className={`${base} bg-amber-200 text-amber-900`}><Clock className="w-3 h-3" /> Due</span>;
  }
  return null;
}

// 40px icon tile for a labour entry. `odd` rows sit on white, even rows on the warm tint.
function getItemVisual(item, odd) {
  const neutral = odd ? 'bg-tint text-accent' : 'bg-app-surface text-accent';
  if (item.isBonus) return { Icon: Gift, tile: item.settled ? neutral : 'bg-emerald-100 text-emerald-600' };
  if (item.isHoliday) return { Icon: Palmtree, tile: 'bg-blue-100 text-blue-600' };
  if (item.isAbsent) return { Icon: Ban, tile: item.settled ? neutral : 'bg-rose-100 text-rose-600' };
  if (item.settled) return { Icon: Check, tile: 'bg-emerald-100 text-emerald-600' };
  return { Icon: Wallet, tile: neutral };
}

export default function LabourSection({
  labourData,
  onAddLabour,
  onEditLabour,
  onDeleteLabour,
  onAddAbsent,
  onOpenAbsent,
  onViewStitch,
  onViewAttendance,
  onSettleLabour,
  onViewSettlement,
  activeLabourTab = 'Dilshad',
  setActiveLabourTab,
  workers = [{ name: 'Dilshad', isActive: true }, { name: 'Sahil', isActive: true }],
  settlementData = [],
  idleSessions = [],
  activeIdleWorkerNames,
  onEditAbsent,
  onEditBonus,
  onEditIdleSession,
  onDeleteIdleSession,
}) {
  const deleteMode = useDeleteMode();
  const [settlementFilter, setSettlementFilter] = useState('due');
  const [isExpanded, setIsExpanded] = useState(false);
  const [showWorkerPopup, setShowWorkerPopup] = useState(false);
  const [isSettleModalOpen, setIsSettleModalOpen] = useState(false);
  const [pendingDeleteItem, setPendingDeleteItem] = useState(null);
  const [pendingDeleteIdle, setPendingDeleteIdle] = useState(null);

  // Date-range search for labour entries
  const [labourSearchFrom, setLabourSearchFrom] = useState('');
  const [labourSearchTo, setLabourSearchTo] = useState('');
  const [searchApplied, setSearchApplied] = useState(false);

  const activeBaseItems = useMemo(() => {
    if (activeLabourTab === 'All') return labourData;
    return labourData.filter(item => item.labourName === activeLabourTab);
  }, [labourData, activeLabourTab]);

  // Date-range filtered view — equals activeBaseItems when no search is applied
  const searchFilteredItems = useMemo(() => {
    if (!searchApplied || (!labourSearchFrom && !labourSearchTo)) return activeBaseItems;
    return activeBaseItems.filter(i => {
      if (labourSearchFrom && i.date < labourSearchFrom) return false;
      if (labourSearchTo && i.date > labourSearchTo) return false;
      return true;
    });
  }, [activeBaseItems, labourSearchFrom, labourSearchTo, searchApplied]);

  // Advances paid (kharcha) — excludes bonus entries
  const activeDueTotal = useMemo(() =>
    searchFilteredItems.filter(i => !i.settled && !i.isAbsent && !i.isBonus).reduce((s, i) => s + (Number(i.kharcha) || 0), 0),
  [searchFilteredItems]);

  // Bonus total for active worker (unsettled)
  const activeBonusTotal = useMemo(() =>
    searchFilteredItems.filter(i => !i.settled && i.isBonus).reduce((s, i) => s + (Number(i.bonusAmount) || 0), 0),
  [searchFilteredItems]);

  const activePaidTotal = useMemo(() =>
    searchFilteredItems.filter(i => Boolean(i.settled) && !i.isBonus).reduce((s, i) => s + (Number(i.kharcha) || 0), 0),
  [searchFilteredItems]);

  const tabFiltered = useMemo(() => {
    if (settlementFilter === 'due') return searchFilteredItems.filter(i => !i.settled && !i.isAbsent && !i.isHoliday);
    if (settlementFilter === 'settled') return searchFilteredItems.filter(i => Boolean(i.settled) && !i.isHoliday);
    return searchFilteredItems; // 'all' includes holidays
  }, [searchFilteredItems, settlementFilter]);

  const sortedItems = useMemo(() =>
    [...tabFiltered]
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .map((item, index) => ({ ...item, seqIndex: index + 1 })),
  [tabFiltered]);

  const workerTotals = useMemo(() => {
    const map = {};
    workers.forEach(w => {
      map[w.name] = labourData
        .filter(i => i.labourName === w.name && !i.isAbsent && !i.settled && !i.isBonus)
        .reduce((s, i) => s + (Number(i.kharcha) || 0), 0);
    });
    return map;
  }, [labourData, workers]);

  const currentTabTotal = useMemo(() =>
    searchFilteredItems.filter(i => !i.isAbsent && !i.settled && !i.isBonus).reduce((s, i) => s + (Number(i.kharcha) || 0), 0),
  [searchFilteredItems]);

  const activeWorker = useMemo(() =>
    workers.find(w => w.name === activeLabourTab),
  [workers, activeLabourTab]);

  const unsettledEntries = useMemo(() =>
    searchFilteredItems.filter(i => !i.settled),
  [searchFilteredItems]);

  const unsettledFromDate = useMemo(() => {
    const dates = unsettledEntries.map(i => i.date).filter(Boolean).sort();
    return dates[0] || new Date().toISOString().slice(0, 10);
  }, [unsettledEntries]);

  const today = new Date().toISOString().slice(0, 10);

  const holidayCount = useMemo(() =>
    searchFilteredItems.filter(i => i.isHoliday && !i.settled).length,
  [searchFilteredItems]);

  const absentDeductionTotal = useMemo(() => {
    const perDay = (activeWorker?.salary || 0) / 30;
    return searchFilteredItems
      .filter(i => i.isAbsent && !i.settled)
      .reduce((sum, i) => sum + (i.isHalfDay ? perDay / 2 : perDay), 0);
  }, [searchFilteredItems, activeWorker]);

  // Reset search when switching worker tabs
  React.useEffect(() => {
    setLabourSearchFrom('');
    setLabourSearchTo('');
    setSearchApplied(false);
  }, [activeLabourTab]);

  // Previous carry-forward from most recent partial settlement for this worker
  const previousCarryForward = useMemo(() => {
    if (activeLabourTab === 'All' || !settlementData?.length) return 0;
    const workerSettlements = settlementData
      .filter(s => s.labourName === activeLabourTab)
      .sort((a, b) => b.settledDate.localeCompare(a.settledDate));
    return Number(workerSettlements[0]?.carryForward) || 0;
  }, [settlementData, activeLabourTab]);

  const salaryDueAmount = (activeWorker?.salary || 0) + previousCarryForward + activeBonusTotal - activeDueTotal - absentDeductionTotal;

  const getAbsentDeduction = (item) => {
    const w = workers.find(wr => wr.name === item.labourName);
    const salary = w?.salary || 0;
    if (!salary) return 0;
    const perDay = salary / 30;
    return Math.round(item.isHalfDay ? perDay / 2 : perDay);
  };

  return (
    <>
      <div className="space-y-3">

        {/* Title row */}
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-t-primary">Labour <span className="text-pop">Wages</span></h2>
          <button
            onClick={() => setActiveLabourTab('All')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-all active:scale-95 ${
              activeLabourTab === 'All' ? 'bg-accent text-accent-text' : 'bg-field text-t-secondary'
            }`}
          >
            <Users className="w-3.5 h-3.5 shrink-0" />
            All Labour
          </button>
        </div>

        {/* Action tiles — 3 equal columns, never distort on mobile */}
        <div className="grid grid-cols-3 gap-3 md:max-w-2xl">
          <button
            type="button"
            onClick={() => onViewSettlement && onViewSettlement()}
            className="flex flex-col items-center justify-center gap-2 py-4 rounded-2xl bg-app-surface text-t-primary active:scale-95 transition-all cursor-pointer"
          >
            <span className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center">
              <Receipt className="w-5 h-5 shrink-0" />
            </span>
            <span className="text-xs font-semibold leading-none">Settlement</span>
          </button>
          <button
            type="button"
            onClick={() => onViewStitch && onViewStitch(activeLabourTab !== 'All' ? activeLabourTab : workers[0]?.name || '')}
            className="flex flex-col items-center justify-center gap-2 py-4 rounded-2xl bg-tint text-t-primary active:scale-95 transition-all cursor-pointer"
          >
            <span className="w-10 h-10 rounded-xl bg-app-surface text-accent flex items-center justify-center">
              <Scissors className="w-5 h-5 shrink-0" />
            </span>
            <span className="text-xs font-semibold leading-none">Stitch</span>
          </button>
          <button
            type="button"
            onClick={() => onViewAttendance && onViewAttendance()}
            className="flex flex-col items-center justify-center gap-2 py-4 rounded-2xl bg-hero text-hero-text active:scale-95 transition-all cursor-pointer"
          >
            <span className="w-10 h-10 rounded-xl bg-white/15 text-pop flex items-center justify-center">
              <CalendarDays className="w-5 h-5 shrink-0" />
            </span>
            <span className="text-xs font-semibold leading-none">Attendance</span>
          </button>
        </div>

        {/* Worker tabs (pill track) */}
        {(() => {
          const cols = workers.length === 1 ? 'grid-cols-1' : workers.length === 2 ? 'grid-cols-2' : workers.length === 3 ? 'grid-cols-3' : 'grid-cols-2';
          return (
            <div className={`grid ${cols} gap-1 p-1 bg-field rounded-full md:max-w-xl`}>
              {workers.map((worker) => {
                const isActive = activeLabourTab === worker.name;
                const total = workerTotals[worker.name] || 0;
                const isWorkerIdle = activeIdleWorkerNames?.has(worker.name);
                return (
                  <button
                    key={worker.name}
                    onClick={() => setActiveLabourTab(worker.name)}
                    className={`flex items-center justify-between gap-2 pl-1.5 pr-2 py-1.5 rounded-full text-sm font-semibold transition-all active:scale-95 ${
                      isWorkerIdle
                        ? 'bg-app-surface text-t-muted'
                        : isActive ? 'bg-accent text-accent-text' : 'text-t-secondary'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className={`w-7 h-7 rounded-full overflow-hidden shrink-0 ${isActive && !isWorkerIdle ? 'bg-white/20' : 'bg-tint'}`}>
                        {worker.profilePicture
                          ? <img src={worker.profilePicture} alt="" className="w-full h-full object-cover" />
                          : <div className={`w-full h-full flex items-center justify-center text-xs font-bold ${
                              isActive && !isWorkerIdle ? 'text-accent-text' : 'text-accent'
                            }`}>{worker.name.charAt(0)}</div>
                        }
                      </div>
                      <span className="truncate">{worker.name}</span>
                    </div>
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                      isWorkerIdle
                        ? 'bg-field text-t-muted'
                        : isActive ? 'bg-pop text-white' : 'bg-app-surface text-t-secondary'
                    }`}>
                      {isWorkerIdle ? 'IDLE' : `₹${total.toLocaleString('en-IN')}`}
                    </span>
                  </button>
                );
              })}
            </div>
          );
        })()}

        {/* Worker hero card — profile + totals + show/hide entries */}
        <div
          onClick={() => setIsExpanded(prev => !prev)}
          className="bg-hero text-hero-text rounded-3xl p-4 cursor-pointer select-none"
        >
          <div className="flex items-center gap-3">
            {activeLabourTab !== 'All' && activeWorker ? (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setShowWorkerPopup(true); }}
                className="flex items-center gap-3 min-w-0 cursor-pointer text-left"
              >
                <div className="w-12 h-12 rounded-2xl overflow-hidden shrink-0 bg-white/15">
                  {activeWorker.profilePicture
                    ? <img src={activeWorker.profilePicture} alt="" className="w-full h-full object-cover" />
                    : <div className="w-full h-full flex items-center justify-center text-pop font-bold text-lg">{activeWorker.name.charAt(0)}</div>
                  }
                </div>
                <span className="text-base font-bold truncate">{activeWorker.name}</span>
              </button>
            ) : (
              <div className="w-12 h-12 rounded-2xl bg-white/15 text-pop flex items-center justify-center shrink-0">
                <Users className="w-6 h-6" />
              </div>
            )}
            <div className="flex-1" />
            <div className="inline-flex items-center gap-1.5 rounded-full bg-pop text-white px-4 py-2 text-xs font-semibold shrink-0 active:scale-95 transition-all">
              <span>{isExpanded ? 'Hide' : 'Show entries'}</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-300 ${isExpanded ? 'rotate-180' : 'rotate-0'}`}
              />
            </div>
          </div>

          <div className="mt-4">
            <span className="block text-xs font-medium text-white/70 uppercase tracking-wider">
              Total ({activeLabourTab})
            </span>
            <span className="block text-3xl font-bold leading-tight mt-0.5">
              ₹{currentTabTotal.toLocaleString('en-IN')}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 mt-4 md:max-w-lg">
            <div className="rounded-2xl bg-white/10 px-3 py-2.5">
              <p className="text-t11 font-medium text-white/70 leading-none">Due</p>
              <p className="text-sm font-bold mt-1.5 truncate">₹{activeDueTotal.toLocaleString('en-IN')}</p>
            </div>
            <div className="rounded-2xl bg-white/10 px-3 py-2.5">
              <p className="text-t11 font-medium text-white/70 leading-none">Paid</p>
              <p className="text-sm font-bold mt-1.5 truncate">₹{activePaidTotal.toLocaleString('en-IN')}</p>
            </div>
            <div className="rounded-2xl bg-white/10 px-3 py-2.5">
              <p className="text-t11 font-medium text-white/70 leading-none">Bonus</p>
              <p className="text-sm font-bold mt-1.5 truncate">₹{activeBonusTotal.toLocaleString('en-IN')}</p>
            </div>
          </div>
        </div>

        {/* Machine Monthly Stats */}
        <MachineMonthlyStat labourData={labourData} idleSessions={idleSessions} workers={workers} />

        {/* Date-Range Search */}
        <div className="bg-app-surface rounded-2xl p-4">
          <div className="md:flex md:items-end md:gap-3">
          <div className="grid grid-cols-2 gap-3 md:flex-1">
            <div className="min-w-0">
              <label className="text-xs font-medium text-t-muted mb-1.5 block">From</label>
              <input
                type="date"
                value={labourSearchFrom}
                onChange={e => { setLabourSearchFrom(e.target.value); setSearchApplied(false); }}
                className="w-full px-3 py-2.5 rounded-xl text-sm text-t-primary focus:outline-none"
              />
            </div>
            <div className="min-w-0">
              <label className="text-xs font-medium text-t-muted mb-1.5 block">To</label>
              <input
                type="date"
                value={labourSearchTo}
                onChange={e => { setLabourSearchTo(e.target.value); setSearchApplied(false); }}
                className="w-full px-3 py-2.5 rounded-xl text-sm text-t-primary focus:outline-none"
              />
            </div>
          </div>
          <div className="flex items-center gap-2 mt-3 md:mt-0 md:shrink-0">
            <button
              type="button"
              onClick={() => { if (labourSearchFrom || labourSearchTo) setSearchApplied(true); }}
              disabled={!labourSearchFrom && !labourSearchTo}
              className="flex-1 md:flex-none md:px-8 flex items-center justify-center gap-1.5 h-11 rounded-full bg-accent text-accent-text text-sm font-semibold active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Search className="w-4 h-4" />
              Search
            </button>
            {searchApplied && (
              <button
                type="button"
                onClick={() => { setLabourSearchFrom(''); setLabourSearchTo(''); setSearchApplied(false); }}
                className="w-11 h-11 flex items-center justify-center rounded-full bg-field text-t-secondary active:scale-95 transition-all shrink-0"
                title="Clear date search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          </div>
          {searchApplied && (labourSearchFrom || labourSearchTo) && (
            <p className="text-xs font-semibold mt-2.5 text-pop-dark">
              {searchFilteredItems.length === 0
                ? 'No entries in this date range'
                : `${searchFilteredItems.length} entries · ${labourSearchFrom || '…'} → ${labourSearchTo || '…'}`
              }
            </p>
          )}
        </div>

        <div>
          {/* Settlement filter (pill track) */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-field rounded-full w-full md:max-w-md">
            <button
              onClick={() => setSettlementFilter('all')}
              className={`py-2.5 rounded-full text-xs font-semibold transition-all active:scale-95 ${
                settlementFilter === 'all'
                  ? 'bg-accent text-accent-text'
                  : 'text-t-secondary'
              }`}
            >
              All ({searchFilteredItems.length})
            </button>
            <button
              onClick={() => setSettlementFilter('due')}
              className={`py-2.5 rounded-full text-xs font-semibold transition-all active:scale-95 flex items-center justify-center gap-1.5 ${
                settlementFilter === 'due'
                  ? 'bg-pop text-white'
                  : 'text-pop-dark'
              }`}
            >
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Due ₹{activeDueTotal.toLocaleString('en-IN')}</span>
            </button>
          </div>

          {/* Collapsible entries */}
          <div
            className={`grid transition-[grid-template-rows] duration-500 ease-in-out ${
              isExpanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
            }`}
          >
            <div className="overflow-hidden min-h-0">
              <div className="pt-3 space-y-3">

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto bg-app-surface rounded-2xl">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-tint text-t11 font-semibold text-t-secondary uppercase tracking-wider">
                      <tr>
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-4">Notes</th>
                        <th className="py-3 px-4 text-center">Status</th>
                        <th className="py-3 px-4 text-right">Amount</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedItems.length === 0 ? (
                        <tr>
                          <td colSpan="5" className="py-10 text-center text-t-muted text-xs">
                            No entries found
                          </td>
                        </tr>
                      ) : sortedItems.map(item => (
                        <tr
                          key={item.id}
                          className={`transition-colors ${item.seqIndex % 2 === 1 ? 'bg-app-surface' : 'bg-tint'}`}
                        >
                          <td className="py-3 px-4 text-xs text-t-secondary whitespace-nowrap">{item.date}</td>
                          <td className="py-3 px-4 text-xs text-t-primary font-medium">
                            {item.isBonus
                              ? <span className="flex items-center gap-1 font-semibold text-emerald-700"><Gift className="w-3 h-3 shrink-0" />{item.bonusReason || 'Bonus'}</span>
                              : item.isHoliday
                                ? <span className="flex items-center gap-1 font-semibold text-blue-600"><Palmtree className="w-3 h-3 shrink-0" />{item.holidayReason || 'Holiday'}</span>
                                : item.isAbsent
                                  ? <span className={`font-semibold ${item.settled ? 'text-t-muted' : 'text-rose-600'}`}>{item.absenceReason || 'Absent'}</span>
                                  : item.details || <span className="text-t-muted italic">Daily wage</span>
                            }
                          </td>
                          <td className="py-3 px-4 text-center whitespace-nowrap">
                            <ItemStatusChip item={item} showDue />
                          </td>
                          <td className="py-3 px-4 text-right font-bold whitespace-nowrap">
                            {item.isBonus ? (
                              <span className={item.settled ? 'text-t-muted line-through' : 'text-emerald-600 font-bold'}>+₹{(item.bonusAmount || 0).toLocaleString('en-IN')}</span>
                            ) : item.isHoliday ? (
                              <span className="text-blue-500 text-xs font-semibold">₹0 holiday</span>
                            ) : item.isAbsent ? (() => {
                              const ded = getAbsentDeduction(item);
                              return ded > 0
                                ? <span className={item.settled ? 'text-t-muted' : 'text-rose-600 font-bold'}><span className={item.settled ? 'line-through' : ''}>-₹{ded.toLocaleString('en-IN')}</span><span className="text-t10 font-medium ml-1">{item.isHalfDay ? '½ day' : '1 day'}</span></span>
                                : <span className="text-t-muted text-xs italic">—</span>;
                            })()
                            : <span className="text-emerald-600">₹{item.kharcha?.toLocaleString('en-IN')}</span>
                            }
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => {
                                  if (item.isAbsent || item.isHoliday) onEditAbsent && onEditAbsent(item);
                                  else if (item.isBonus) onEditBonus && onEditBonus(item);
                                  else onEditLabour && onEditLabour(item);
                                }}
                                title="Edit"
                                className="w-9 h-9 flex items-center justify-center rounded-full bg-field text-accent hover:bg-accent hover:text-accent-text transition-colors"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              {(item.isAbsent || item.isHoliday) ? (
                                <button
                                  onClick={() => setPendingDeleteItem(item)}
                                  title="Remove absent"
                                  className="w-9 h-9 flex items-center justify-center rounded-full bg-rose-50 text-rose-600 hover:bg-rose-100 transition-colors"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              ) : deleteMode && (
                                <button
                                  onClick={() => setPendingDeleteItem(item)}
                                  title="Delete"
                                  className="w-9 h-9 flex items-center justify-center rounded-full bg-rose-50 text-rose-600 hover:bg-rose-100 transition-colors"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                              <span className="text-t10 font-mono text-t-muted w-6 text-right">#{item.seqIndex}</span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    {sortedItems.length > 0 && (
                      <tfoot className="bg-hero text-hero-text font-semibold">
                        <tr>
                          <td colSpan="3" className="py-3 px-4 text-right text-xs uppercase tracking-wider">
                            Grand Total ({activeLabourTab}):
                          </td>
                          <td className="py-3 px-4 text-right text-sm text-pop">
                            ₹{currentTabTotal.toLocaleString('en-IN')}
                          </td>
                          <td />
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>

                {/* Mobile entry rows — flat, alternating white / tint */}
                <div className="md:hidden space-y-3">
                  {sortedItems.length === 0 ? (
                    <div className="rounded-2xl bg-app-surface py-10 flex flex-col items-center gap-2 text-t-muted">
                      <span className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center">
                        <Wallet className="w-5 h-5" />
                      </span>
                      <p className="text-xs font-medium">No entries found</p>
                    </div>
                  ) : sortedItems.map(item => {
                    const odd = item.seqIndex % 2 === 1;
                    const visual = getItemVisual(item, odd);
                    const ItemIcon = visual.Icon;
                    return (
                      <div
                        key={item.id}
                        className={`rounded-2xl p-4 flex items-start gap-3 ${odd ? 'bg-app-surface' : 'bg-tint'}`}
                      >
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${visual.tile}`}>
                          <ItemIcon className="w-5 h-5" />
                        </div>

                        {/* Amount + status + date + notes */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-x-2 gap-y-1 flex-wrap">
                            {item.isBonus ? (
                              <span className={`font-bold text-base ${item.settled ? 'text-t-muted line-through' : 'text-emerald-600'}`}>
                                +₹{(item.bonusAmount || 0).toLocaleString('en-IN')}
                              </span>
                            ) : item.isHoliday ? (
                              <span className="font-bold text-base text-blue-500">₹0</span>
                            ) : item.isAbsent ? (() => {
                              const ded = getAbsentDeduction(item);
                              return (
                                <span className={`font-bold text-base ${item.settled ? 'text-t-muted' : 'text-rose-600'}`}>
                                  <span className={item.settled ? 'line-through' : ''}>{ded > 0 ? `-₹${ded.toLocaleString('en-IN')}` : '—'}</span>
                                  {ded > 0 && <span className="text-t10 font-medium ml-1">{item.isHalfDay ? '½ day' : '1 day'}</span>}
                                </span>
                              );
                            })() : (
                              <span className="font-bold text-base text-emerald-600">₹{item.kharcha?.toLocaleString('en-IN')}</span>
                            )}
                            <ItemStatusChip item={item} />
                          </div>
                          <p className="text-xs text-t-muted flex items-center gap-1 mt-1">
                            <Calendar className="w-3 h-3 shrink-0" />{item.date}
                            <span className="text-t10 font-mono ml-1">#{item.seqIndex}</span>
                          </p>
                          {item.isHoliday ? (
                            (item.holidayReason || item.absenceReason) && (
                              <p className="text-xs font-medium mt-1 truncate text-blue-600 flex items-center gap-1">
                                <Palmtree className="w-3 h-3 shrink-0" />
                                {item.holidayReason || item.absenceReason}
                              </p>
                            )
                          ) : (item.isBonus ? item.bonusReason : item.details || item.absenceReason) ? (
                            <p className={`text-xs font-medium mt-1 truncate ${item.isAbsent ? 'text-rose-700' : item.isBonus ? 'text-emerald-700' : 'text-t-secondary'}`}>
                              {item.isBonus ? (item.bonusReason || 'Bonus') : item.isAbsent ? (item.absenceReason || 'Absent') : item.details}
                            </p>
                          ) : null}
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => {
                              if (item.isAbsent || item.isHoliday) onEditAbsent && onEditAbsent(item);
                              else if (item.isBonus) onEditBonus && onEditBonus(item);
                              else onEditLabour && onEditLabour(item);
                            }}
                            className="w-10 h-10 flex items-center justify-center rounded-full bg-field text-accent active:scale-95 transition-all"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          {(item.isAbsent || item.isHoliday) ? (
                            <button
                              onClick={() => setPendingDeleteItem(item)}
                              title="Remove absent"
                              className="w-10 h-10 flex items-center justify-center rounded-full bg-rose-50 text-rose-600 active:scale-95 transition-all"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          ) : deleteMode && (
                            <button
                              onClick={() => setPendingDeleteItem(item)}
                              className="w-10 h-10 flex items-center justify-center rounded-full bg-rose-50 text-rose-600 active:scale-95 transition-all"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {/* Mobile total footer */}
                  {sortedItems.length > 0 && (
                    <div className="rounded-2xl bg-hero text-hero-text px-4 py-3.5 flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-white/70">Grand Total</span>
                      <span className="text-base font-bold text-pop">₹{currentTabTotal.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                </div>

                {/* Today's Completed IDLE Sessions */}
                {activeLabourTab !== 'All' && (() => {
                  const todayIdleSessions = idleSessions.filter(
                    s => s.labourName === activeLabourTab && s.businessDate === today && s.idleEnd
                  );
                  if (todayIdleSessions.length === 0) return null;
                  return (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 px-1 pt-1">
                        <span className="w-8 h-8 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
                          <PauseCircle className="w-4 h-4" />
                        </span>
                        <span className="text-xs font-semibold text-t-secondary uppercase tracking-wider">Today&apos;s Idle Sessions</span>
                      </div>
                      {todayIdleSessions.map((sess, idx) => {
                        const durSecs = Math.max(0, Math.floor((new Date(sess.idleEnd) - new Date(sess.idleStart)) / 1000));
                        const dH = Math.floor(durSecs / 3600);
                        const dM = Math.floor((durSecs % 3600) / 60);
                        const dS = durSecs % 60;
                        const durLabel = `${dH}h ${String(dM).padStart(2, '0')}m ${String(dS).padStart(2, '0')}s`;
                        const odd = idx % 2 === 0;
                        return (
                          <div key={sess.id} className={`rounded-2xl p-4 flex items-center gap-3 ${odd ? 'bg-app-surface' : 'bg-tint'}`}>
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${odd ? 'bg-tint text-accent' : 'bg-app-surface text-accent'}`}>
                              <Clock className="w-5 h-5" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-sm font-bold text-t-primary">{durLabel}</span>
                                {sess.note && <span className="text-xs text-t-muted">· {sess.note}</span>}
                              </div>
                              <p className="text-xs text-t-muted mt-0.5">
                                <span className="font-mono text-t10 mr-1.5">#{idx + 1}</span>
                                {new Date(sess.idleStart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                {' → '}
                                {new Date(sess.idleEnd).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                onClick={() => onEditIdleSession && onEditIdleSession(sess)}
                                className="w-10 h-10 flex items-center justify-center rounded-full bg-field text-accent active:scale-95 transition-all"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              {deleteMode && (
                                <button
                                  onClick={() => setPendingDeleteIdle({ ...sess, isIdleSession: true })}
                                  className="w-10 h-10 flex items-center justify-center rounded-full bg-rose-50 text-rose-600 active:scale-95 transition-all"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}

                {/* Salary Due Summary */}
                {activeLabourTab !== 'All' && activeWorker && activeWorker.salary > 0 && (
                  <div className="rounded-3xl bg-tint p-4 text-left">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-app-surface text-accent flex items-center justify-center shrink-0">
                        <IndianRupee className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="block font-semibold uppercase tracking-wider text-t11 text-t-secondary">
                          {salaryDueAmount < 0 ? 'Advance' : 'Total Due'}:
                        </span>
                        <span className={`block text-2xl font-bold leading-tight ${
                          salaryDueAmount > 0 ? 'text-rose-600' : salaryDueAmount < 0 ? 'text-blue-700' : 'text-emerald-600'
                        }`}>
                          ₹{Math.abs(Math.round(salaryDueAmount)).toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 rounded-2xl bg-app-surface px-3.5 py-3 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs">
                        <span className="font-medium text-t-muted">Salary:</span>
                        <span className="font-bold text-t-primary">₹{activeWorker.salary.toLocaleString('en-IN')}</span>
                        {previousCarryForward > 0 && (
                          <>
                            <span className="text-t-muted">+</span>
                            <span className="font-medium text-amber-700">Prev:</span>
                            <span className="font-bold text-amber-800">₹{previousCarryForward.toLocaleString('en-IN')}</span>
                          </>
                        )}
                        {activeBonusTotal > 0 && (
                          <>
                            <span className="text-t-muted">+</span>
                            <span className="font-medium text-emerald-600">Bonus:</span>
                            <span className="font-bold text-emerald-700">₹{activeBonusTotal.toLocaleString('en-IN')}</span>
                          </>
                        )}
                        <span className="text-t-muted">−</span>
                        <span className="font-medium text-t-muted">Kharcha:</span>
                        <span className="font-bold text-rose-600">₹{activeDueTotal.toLocaleString('en-IN')}</span>
                        <span className="text-t-muted">−</span>
                        <span className="font-medium text-t-muted">Absent:</span>
                        <span className="font-bold text-rose-600">₹{Math.round(absentDeductionTotal).toLocaleString('en-IN')}</span>
                      </div>
                      {holidayCount > 0 && (
                        <div className="flex items-center gap-1.5 text-xs">
                          <span className="font-medium text-blue-500">Holiday:</span>
                          <span className="font-bold text-blue-600">{holidayCount} day{holidayCount !== 1 ? 's' : ''}</span>
                          <span className="text-t10 text-t-muted">(₹0 deduction)</span>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsSettleModalOpen(true)}
                      disabled={unsettledEntries.length === 0}
                      className="mt-3 w-full px-5 py-3 rounded-full text-sm font-semibold bg-accent text-accent-text active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Click to Settle
                    </button>
                  </div>
                )}

              </div>
            </div>
          </div>
        </div>
      </div>

      {showWorkerPopup && activeWorker && (
        <WorkerDetailPopup worker={activeWorker} onClose={() => setShowWorkerPopup(false)} />
      )}

      <SettleConfirmModal
        isOpen={isSettleModalOpen}
        onClose={() => setIsSettleModalOpen(false)}
        onConfirm={(filteredEntries, modalData = {}) => {
          onSettleLabour && onSettleLabour(activeLabourTab, filteredEntries, {
            kharcha: modalData.kharcha ?? activeDueTotal,
            absentDeduction: modalData.absentDeduction ?? absentDeductionTotal,
            bonusTotal: modalData.bonusTotal ?? activeBonusTotal,
            previousCarryForward: modalData.previousCarryForward ?? previousCarryForward,
            salary: activeWorker?.salary || 0,
            ...modalData,
          });
          setSettlementFilter('due');
        }}
        workerName={activeLabourTab}
        worker={activeWorker}
        unsettledEntries={unsettledEntries}
        previousCarryForward={previousCarryForward}
        defaultFromDate={searchApplied && labourSearchFrom ? labourSearchFrom : unsettledFromDate}
        defaultToDate={searchApplied && labourSearchTo ? labourSearchTo : today}
      />

      <DeleteConfirmModal
        isOpen={!!pendingDeleteItem}
        onClose={() => setPendingDeleteItem(null)}
        onConfirm={() => {
          if (pendingDeleteItem) onDeleteLabour && onDeleteLabour(pendingDeleteItem.id);
          setPendingDeleteItem(null);
        }}
        item={pendingDeleteItem}
      />

      <DeleteConfirmModal
        isOpen={!!pendingDeleteIdle}
        onClose={() => setPendingDeleteIdle(null)}
        onConfirm={() => {
          if (pendingDeleteIdle) onDeleteIdleSession && onDeleteIdleSession(pendingDeleteIdle.id);
          setPendingDeleteIdle(null);
        }}
        item={pendingDeleteIdle}
      />
    </>
  );
}
