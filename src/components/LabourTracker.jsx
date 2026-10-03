import React, { useState, useEffect, useMemo } from 'react';
import { Sun, Moon, AlertTriangle, Zap, X, Phone, MapPin, Calendar, IndianRupee, PowerOff, Palmtree, PauseCircle, PlayCircle } from 'lucide-react';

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

export default function LabourTracker({ labourData = [], workers = [], dayStatuses = {}, idleSessions = [], activeIdleWorkerNames, onStartIdle, onEndIdle }) {
  const [now, setNow] = useState(new Date());
  const [showPopup, setShowPopup] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const hour = now.getHours();
  const isDayShift = hour >= 9 && hour < 21;

  const activeWorkersList = workers.length > 0 ? workers.filter(w => w.isActive) : [
    { name: 'Sahil', salary: 0 }, { name: 'Dilshad', salary: 0 }
  ];
  const dayWorker   = activeWorkersList[1] || activeWorkersList[0] || { name: 'Sahil', salary: 0 };
  const nightWorker = activeWorkersList[0] || { name: 'Dilshad', salary: 0 };
  const activeWorkerObj = isDayShift ? dayWorker : nightWorker;
  const activeWorker = activeWorkerObj.name;
  const workerSalary = Number(activeWorkerObj.salary) || 0;

  const shiftTime = isDayShift ? '9:00 AM – 9:00 PM' : '9:00 PM – 9:00 AM';
  const todayStr = now.toISOString().slice(0, 10);

  const isWorkerIdle = activeIdleWorkerNames?.has(activeWorker);
  const activeIdleSession = idleSessions.find(
    s => s.labourName === activeWorker && s.businessDate === todayStr && !s.idleEnd
  ) || null;

  const isAbsent = useMemo(() =>
    labourData.some(e => e.labourName === activeWorker && e.date === todayStr && e.isAbsent === true),
  [labourData, activeWorker, todayStr]);

  const isHolidayWorker = useMemo(() =>
    labourData.some(e => e.labourName === activeWorker && e.date === todayStr && e.isHoliday === true),
  [labourData, activeWorker, todayStr]);

  const isMachineClosedToday = dayStatuses[todayStr]?.type === 'MACHINE_CLOSED';
  const machineClosedNote = dayStatuses[todayStr]?.note || '';

  const noWorkStatus = isMachineClosedToday
    ? { type: 'MACHINE_CLOSED', note: machineClosedNote }
    : isHolidayWorker
      ? { type: 'HOLIDAY', note: '' }
      : null;

  const paidAmount = useMemo(() =>
    labourData
      .filter(e => e.labourName === activeWorker && !e.isAbsent)
      .reduce((s, e) => s + (Number(e.kharcha) || 0), 0),
  [labourData, activeWorker]);

  const dueAmount = Math.max(0, workerSalary - paidAmount);

  const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
  const dateStr = now.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

  const dotColor  = noWorkStatus ? 'bg-slate-400' : isAbsent ? 'bg-rose-500' : isWorkerIdle ? 'bg-amber-400' : 'bg-emerald-500';
  const pingColor = noWorkStatus ? 'bg-slate-300' : isAbsent ? 'bg-rose-400' : isWorkerIdle ? 'bg-amber-300' : 'bg-emerald-400';

  return (
    <>
      <div className={`rounded-2xl border shadow-sm px-4 py-3 mb-3 sm:mb-4 ${
        noWorkStatus
          ? 'bg-slate-50 border-slate-300 ring-2 ring-slate-100'
          : isAbsent
            ? 'bg-rose-50 border-rose-300 ring-2 ring-rose-100'
            : 'bg-green-50 border-emerald-400 ring-2 ring-emerald-100 shadow-emerald-100'
      }`}>
        <div className="flex items-center gap-3">

          {/* Profile pic (clickable) */}
          <button
            type="button"
            onClick={() => setShowPopup(true)}
            className="shrink-0 cursor-pointer group"
          >
            <div className={`w-14 h-14 rounded-full overflow-hidden border-2 shadow-sm transition-transform group-active:scale-95 ${
              noWorkStatus ? 'border-slate-300' : isAbsent ? 'border-rose-300' : 'border-emerald-300'
            }`}>
              {activeWorkerObj.profilePicture
                ? <img src={activeWorkerObj.profilePicture} alt="" className="w-full h-full object-cover" />
                : (
                  <div className={`w-full h-full flex items-center justify-center font-black text-xl ${
                    noWorkStatus ? 'bg-slate-100 text-slate-500' : isAbsent ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                  }`}>
                    {activeWorker.charAt(0)}
                  </div>
                )
              }
            </div>
            {/* Blinking dot badge on profile */}
            <span className={`relative -mt-2.5 ml-10 flex h-2.5 w-2.5`}>
              <span className={`absolute animate-ping inline-flex h-full w-full rounded-full opacity-60 ${pingColor}`} />
              <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${dotColor}`} />
            </span>
          </button>

          {/* Left: Info */}
          <div className="flex-1 min-w-0 space-y-0.5">
            {/* Row 1: Name (clickable) + Working badge */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setShowPopup(true)}
                className="text-base font-black text-slate-800 leading-none hover:text-indigo-700 transition-colors cursor-pointer"
              >
                {activeWorker}
              </button>
              {noWorkStatus ? (
                <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  noWorkStatus.type === 'HOLIDAY'
                    ? 'bg-blue-50 text-blue-600 border-blue-200'
                    : 'bg-slate-100 text-slate-500 border-slate-200'
                }`}>
                  {noWorkStatus.type === 'HOLIDAY'
                    ? <Palmtree className="w-3 h-3" />
                    : <PowerOff className="w-3 h-3" />
                  }
                  {noWorkStatus.type === 'HOLIDAY' ? 'Holiday' : 'Machine Closed'}
                </span>
              ) : isAbsent ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 border border-rose-200">
                  <AlertTriangle className="w-3 h-3" /> Absent
                </span>
              ) : isWorkerIdle ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 border border-amber-300">
                  <PauseCircle className="w-3 h-3" /> IDLE
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-300">
                  <Zap className="w-3 h-3" /> Working
                </span>
              )}
            </div>

            {/* Row 2: Shift info */}
            <p className={`text-[11px] font-bold flex items-center gap-1 ${isDayShift ? 'text-sky-700' : 'text-indigo-700'}`}>
              {isDayShift ? <Sun className="w-3 h-3" /> : <Moon className="w-3 h-3" />}
              {isDayShift ? 'Day Shift' : 'Night Shift'} · {shiftTime}
            </p>

            {/* Row 3: Live time */}
            <p className="text-[11px] text-slate-500 font-medium">{timeStr} · {dateStr}</p>
          </div>

          {/* Right: Paid / Due stats + IDLE button */}
          <div className="shrink-0 text-right space-y-1.5">
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-none">Paid</p>
              <p className="text-sm font-black text-emerald-700 leading-tight">₹{paidAmount.toLocaleString('en-IN')}</p>
            </div>
            {workerSalary > 0 && (
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-none">Due</p>
                <p className={`text-sm font-black leading-tight ${dueAmount > 0 ? 'text-amber-700' : 'text-emerald-600'}`}>
                  ₹{dueAmount.toLocaleString('en-IN')}
                </p>
              </div>
            )}
            {!noWorkStatus && !isAbsent && (onStartIdle || onEndIdle) && (
              isWorkerIdle ? (
                <button
                  onClick={() => onEndIdle && activeIdleSession && onEndIdle(activeIdleSession.id, activeWorker)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold bg-amber-100 text-amber-700 border border-amber-300 hover:bg-amber-200 active:scale-95 transition-all cursor-pointer"
                >
                  <PlayCircle className="w-3 h-3" /> Resume
                </button>
              ) : (
                <button
                  onClick={() => onStartIdle && onStartIdle(activeWorker)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200 hover:bg-slate-200 active:scale-95 transition-all cursor-pointer"
                >
                  <PauseCircle className="w-3 h-3" /> IDLE
                </button>
              )
            )}
          </div>

        </div>
      </div>

      {showPopup && (
        <WorkerDetailPopup worker={activeWorkerObj} onClose={() => setShowPopup(false)} />
      )}
    </>
  );
}
