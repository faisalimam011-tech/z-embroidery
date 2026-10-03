import React, { useState, useEffect, useMemo } from 'react';
import { X, CheckCircle, CalendarDays, FileText, Wallet, Gift } from 'lucide-react';

const BOUNCE_CSS = `
@keyframes modalBounce {
  0%   { transform: scale(0.4); opacity: 0; }
  55%  { transform: scale(1.08); opacity: 1; }
  75%  { transform: scale(0.95); }
  90%  { transform: scale(1.02); }
  100% { transform: scale(1); }
}
.settle-bounce { animation: modalBounce 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
`;

function fmt(n) { return Math.abs(Math.round(n)).toLocaleString('en-IN'); }

export default function SettleConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  workerName = '',
  worker = null,
  unsettledEntries = [],
  previousCarryForward = 0,
  defaultFromDate = '',
  defaultToDate = '',
}) {
  const salary = worker?.salary || 0;

  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [description, setDescription] = useState('');
  const [isPartial, setIsPartial] = useState(false);
  const [paidInput, setPaidInput] = useState('');
  const [isConfirming, setIsConfirming] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setFromDate(defaultFromDate || '');
      setToDate(defaultToDate || '');
      setDescription('');
      setIsPartial(false);
      setPaidInput('');
      setIsConfirming(false);
    }
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  // Filter entries to selected date range (hooks must come before early return)
  const filteredEntries = useMemo(() => {
    if (!fromDate && !toDate) return unsettledEntries;
    return unsettledEntries.filter(e => {
      if (fromDate && e.date < fromDate) return false;
      if (toDate && e.date > toDate) return false;
      return true;
    });
  }, [unsettledEntries, fromDate, toDate]);

  const totalKharcha = useMemo(() =>
    filteredEntries.filter(e => !e.isAbsent && !e.isHoliday && !e.isBonus).reduce((s, e) => s + (Number(e.kharcha) || 0), 0),
  [filteredEntries]);

  const bonusTotal = useMemo(() =>
    filteredEntries.filter(e => e.isBonus).reduce((s, e) => s + (Number(e.bonusAmount) || 0), 0),
  [filteredEntries]);

  const absentDeduction = useMemo(() =>
    filteredEntries.filter(e => e.isAbsent).reduce((s, e) => {
      const perDay = salary / 30;
      return s + (e.isHalfDay ? perDay / 2 : perDay);
    }, 0),
  [filteredEntries, salary]);

  if (!isOpen) return null;

  const netDue = Math.round(salary + previousCarryForward + bonusTotal - totalKharcha - Math.round(absentDeduction));
  const fullNetDue = Math.max(0, netDue);

  const paidAmount = isPartial
    ? Math.min(fullNetDue, Math.max(0, Number(paidInput) || 0))
    : fullNetDue;
  const carryForward = Math.max(0, fullNetDue - paidAmount);

  const handleConfirm = () => {
    if (isConfirming) return;
    setIsConfirming(true);
    onClose();
    onConfirm(filteredEntries, {
      fromDate: fromDate || null,
      toDate: toDate || null,
      description: description.trim() || null,
      paidAmount,
      kharcha: totalKharcha,
      absentDeduction: Math.round(absentDeduction),
      bonusTotal,
      previousCarryForward,
    });
  };

  const hasEntries = filteredEntries.length > 0;
  const periodLabel = fromDate && toDate
    ? `${fromDate} – ${toDate}`
    : fromDate ? `From ${fromDate}` : toDate ? `Until ${toDate}` : 'All unsettled';

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <style>{BOUNCE_CSS}</style>
      <div
        className="settle-bounce bg-white rounded-3xl shadow-2xl w-full max-w-sm border border-slate-100 flex flex-col max-h-[92vh]"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-4 rounded-t-3xl flex items-center justify-between text-white shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-white/20 rounded-xl">
              <CheckCircle className="w-4 h-4" />
            </div>
            <h3 className="font-black text-base">Settle Dues</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-white/20 transition-colors cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto flex-1 p-5 space-y-4">

          {/* Worker profile row */}
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-full overflow-hidden border-4 border-emerald-100 shadow-md shrink-0">
              {worker?.profilePicture
                ? <img src={worker.profilePicture} alt="" className="w-full h-full object-cover" />
                : <div className="w-full h-full flex items-center justify-center bg-emerald-100 text-emerald-700 font-black text-2xl">
                    {(workerName || '?').charAt(0)}
                  </div>
              }
            </div>
            <div>
              <p className="font-black text-slate-800 text-lg leading-tight">{workerName}</p>
              <p className="text-xs text-slate-500 mt-0.5">Monthly Salary: ₹{salary.toLocaleString('en-IN')}</p>
            </div>
          </div>

          {/* Period section */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5">
              <CalendarDays className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Settlement Period</span>
              <span className="text-[10px] text-slate-400">(optional — filters entries)</span>
            </div>
            <div className="flex gap-2">
              <div className="flex-1">
                <label className="text-[10px] font-semibold text-slate-400 mb-1 block">From</label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={e => setFromDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-300 focus:border-emerald-400"
                />
              </div>
              <div className="flex-1">
                <label className="text-[10px] font-semibond text-slate-400 mb-1 block">To</label>
                <input
                  type="date"
                  value={toDate}
                  onChange={e => setToDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-300 focus:border-emerald-400"
                />
              </div>
            </div>
            <p className="text-[10px] text-slate-400 text-right">{filteredEntries.length} of {unsettledEntries.length} entries · {periodLabel}</p>
          </div>

          {/* Breakdown card */}
          <div className="bg-slate-50 rounded-2xl p-4 space-y-2.5">
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold text-slate-500">Monthly Salary</span>
              <span className="text-sm font-black text-slate-800">₹{salary.toLocaleString('en-IN')}</span>
            </div>
            {previousCarryForward > 0 && (
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold text-amber-600">Previous Balance (carry fwd)</span>
                <span className="text-sm font-bold text-amber-700">+₹{previousCarryForward.toLocaleString('en-IN')}</span>
              </div>
            )}
            {bonusTotal > 0 && (
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1"><Gift className="w-3 h-3" />Bonus / Incentive</span>
                <span className="text-sm font-bold text-emerald-700">+₹{bonusTotal.toLocaleString('en-IN')}</span>
              </div>
            )}
            {totalKharcha > 0 && (
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold text-slate-500">Total Kharcha (advances)</span>
                <span className="text-sm font-bold text-rose-600">−₹{totalKharcha.toLocaleString('en-IN')}</span>
              </div>
            )}
            {Math.round(absentDeduction) > 0 && (
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold text-slate-500">Absent Deduction</span>
                <span className="text-sm font-bold text-rose-600">−₹{fmt(absentDeduction)}</span>
              </div>
            )}
            <div className="border-t border-slate-200 pt-2.5 flex justify-between items-center">
              <span className="text-xs font-black text-slate-700 uppercase tracking-wider">
                {netDue >= 0 ? 'Net Due to Worker' : 'Advance Overpaid'}
              </span>
              <span className={`text-xl font-black ${netDue >= 0 ? 'text-emerald-600' : 'text-blue-600'}`}>
                ₹{fmt(netDue)}
              </span>
            </div>
          </div>

          {!hasEntries && (
            <p className="text-xs text-center text-amber-600 font-semibold bg-amber-50 rounded-xl py-2">
              No entries in this period. Adjust the date range.
            </p>
          )}

          {/* Description */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Notes</span>
              <span className="text-[10px] text-slate-400">(optional)</span>
            </div>
            <input
              type="text"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="e.g., October salary, Eid advance included…"
              maxLength={120}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-300 focus:border-emerald-400"
            />
          </div>

          {/* Payment section */}
          {netDue > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-1.5">
                <Wallet className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Payment</span>
              </div>

              {/* Toggle: Full / Partial */}
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setIsPartial(false)}
                  className={`py-2 rounded-lg text-xs font-bold transition-all ${
                    !isPartial ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Full ₹{fmt(netDue)}
                </button>
                <button
                  type="button"
                  onClick={() => { setIsPartial(true); setPaidInput(''); }}
                  className={`py-2 rounded-lg text-xs font-bold transition-all ${
                    isPartial ? 'bg-white text-amber-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Partial Amount
                </button>
              </div>

              {/* Partial input */}
              {isPartial && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 border-amber-300 bg-amber-50 focus-within:border-amber-400">
                    <span className="text-sm font-bold text-slate-500">₹</span>
                    <input
                      type="number"
                      min={0}
                      max={fullNetDue}
                      step={1}
                      value={paidInput}
                      onChange={e => setPaidInput(e.target.value)}
                      placeholder={`Max ₹${fmt(netDue)}`}
                      className="flex-1 bg-transparent text-sm font-bold text-slate-800 focus:outline-none"
                      autoFocus
                    />
                  </div>

                  {carryForward > 0 && (
                    <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-amber-50 border border-amber-200">
                      <span className="text-xs font-semibold text-amber-800">Carry forward to next settlement</span>
                      <span className="text-sm font-black text-amber-700">₹{fmt(carryForward)}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer buttons */}
        <div className="px-5 pb-5 pt-2 space-y-2 shrink-0">
          <button
            onClick={handleConfirm}
            disabled={isConfirming || !hasEntries || (isPartial && (Number(paidInput) || 0) <= 0)}
            className="w-full py-3.5 rounded-2xl text-sm font-black text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 shadow-lg shadow-emerald-200 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isConfirming
              ? 'Processing…'
              : netDue <= 0
                ? 'Mark as Settled'
                : isPartial && paidAmount > 0
                  ? `Pay ₹${fmt(paidAmount)} to ${workerName}`
                  : `Pay ₹${fmt(netDue)} to ${workerName}`
            }
          </button>
          <button
            onClick={onClose}
            className="w-full py-2.5 rounded-xl text-sm font-semibold text-slate-500 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
