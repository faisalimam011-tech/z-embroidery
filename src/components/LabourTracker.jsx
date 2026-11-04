import React, { useState, useEffect, useMemo } from 'react';
import { Sun, Moon, AlertTriangle, Zap, X, Phone, MapPin, Calendar, IndianRupee, PowerOff, Palmtree, PauseCircle, PlayCircle } from 'lucide-react';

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
  const dayWorker   = activeWorkersList.find(w => w.shift === 'day')   ?? activeWorkersList[1] ?? activeWorkersList[0] ?? { name: 'Sahil', salary: 0 };
  const nightWorker = activeWorkersList.find(w => w.shift === 'night') ?? activeWorkersList.find(w => w !== dayWorker) ?? activeWorkersList[0] ?? { name: 'Dilshad', salary: 0 };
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

  const dotColor = noWorkStatus ? 'bg-slate-400' : isAbsent ? 'bg-rose-500' : isWorkerIdle ? 'bg-amber-400' : 'bg-emerald-500';

  const showStats = !isWorkerIdle;
  const showIdleButton = !noWorkStatus && !isAbsent && (onStartIdle || onEndIdle);

  const chipBase = 'inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full';

  return (
    <>
      <div className={`rounded-2xl p-4 mb-3 sm:mb-4 space-y-3 sm:space-y-0 sm:flex sm:items-center sm:gap-4 ${
        noWorkStatus
          ? 'bg-field'
          : isAbsent || isWorkerIdle
            ? 'bg-rose-50'
            : 'bg-tint'
      }`}>
        <div className="flex items-center gap-3 sm:flex-1 min-w-0">

          {/* Profile pic (clickable) */}
          <button
            type="button"
            onClick={() => setShowPopup(true)}
            className="relative shrink-0 cursor-pointer group"
          >
            <div className="w-14 h-14 rounded-2xl overflow-hidden bg-app-surface transition-transform group-active:scale-95">
              {activeWorkerObj.profilePicture
                ? <img src={activeWorkerObj.profilePicture} alt="" className="w-full h-full object-cover" />
                : (
                  <div className={`w-full h-full flex items-center justify-center font-bold text-xl ${
                    noWorkStatus ? 'text-t-muted' : isAbsent || isWorkerIdle ? 'text-rose-600' : 'text-accent'
                  }`}>
                    {activeWorker.charAt(0)}
                  </div>
                )
              }
            </div>
            {/* Status dot on the avatar */}
            <span className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full ${dotColor}`} />
          </button>

          {/* Info */}
          <div className="flex-1 min-w-0 space-y-1">
            {/* Row 1: Name (clickable) + status chip */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setShowPopup(true)}
                className="text-base font-bold text-t-primary leading-tight cursor-pointer"
              >
                {activeWorker}
              </button>
              {noWorkStatus ? (
                <span className={`${chipBase} ${
                  noWorkStatus.type === 'HOLIDAY'
                    ? 'bg-blue-100 text-blue-700'
                    : 'bg-app-surface text-t-muted'
                }`}>
                  {noWorkStatus.type === 'HOLIDAY'
                    ? <Palmtree className="w-3 h-3" />
                    : <PowerOff className="w-3 h-3" />
                  }
                  {noWorkStatus.type === 'HOLIDAY' ? 'Holiday' : 'Machine Closed'}
                </span>
              ) : isAbsent ? (
                <span className={`${chipBase} bg-rose-100 text-rose-700`}>
                  <AlertTriangle className="w-3 h-3" /> Absent
                </span>
              ) : isWorkerIdle ? (
                <span className={`${chipBase} bg-rose-100 text-rose-700`}>
                  <PauseCircle className="w-3 h-3" /> IDLE
                </span>
              ) : (
                <span className={`${chipBase} bg-emerald-100 text-emerald-700`}>
                  <Zap className="w-3 h-3" /> Working
                </span>
              )}
            </div>

            {/* Row 2: Shift info */}
            <p className="text-xs font-semibold flex items-center gap-1.5 text-t-secondary">
              {isDayShift ? <Sun className="w-3.5 h-3.5 text-pop-dark" /> : <Moon className="w-3.5 h-3.5 text-accent" />}
              {isDayShift ? 'Day Shift' : 'Night Shift'} · {shiftTime}
            </p>

            {/* Row 3: Live time */}
            <p className="text-xs text-t-muted font-medium">{timeStr} · {dateStr}</p>
          </div>
        </div>

        {/* Paid / Due stats + IDLE button */}
        {(showStats || showIdleButton) && (
          <div className="flex items-stretch gap-2 sm:shrink-0">
            {/* Hide Paid/Due while IDLE; show normally when active */}
            {showStats && (
              <>
                <div className="flex-1 sm:flex-none sm:min-w-[130px] min-w-0 rounded-2xl bg-app-surface px-3.5 py-2">
                  <p className="text-t10 font-semibold text-t-muted uppercase tracking-wider leading-none">Paid</p>
                  <p className="text-sm font-bold text-emerald-600 leading-tight mt-1">₹{paidAmount.toLocaleString('en-IN')}</p>
                </div>
                {workerSalary > 0 && (
                  <div className="flex-1 sm:flex-none sm:min-w-[130px] min-w-0 rounded-2xl bg-app-surface px-3.5 py-2">
                    <p className="text-t10 font-semibold text-t-muted uppercase tracking-wider leading-none">Due</p>
                    <p className={`text-sm font-bold leading-tight mt-1 ${dueAmount > 0 ? 'text-pop-dark' : 'text-emerald-600'}`}>
                      ₹{dueAmount.toLocaleString('en-IN')}
                    </p>
                  </div>
                )}
              </>
            )}
            {showIdleButton && (
              isWorkerIdle ? (
                <button
                  onClick={() => onEndIdle && activeIdleSession && onEndIdle(activeIdleSession.id, activeWorker)}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-5 min-h-[44px] rounded-full text-sm font-semibold bg-pop text-white active:scale-95 transition-all cursor-pointer"
                >
                  <PlayCircle className="w-4 h-4" /> Resume Work
                </button>
              ) : (
                <button
                  onClick={() => onStartIdle && onStartIdle(activeWorker)}
                  className="inline-flex items-center justify-center gap-1.5 px-5 min-h-[44px] rounded-full text-sm font-semibold bg-accent text-accent-text active:scale-95 transition-all cursor-pointer shrink-0"
                >
                  <PauseCircle className="w-4 h-4" /> IDLE
                </button>
              )
            )}
          </div>
        )}
      </div>

      {showPopup && (
        <WorkerDetailPopup worker={activeWorkerObj} onClose={() => setShowPopup(false)} />
      )}
    </>
  );
}
