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
      className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-black/40"
      onClick={onClose}
    >
      <style>{BOUNCE_CSS}</style>
      <div
        className="settle-bounce bg-app-surface rounded-3xl shadow-lg w-full max-w-sm flex flex-col max-h-[92vh]"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 pt-5 pb-3 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center">
              <CheckCircle className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-t-primary">Settle Dues</h3>
          </div>
          <button onClick={onClose} aria-label="Close" className="w-10 h-10 rounded-full bg-field text-t-secondary flex items-center justify-center active:scale-95 transition-all cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto flex-1 px-5 pb-5 pt-2 space-y-4">

          {/* Worker profile row */}
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-full overflow-hidden shrink-0">
              {worker?.profilePicture
                ? <img src={worker.profilePicture} alt="" className="w-full h-full object-cover" />
                : <div className="w-full h-full flex items-center justify-center bg-tint text-accent font-bold text-2xl">
                    {(workerName || '?').charAt(0)}
                  </div>
              }
            </div>
            <div>
              <p className="font-bold text-t-primary text-lg leading-tight">{workerName}</p>
              <p className="text-xs text-t-secondary mt-0.5">Monthly Salary: ₹{salary.toLocaleString('en-IN')}</p>
            </div>
          </div>

          {/* Period section */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
                <CalendarDays className="w-4 h-4" />
              </span>
              <span className="text-xs font-bold text-t-primary uppercase tracking-wider">Settlement Period</span>
              <span className="text-t10 text-t-muted">(optional — filters entries)</span>
            </div>
            <div className="flex gap-2">
              <div className="flex-1">
                <label className="text-t10 font-semibold text-t-muted mb-1 block">From</label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={e => setFromDate(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-field text-sm text-t-primary"
                />
              </div>
              <div className="flex-1">
                <label className="text-t10 font-semibold text-t-muted mb-1 block">To</label>
                <input
                  type="date"
                  value={toDate}
                  onChange={e => setToDate(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-field text-sm text-t-primary"
                />
              </div>
            </div>
            <p className="text-t10 text-t-muted text-right">{filteredEntries.length} of {unsettledEntries.length} entries · {periodLabel}</p>
          </div>

          {/* Breakdown card */}
          <div className="bg-tint rounded-2xl p-4 space-y-2.5">
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold text-t-secondary">Monthly Salary</span>
              <span className="text-sm font-bold text-t-primary">₹{salary.toLocaleString('en-IN')}</span>
            </div>
            {previousCarryForward > 0 && (
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold text-pop-dark">Previous Balance (carry fwd)</span>
                <span className="text-sm font-bold text-pop-dark">+₹{previousCarryForward.toLocaleString('en-IN')}</span>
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
                <span className="text-xs font-semibold text-t-secondary">Total Kharcha (advances)</span>
                <span className="text-sm font-bold text-rose-600">−₹{totalKharcha.toLocaleString('en-IN')}</span>
              </div>
            )}
            {Math.round(absentDeduction) > 0 && (
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold text-t-secondary">Absent Deduction</span>
                <span className="text-sm font-bold text-rose-600">−₹{fmt(absentDeduction)}</span>
              </div>
            )}
            <div className="bg-app-surface rounded-xl px-3 py-2.5 flex justify-between items-center">
              <span className="text-xs font-bold text-t-primary uppercase tracking-wider">
                {netDue >= 0 ? 'Net Due to Worker' : 'Advance Overpaid'}
              </span>
              <span className={`text-xl font-bold ${netDue >= 0 ? 'text-emerald-600' : 'text-blue-600'}`}>
                ₹{fmt(netDue)}
              </span>
            </div>
          </div>

          {!hasEntries && (
            <p className="text-xs text-center text-pop-dark font-semibold bg-pop-soft rounded-xl py-2.5">
              No entries in this period. Adjust the date range.
            </p>
          )}

          {/* Description */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4" />
              </span>
              <span className="text-xs font-bold text-t-primary uppercase tracking-wider">Notes</span>
              <span className="text-t10 text-t-muted">(optional)</span>
            </div>
            <input
              type="text"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="e.g., October salary, Eid advance included…"
              maxLength={120}
              className="w-full px-4 py-3 rounded-xl bg-field text-sm text-t-primary"
            />
          </div>

          {/* Payment section */}
          {netDue > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
                  <Wallet className="w-4 h-4" />
                </span>
                <span className="text-xs font-bold text-t-primary uppercase tracking-wider">Payment</span>
              </div>

              {/* Toggle: Full / Partial */}
              <div className="grid grid-cols-2 gap-1 p-1 bg-field rounded-full">
                <button
                  type="button"
                  onClick={() => setIsPartial(false)}
                  className={`py-2.5 rounded-full text-xs font-semibold transition-all ${
                    !isPartial ? 'bg-accent text-accent-text' : 'text-t-secondary'
                  }`}
                >
                  Full ₹{fmt(netDue)}
                </button>
                <button
                  type="button"
                  onClick={() => { setIsPartial(true); setPaidInput(''); }}
                  className={`py-2.5 rounded-full text-xs font-semibold transition-all ${
                    isPartial ? 'bg-accent text-accent-text' : 'text-t-secondary'
                  }`}
                >
                  Partial Amount
                </button>
              </div>

              {/* Partial input */}
              {isPartial && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-field">
                    <span className="text-sm font-bold text-t-secondary">₹</span>
                    <input
                      type="number"
                      min={0}
                      max={fullNetDue}
                      step={1}
                      value={paidInput}
                      onChange={e => setPaidInput(e.target.value)}
                      placeholder={`Max ₹${fmt(netDue)}`}
                      data-field-free
                      className="flex-1 bg-transparent text-sm font-bold text-t-primary focus:outline-none"
                      autoFocus
                    />
                  </div>

                  {carryForward > 0 && (
                    <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-pop-soft">
                      <span className="text-xs font-semibold text-pop-dark">Carry forward to next settlement</span>
                      <span className="text-sm font-bold text-pop-dark">₹{fmt(carryForward)}</span>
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
            className="w-full py-3.5 rounded-full text-sm font-semibold text-accent-text bg-accent active:scale-95 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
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
            className="w-full py-3 rounded-full text-sm font-semibold text-t-secondary bg-field active:scale-95 transition-all cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
