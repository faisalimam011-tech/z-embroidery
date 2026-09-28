import React from 'react';
import { X, CheckCircle } from 'lucide-react';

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

export default function SettleConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  workerName = '',
  worker = null,
  kharcha = 0,
  absentDeduction = 0,
}) {
  if (!isOpen) return null;

  const salary = worker?.salary || 0;
  const netDue = salary - kharcha - Math.round(absentDeduction);

  const handleConfirmSettle = () => {
    if (window.confirm('Are you sure to settle all dues?')) {
      onClose();
      onConfirm();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <style>{BOUNCE_CSS}</style>
      <div
        className="settle-bounce bg-white rounded-3xl shadow-2xl w-full max-w-sm border border-slate-100"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-4 rounded-t-3xl flex items-center justify-between text-white">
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

        <div className="p-5">
          {/* Worker profile row */}
          <div className="flex items-center gap-3 mb-5">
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

          {/* Breakdown card */}
          <div className="bg-slate-50 rounded-2xl p-4 space-y-3 mb-5">
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold text-slate-500">Monthly Salary</span>
              <span className="text-sm font-black text-slate-800">₹{salary.toLocaleString('en-IN')}</span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold text-slate-500">Total Kharcha</span>
              <span className="text-sm font-bold text-rose-600">−₹{kharcha.toLocaleString('en-IN')}</span>
            </div>

            {Math.round(absentDeduction) > 0 && (
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold text-slate-500">Absent Deduction</span>
                <span className="text-sm font-bold text-rose-600">−₹{Math.round(absentDeduction).toLocaleString('en-IN')}</span>
              </div>
            )}

            <div className="border-t border-slate-200 pt-3 flex justify-between items-center">
              <span className="text-xs font-black text-slate-700 uppercase tracking-wider">
                {netDue >= 0 ? 'Net Due to Worker' : 'Advance Overpaid'}
              </span>
              <span className={`text-xl font-black ${netDue >= 0 ? 'text-emerald-600' : 'text-blue-600'}`}>
                ₹{Math.abs(Math.round(netDue)).toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {/* Action buttons */}
          <button
            onClick={handleConfirmSettle}
            className="w-full py-3.5 rounded-2xl text-sm font-black text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 shadow-lg shadow-emerald-200 transition-all cursor-pointer mb-2.5"
          >
            Click to Confirm Settle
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
