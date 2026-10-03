import React, { useState, useMemo } from 'react';
import {
  Edit2, Trash2, Calendar,
  Check, Clock, ChevronDown, Ban, Scissors, Receipt, CalendarDays,
  X, Phone, MapPin, IndianRupee, Gift, PauseCircle, Palmtree
} from 'lucide-react';
import SettleConfirmModal from './SettleConfirmModal';
import DeleteConfirmModal from './DeleteConfirmModal';
import { useDeleteMode } from '../contexts/DeleteModeContext';

function WorkerDetailPopup({ worker, onClose }) {
  if (!worker) return null;
  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl p-6 max-w-xs w-full shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex justify-end mb-1">
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 transition-colors cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="w-24 h-24 rounded-full overflow-hidden mx-auto border-4 border-amber-200 shadow-lg mb-3">
          {worker.profilePicture
            ? <img src={worker.profilePicture} alt="" className="w-full h-full object-cover" />
            : <div className="w-full h-full flex items-center justify-center bg-amber-100 text-amber-700 font-black text-4xl">{worker.name.charAt(0)}</div>
          }
        </div>
        <h3 className="text-xl font-black text-slate-800 text-center mb-1">{worker.name}</h3>
        <p className={`text-xs font-bold text-center mb-4 ${worker.isActive ? 'text-emerald-600' : 'text-slate-400'}`}>
          {worker.isActive ? '● Active' : '● Inactive'}
        </p>
        <div className="space-y-2.5">
          {worker.phone && (
            <div className="flex items-center gap-2.5 text-sm">
              <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="font-semibold text-slate-700">{worker.phone}</span>
            </div>
          )}
          {worker.city && (
            <div className="flex items-center gap-2.5 text-sm">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="font-semibold text-slate-700">{worker.city}</span>
            </div>
          )}
          {worker.joiningDate && (
            <div className="flex items-center gap-2.5 text-sm">
              <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="font-semibold text-slate-700">Joined: {worker.joiningDate}</span>
            </div>
          )}
          {worker.salary > 0 && (
            <div className="flex items-center gap-2.5 text-sm">
              <IndianRupee className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="font-semibold text-slate-700">₹{worker.salary.toLocaleString('en-IN')} / month</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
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
  onStartIdle,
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

  const activeBaseItems = useMemo(() => {
    if (activeLabourTab === 'All') return labourData;
    return labourData.filter(item => item.labourName === activeLabourTab);
  }, [labourData, activeLabourTab]);

  // Advances paid (kharcha) — excludes bonus entries
  const activeDueTotal = useMemo(() =>
    activeBaseItems.filter(i => !i.settled && !i.isAbsent && !i.isBonus).reduce((s, i) => s + (Number(i.kharcha) || 0), 0),
  [activeBaseItems]);

  // Bonus total for active worker (unsettled)
  const activeBonusTotal = useMemo(() =>
    activeBaseItems.filter(i => !i.settled && i.isBonus).reduce((s, i) => s + (Number(i.bonusAmount) || 0), 0),
  [activeBaseItems]);

  const activePaidTotal = useMemo(() =>
    activeBaseItems.filter(i => Boolean(i.settled) && !i.isBonus).reduce((s, i) => s + (Number(i.kharcha) || 0), 0),
  [activeBaseItems]);

  const tabFiltered = useMemo(() => {
    if (settlementFilter === 'due') return activeBaseItems.filter(i => !i.settled && !i.isAbsent && !i.isHoliday);
    if (settlementFilter === 'settled') return activeBaseItems.filter(i => Boolean(i.settled) && !i.isHoliday);
    return activeBaseItems; // 'all' includes holidays
  }, [activeBaseItems, settlementFilter]);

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
    activeBaseItems.filter(i => !i.isAbsent && !i.settled && !i.isBonus).reduce((s, i) => s + (Number(i.kharcha) || 0), 0),
  [activeBaseItems]);

  const activeWorker = useMemo(() =>
    workers.find(w => w.name === activeLabourTab),
  [workers, activeLabourTab]);

  const unsettledEntries = useMemo(() =>
    activeBaseItems.filter(i => !i.settled),
  [activeBaseItems]);

  const unsettledFromDate = useMemo(() => {
    const dates = unsettledEntries.map(i => i.date).filter(Boolean).sort();
    return dates[0] || new Date().toISOString().slice(0, 10);
  }, [unsettledEntries]);

  const today = new Date().toISOString().slice(0, 10);

  const holidayCount = useMemo(() =>
    activeBaseItems.filter(i => i.isHoliday && !i.settled).length,
  [activeBaseItems]);

  const absentDeductionTotal = useMemo(() => {
    const perDay = (activeWorker?.salary || 0) / 30;
    return activeBaseItems
      .filter(i => i.isAbsent && !i.settled)
      .reduce((sum, i) => sum + (i.isHalfDay ? perDay / 2 : perDay), 0);
  }, [activeBaseItems, activeWorker]);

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

  const palettes = [
    { active: 'bg-amber-500 text-white border-amber-500 shadow-amber-200', badge: 'bg-amber-600 text-white' },
    { active: 'bg-sky-500 text-white border-sky-500 shadow-sky-200',   badge: 'bg-sky-600 text-white'   },
    { active: 'bg-violet-500 text-white border-violet-500 shadow-violet-200', badge: 'bg-violet-600 text-white' },
    { active: 'bg-emerald-500 text-white border-emerald-500 shadow-emerald-200', badge: 'bg-emerald-600 text-white' },
  ];

  return (
    <>
      <div className="space-y-3">
        <div className="bg-white rounded-3xl shadow-sm border border-slate-200/80 overflow-hidden">

          {/* Row 1: Title + "All Labour" */}
          <div className="flex items-center justify-between px-4 pt-4 pb-3 sm:px-5">
            <h2 className="text-sm font-semibold text-t-primary">Labour Wages</h2>
            <button
              onClick={() => setActiveLabourTab('All')}
              className={`text-xs font-medium transition-colors ${
                activeLabourTab === 'All' ? 'text-accent font-semibold' : 'text-t-secondary hover:text-t-primary'
              }`}
            >
              All Labour
            </button>
          </div>

          {/* Row 2: Action Tiles — 3 equal columns, never distort on mobile */}
          <div className="grid grid-cols-3 gap-2 px-4 sm:px-5 pb-3">
            <button
              type="button"
              onClick={() => onViewSettlement && onViewSettlement()}
              className="flex flex-col items-center justify-center gap-1.5 py-3.5 rounded-2xl bg-app-bg border border-app-border text-t-secondary hover:border-accent hover:text-accent active:scale-95 transition-all cursor-pointer"
            >
              <Receipt className="w-5 h-5 shrink-0" />
              <span className="text-[11px] font-medium leading-none">Settlement</span>
            </button>
            <button
              type="button"
              onClick={() => onViewStitch && onViewStitch(activeLabourTab !== 'All' ? activeLabourTab : workers[0]?.name || '')}
              className="flex flex-col items-center justify-center gap-1.5 py-3.5 rounded-2xl bg-app-bg border border-app-border text-t-secondary hover:border-accent hover:text-accent active:scale-95 transition-all cursor-pointer"
            >
              <Scissors className="w-5 h-5 shrink-0" />
              <span className="text-[11px] font-medium leading-none">Stitch</span>
            </button>
            <button
              type="button"
              onClick={() => onViewAttendance && onViewAttendance()}
              className="flex flex-col items-center justify-center gap-1.5 py-3.5 rounded-2xl bg-app-bg border border-app-border text-t-secondary hover:border-violet-500 hover:text-violet-600 active:scale-95 transition-all cursor-pointer"
            >
              <CalendarDays className="w-5 h-5 shrink-0" />
              <span className="text-[11px] font-medium leading-none">Attendance</span>
            </button>
          </div>

          {/* Row 3: Worker Tabs */}
          {(() => {
            const cols = workers.length === 1 ? 'grid-cols-1' : workers.length === 2 ? 'grid-cols-2' : workers.length === 3 ? 'grid-cols-3' : 'grid-cols-2';
            return (
              <div className={`grid ${cols} gap-2 px-4 sm:px-5 pb-3`}>
                {workers.map((worker, idx) => {
                  const palette = palettes[idx % palettes.length];
                  const isActive = activeLabourTab === worker.name;
                  const total = workerTotals[worker.name] || 0;
                  const isWorkerIdle = activeIdleWorkerNames?.has(worker.name);
                  return (
                    <div key={worker.name} className="flex items-stretch gap-1">
                      <button
                        onClick={() => setActiveLabourTab(worker.name)}
                        className={`flex-1 flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all border shadow-sm ${
                          isWorkerIdle
                            ? 'bg-slate-100 text-slate-500 border-slate-200'
                            : isActive ? palette.active : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <div className="w-5 h-5 rounded-full overflow-hidden shrink-0 border border-white/40">
                            {worker.profilePicture
                              ? <img src={worker.profilePicture} alt="" className="w-full h-full object-cover" />
                              : <div className={`w-full h-full flex items-center justify-center text-[10px] font-black ${
                                  isWorkerIdle ? 'bg-slate-200 text-slate-500' : isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'
                                }`}>{worker.name.charAt(0)}</div>
                            }
                          </div>
                          <span className="truncate">{worker.name}</span>
                        </div>
                        <span className={`text-[11px] font-bold px-1.5 py-0.5 rounded-lg shrink-0 ${
                          isWorkerIdle ? 'bg-slate-200 text-slate-400' : isActive ? palette.badge : 'bg-slate-200 text-slate-700'
                        }`}>
                          {isWorkerIdle ? 'IDLE' : `₹${total.toLocaleString('en-IN')}`}
                        </span>
                      </button>
                      {/* IDLE button — only for non-idle workers when handler is provided */}
                      {onStartIdle && !isWorkerIdle && (
                        <button
                          onClick={() => onStartIdle(worker.name)}
                          title={`Mark ${worker.name} as IDLE`}
                          className="px-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-400 hover:bg-amber-50 hover:border-amber-300 hover:text-amber-600 transition-all shrink-0 cursor-pointer"
                        >
                          <PauseCircle className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })()}

          {/* Divider */}
          <div className="border-t border-slate-100 mx-4 sm:mx-5" />

          {/* Row 4: Settlement Filter */}
          <div className="px-4 sm:px-5 pt-3 pb-3">
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl w-full">
              <button
                onClick={() => setSettlementFilter('all')}
                className={`py-1.5 rounded-lg text-xs font-bold transition-all ${
                  settlementFilter === 'all'
                    ? 'bg-white text-slate-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All ({activeBaseItems.length})
              </button>
              <button
                onClick={() => setSettlementFilter('due')}
                className={`py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 ${
                  settlementFilter === 'due'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-amber-800 hover:text-amber-950'
                }`}
              >
                <Clock className="w-3 h-3 shrink-0" />
                <span className="truncate">Due ₹{activeDueTotal.toLocaleString('en-IN')}</span>
              </button>
            </div>
          </div>

          {/* Row 5: Expand/Collapse toggle — profile pic + name on left, total below, chevron right */}
          <div
            onClick={() => setIsExpanded(prev => !prev)}
            className="w-full flex items-center justify-between px-4 sm:px-5 py-2.5 bg-slate-50 border-t border-slate-100 hover:bg-slate-100 transition-colors cursor-pointer select-none"
          >
            <div className="flex flex-col gap-0.5">
              {activeLabourTab !== 'All' && activeWorker && (
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setShowWorkerPopup(true); }}
                  className="flex items-center gap-1.5 cursor-pointer group w-fit"
                >
                  <div className="w-6 h-6 rounded-full overflow-hidden shrink-0 border border-amber-200">
                    {activeWorker.profilePicture
                      ? <img src={activeWorker.profilePicture} alt="" className="w-full h-full object-cover" />
                      : <div className="w-full h-full flex items-center justify-center bg-amber-100 text-amber-700 font-black text-[10px]">{activeWorker.name.charAt(0)}</div>
                    }
                  </div>
                  <span className="text-xs font-bold text-slate-700 group-hover:text-indigo-600 transition-colors">{activeWorker.name}</span>
                </button>
              )}
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Total ({activeLabourTab})
                </span>
                <span className="text-sm font-black text-slate-800">
                  ₹{currentTabTotal.toLocaleString('en-IN')}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 shrink-0">
              <span>{isExpanded ? 'Hide' : 'Show entries'}</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-300 ${isExpanded ? 'rotate-180' : 'rotate-0'}`}
              />
            </div>
          </div>

          {/* Row 6: Collapsible entries */}
          <div
            className={`grid transition-[grid-template-rows] duration-500 ease-in-out ${
              isExpanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
            }`}
          >
            <div className="overflow-hidden min-h-0">
              <div className="border-t border-slate-100">

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      <tr>
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-4">Notes</th>
                        <th className="py-3 px-4 text-center">Status</th>
                        <th className="py-3 px-4 text-right">Amount</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {sortedItems.length === 0 ? (
                        <tr>
                          <td colSpan="5" className="py-10 text-center text-slate-400 text-xs">
                            No entries found
                          </td>
                        </tr>
                      ) : sortedItems.map(item => (
                        <tr
                          key={item.id}
                          className={`hover:bg-slate-50/80 transition-colors ${
                            item.isHoliday ? 'bg-blue-50/20' :
                            item.isAbsent && !item.settled ? 'bg-rose-50/30' :
                            item.isAbsent && item.settled ? 'bg-slate-50/40' :
                            item.isBonus && !item.settled ? 'bg-emerald-50/30' : ''
                          }`}
                        >
                          <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">{item.date}</td>
                          <td className="py-3 px-4 text-xs text-slate-700 font-medium">
                            {item.isBonus
                              ? <span className="flex items-center gap-1 font-bold text-emerald-700"><Gift className="w-3 h-3 shrink-0" />{item.bonusReason || 'Bonus'}</span>
                              : item.isHoliday
                                ? <span className="flex items-center gap-1 font-bold text-blue-600"><Palmtree className="w-3 h-3 shrink-0" />{item.holidayReason || 'Holiday'}</span>
                                : item.isAbsent
                                  ? <span className={`font-bold ${item.settled ? 'text-slate-400' : 'text-rose-600'}`}>{item.absenceReason || 'Absent'}</span>
                                  : item.details || <span className="text-slate-400 italic">Daily wage</span>
                            }
                          </td>
                          <td className="py-3 px-4 text-center whitespace-nowrap">
                            {item.isBonus ? (
                              item.settled ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-500 border border-slate-200">
                                  <Check className="w-3 h-3" /> Settled
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                  <Gift className="w-3 h-3" /> Bonus
                                </span>
                              )
                            ) : item.isHoliday ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200">
                                <Palmtree className="w-3 h-3" /> Holiday
                              </span>
                            ) : item.isAbsent ? (
                              item.settled ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-500 border border-slate-200">
                                  <Check className="w-3 h-3" /> Settled
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">
                                  <Ban className="w-3 h-3" /> Absent
                                </span>
                              )
                            ) : item.settled ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                <Check className="w-3 h-3" /> Paid
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                                <Clock className="w-3 h-3" /> Due
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right font-bold whitespace-nowrap">
                            {item.isBonus ? (
                              <span className={item.settled ? 'text-slate-400 line-through' : 'text-emerald-600 font-black'}>+₹{(item.bonusAmount || 0).toLocaleString('en-IN')}</span>
                            ) : item.isHoliday ? (
                              <span className="text-blue-400 text-xs font-semibold">₹0 holiday</span>
                            ) : item.isAbsent ? (() => {
                              const ded = getAbsentDeduction(item);
                              return ded > 0
                                ? <span className={item.settled ? 'text-slate-400 line-through' : 'text-rose-600 font-black'}>-₹{ded.toLocaleString('en-IN')}<span className="text-[10px] font-medium ml-1">{item.isHalfDay ? '½ day' : '1 day'}</span></span>
                                : <span className="text-slate-400 text-xs italic">—</span>;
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
                                className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              {deleteMode && (
                                <button
                                  onClick={() => setPendingDeleteItem(item)}
                                  title="Delete"
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <span className="text-[10px] font-mono text-slate-400 w-6 text-right">#{item.seqIndex}</span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    {sortedItems.length > 0 && (
                      <tfoot className="bg-slate-50 border-t-2 border-slate-200 font-black text-slate-700">
                        <tr>
                          <td colSpan="3" className="py-3 px-4 text-right text-xs uppercase tracking-wider">
                            Grand Total ({activeLabourTab}):
                          </td>
                          <td className="py-3 px-4 text-right text-sm text-rose-700">
                            ₹{currentTabTotal.toLocaleString('en-IN')}
                          </td>
                          <td />
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>

                {/* Mobile Cards — redesigned: amount + date left, icon buttons + # right */}
                <div className="md:hidden divide-y divide-slate-100">
                  {sortedItems.length === 0 ? (
                    <div className="py-10 text-center text-xs text-slate-400">No entries found</div>
                  ) : sortedItems.map(item => (
                    <div
                      key={item.id}
                      className={`px-4 py-3 ${item.isHoliday ? 'bg-blue-50/20' : item.isAbsent && !item.settled ? 'bg-rose-50/30' : item.isAbsent && item.settled ? 'bg-slate-50/60' : item.isBonus && !item.settled ? 'bg-emerald-50/30' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        {/* Left: Amount + date + notes + status */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-baseline gap-1.5 flex-wrap">
                            {item.isBonus ? (
                              <span className={`font-black text-base ${item.settled ? 'text-slate-400 line-through' : 'text-emerald-600'}`}>
                                +₹{(item.bonusAmount || 0).toLocaleString('en-IN')}
                              </span>
                            ) : item.isHoliday ? (
                              <span className="font-black text-base text-blue-500">₹0</span>
                            ) : item.isAbsent ? (() => {
                              const ded = getAbsentDeduction(item);
                              return (
                                <span className={`font-black text-base ${item.settled ? 'text-slate-400 line-through' : 'text-rose-600'}`}>
                                  {ded > 0 ? `-₹${ded.toLocaleString('en-IN')}` : '—'}
                                  {ded > 0 && <span className="text-[10px] font-medium ml-1 no-underline">{item.isHalfDay ? '½ day' : '1 day'}</span>}
                                </span>
                              );
                            })() : (
                              <span className="font-black text-base text-emerald-600">₹{item.kharcha?.toLocaleString('en-IN')}</span>
                            )}
                            {/* Status badge inline */}
                            {item.isBonus ? (
                              item.settled ? (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200">
                                  <Check className="w-2.5 h-2.5" /> Settled
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                  <Gift className="w-2.5 h-2.5" /> Bonus
                                </span>
                              )
                            ) : item.isHoliday ? (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
                                <Palmtree className="w-2.5 h-2.5" /> Holiday
                              </span>
                            ) : item.isAbsent ? (
                              item.settled ? (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200">
                                  <Check className="w-2.5 h-2.5" /> Settled
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                                  <Ban className="w-2.5 h-2.5" /> Absent
                                </span>
                              )
                            ) : item.settled ? (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                <Check className="w-2.5 h-2.5" /> Paid
                              </span>
                            ) : null}
                          </div>
                          <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                            <Calendar className="w-3 h-3 shrink-0" />{item.date}
                          </p>
                          {item.isHoliday ? (
                            (item.holidayReason || item.absenceReason) && (
                              <p className="text-xs font-medium mt-0.5 truncate text-blue-600 flex items-center gap-1">
                                <Palmtree className="w-3 h-3 shrink-0" />
                                {item.holidayReason || item.absenceReason}
                              </p>
                            )
                          ) : (item.isBonus ? item.bonusReason : item.details || item.absenceReason) ? (
                            <p className={`text-xs font-medium mt-0.5 truncate ${item.isAbsent ? 'text-rose-700' : item.isBonus ? 'text-emerald-700' : 'text-slate-500'}`}>
                              {item.isBonus ? (item.bonusReason || 'Bonus') : item.isAbsent ? (item.absenceReason || 'Absent') : item.details}
                            </p>
                          ) : null}
                        </div>

                        {/* Right: Icon buttons + # */}
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => {
                              if (item.isAbsent || item.isHoliday) onEditAbsent && onEditAbsent(item);
                              else if (item.isBonus) onEditBonus && onEditBonus(item);
                              else onEditLabour && onEditLabour(item);
                            }}
                            className="p-1.5 rounded-lg text-indigo-600 bg-indigo-50 hover:bg-indigo-100 transition-colors"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          {deleteMode && (
                            <button
                              onClick={() => setPendingDeleteItem(item)}
                              className="p-1.5 rounded-lg text-rose-600 bg-rose-50 hover:bg-rose-100 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <span className="text-[10px] font-mono text-slate-400 min-w-[1.5rem] text-right">#{item.seqIndex}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                  {/* Mobile total footer */}
                  {sortedItems.length > 0 && (
                    <div className="px-4 py-3 bg-slate-50 flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Grand Total</span>
                      <span className="text-sm font-black text-rose-700">₹{currentTabTotal.toLocaleString('en-IN')}</span>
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
                    <div className="border-t border-slate-100">
                      <div className="px-4 sm:px-5 py-2 bg-slate-50/60 flex items-center gap-2">
                        <PauseCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Today&apos;s Idle Sessions</span>
                      </div>
                      <div className="divide-y divide-slate-100">
                        {todayIdleSessions.map((sess, idx) => {
                          const durSecs = Math.max(0, Math.floor((new Date(sess.idleEnd) - new Date(sess.idleStart)) / 1000));
                          const dH = Math.floor(durSecs / 3600);
                          const dM = Math.floor((durSecs % 3600) / 60);
                          const dS = durSecs % 60;
                          const durLabel = `${dH}h ${String(dM).padStart(2, '0')}m ${String(dS).padStart(2, '0')}s`;
                          return (
                            <div key={sess.id} className="px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-[10px] font-mono text-slate-400 shrink-0">#{idx + 1}</span>
                                <div className="min-w-0">
                                  <span className="text-xs font-bold text-slate-700">{durLabel}</span>
                                  {sess.note && <span className="text-[11px] text-slate-400 ml-1.5">· {sess.note}</span>}
                                  <p className="text-[10px] text-slate-400 mt-0.5">
                                    {new Date(sess.idleStart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    {' → '}
                                    {new Date(sess.idleEnd).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  onClick={() => onEditIdleSession && onEditIdleSession(sess)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                {deleteMode && (
                                  <button
                                    onClick={() => setPendingDeleteIdle({ ...sess, isIdleSession: true })}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {/* Salary Due Summary */}
                {activeLabourTab !== 'All' && activeWorker && activeWorker.salary > 0 && (
                  <div className="px-4 sm:px-5 py-3 bg-indigo-50/60 border-t border-indigo-100 flex flex-wrap items-center justify-between gap-3 text-left">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs">
                        <span className="font-semibold text-slate-500">Salary:</span>
                        <span className="font-bold text-slate-800">₹{activeWorker.salary.toLocaleString('en-IN')}</span>
                        {previousCarryForward > 0 && (
                          <>
                            <span className="text-slate-400">+</span>
                            <span className="font-semibold text-amber-600">Prev:</span>
                            <span className="font-bold text-amber-700">₹{previousCarryForward.toLocaleString('en-IN')}</span>
                          </>
                        )}
                        {activeBonusTotal > 0 && (
                          <>
                            <span className="text-slate-400">+</span>
                            <span className="font-semibold text-emerald-600">Bonus:</span>
                            <span className="font-bold text-emerald-700">₹{activeBonusTotal.toLocaleString('en-IN')}</span>
                          </>
                        )}
                        <span className="text-slate-400">−</span>
                        <span className="font-semibold text-slate-500">Kharcha:</span>
                        <span className="font-bold text-rose-600">₹{activeDueTotal.toLocaleString('en-IN')}</span>
                        <span className="text-slate-400">−</span>
                        <span className="font-semibold text-slate-500">Absent:</span>
                        <span className="font-bold text-rose-600">₹{Math.round(absentDeductionTotal).toLocaleString('en-IN')}</span>
                      </div>
                      {holidayCount > 0 && (
                        <div className="flex items-center gap-1.5 text-xs">
                          <span className="font-semibold text-blue-500">Holiday:</span>
                          <span className="font-bold text-blue-600">{holidayCount} day{holidayCount !== 1 ? 's' : ''}</span>
                          <span className="text-[10px] text-slate-400">(₹0 deduction)</span>
                        </div>
                      )}
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold uppercase tracking-wider text-[11px] text-slate-500">
                          {salaryDueAmount < 0 ? 'Advance' : 'Total Due'}:
                        </span>
                        <span className={`text-base font-black ${
                          salaryDueAmount > 0 ? 'text-rose-700' : salaryDueAmount < 0 ? 'text-blue-700' : 'text-emerald-700'
                        }`}>
                          ₹{Math.abs(Math.round(salaryDueAmount)).toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsSettleModalOpen(true)}
                      disabled={unsettledEntries.length === 0}
                      className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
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
        defaultFromDate={unsettledFromDate}
        defaultToDate={today}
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
