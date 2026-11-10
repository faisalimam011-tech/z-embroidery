import React, { useState, useMemo } from 'react';
import { X, Trash2, Calendar, AlertTriangle, ShieldCheck, Database, CheckCircle2 } from 'lucide-react';

export default function DataCleanupModal({ 
  isOpen, 
  onClose, 
  workData = [], 
  labourData = [], 
  expenseData = [], 
  paymentData = [],
  onDeleteRange,
  onConfirmDelete
}) {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [confirmStep, setConfirmStep] = useState(null); // null | 'range' | 'all'

  // Calculate matching counts in date range (Must always run before any conditional returns!)
  const matchedCounts = useMemo(() => {
    if (!fromDate && !toDate) {
      return {
        work: 0,
        labour: 0,
        expense: 0,
        payment: 0,
        total: 0
      };
    }

    const matchesDate = (d) => {
      if (!d) return false;
      if (fromDate && d < fromDate) return false;
      if (toDate && d > toDate) return false;
      return true;
    };

    const safeWork = Array.isArray(workData) ? workData : [];
    const safeLabour = Array.isArray(labourData) ? labourData : [];
    const safeExpense = Array.isArray(expenseData) ? expenseData : [];
    const safePayment = Array.isArray(paymentData) ? paymentData : [];

    const work = safeWork.filter(w => w && matchesDate(w.date)).length;
    const labour = safeLabour.filter(l => l && matchesDate(l.date)).length;
    const expense = safeExpense.filter(e => e && matchesDate(e.date)).length;
    const payment = safePayment.filter(p => p && matchesDate(p.date)).length;

    return {
      work,
      labour,
      expense,
      payment,
      total: work + labour + expense + payment
    };
  }, [fromDate, toDate, workData, labourData, expenseData, paymentData]);

  const safeWork = Array.isArray(workData) ? workData : [];
  const safeLabour = Array.isArray(labourData) ? labourData : [];
  const safeExpense = Array.isArray(expenseData) ? expenseData : [];
  const safePayment = Array.isArray(paymentData) ? paymentData : [];
  const totalAllRecords = safeWork.length + safeLabour.length + safeExpense.length + safePayment.length;

  if (!isOpen) return null;

  const handleStartRangeDelete = (e) => {
    e.preventDefault();
    if (!fromDate && !toDate) {
      alert("Kripya kam se kam ek Date (From ya To) select karein.");
      return;
    }
    if (matchedCounts.total === 0) {
      alert("Is date range me koi record nahi mila.");
      return;
    }
    setConfirmStep('range');
  };

  const handleStartAllDelete = () => {
    if (totalAllRecords === 0) {
      alert("Koi data delete karne ke liye nahi hai.");
      return;
    }
    setConfirmStep('all');
  };

  const handleExecuteDelete = async () => {
    let saved = false;
    const handler = onConfirmDelete || onDeleteRange;
    if (handler) {
      if (confirmStep === 'range') {
        saved = await handler({ 
          startDate: fromDate, 
          endDate: toDate, 
          isAllData: false, 
          summary: `From ${fromDate || 'Start'} to ${toDate || 'Till Now'}` 
        });
      } else if (confirmStep === 'all') {
        saved = await handler({ 
          startDate: '', 
          endDate: '', 
          isAllData: true, 
          summary: 'Complete Data Wipeout' 
        });
      }
    }
    if (!saved) return;
    setConfirmStep(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/40">
      <div
        className="bg-app-surface rounded-t-3xl sm:rounded-3xl shadow-lg w-full max-w-lg max-h-[94dvh] sm:max-h-[90dvh] flex flex-col overflow-hidden animate-slide-up"
        onClick={e => e.stopPropagation()}
      >
        {/* Drag handle (mobile bottom sheet) */}
        <div className="sm:hidden flex justify-center pt-3 shrink-0">
          <span className="w-10 h-1 rounded-full bg-field" />
        </div>

        {/* Header */}
        <div className="px-5 pt-4 pb-3 sm:pt-5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <Database className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-t-primary leading-tight">Data Cleanup & Delete</h3>
              <p className="text-xs text-t-muted leading-snug mt-0.5">
                Remove records by date range or wipe all data (Auto-Backup included)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => { setConfirmStep(null); onClose(); }}
            aria-label="Close"
            className="w-10 h-10 rounded-full bg-field text-t-secondary flex items-center justify-center shrink-0 active:scale-95 transition-transform"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Confirmation Step Dialog */}
        {confirmStep ? (
          <div className="px-5 pt-2 pb-safe-bottom space-y-4 overflow-y-auto">
            <div className="p-4 rounded-2xl bg-tint flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-app-surface text-pop-dark flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h4 className="font-bold text-sm text-t-primary">
                  {confirmStep === 'all'
                    ? '⚠️ Permanently Delete All Data?'
                    : `⚠️ Delete Date Range (${fromDate || 'Start'} to ${toDate || 'End'})?`}
                </h4>
                <p className="text-xs text-t-secondary mt-1 leading-relaxed">
                  {confirmStep === 'all'
                    ? `This will permanently remove all ${totalAllRecords} records (Work orders, Labour kharcha, Expenses, Payments).`
                    : `This will remove ${matchedCounts.total} matching records.`}
                </p>
                <div className="mt-3 px-3 py-2.5 bg-emerald-50 rounded-xl text-xs font-semibold text-emerald-700 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Safety Guarantee: A full snapshot is automatically saved before deletion.</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 sm:justify-end">
              <button
                type="button"
                onClick={() => setConfirmStep(null)}
                className="shrink-0 px-6 py-3 rounded-full bg-field text-t-primary text-sm font-semibold active:scale-95 transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteDelete}
                className="flex-1 sm:flex-none px-6 py-3 rounded-full bg-rose-50 text-rose-600 text-sm font-bold whitespace-nowrap active:scale-95 flex items-center justify-center gap-2 transition-all"
              >
                <Trash2 className="w-4 h-4" />
                <span>Permanently Remove</span>
              </button>
            </div>
          </div>
        ) : (
          /* Main Range & Options Form */
          <div className="px-5 pt-2 pb-safe-bottom space-y-4 overflow-y-auto">
            {/* Auto Backup Notice Banner */}
            <div className="p-3.5 bg-emerald-50 rounded-2xl flex items-center gap-3 text-xs text-emerald-800">
              <div className="w-10 h-10 rounded-xl bg-app-surface text-emerald-600 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <span>
                <strong>100% Safe:</strong> Full safety backup is automatically captured before any deletion.
              </span>
            </div>

            {/* Date Range Selection Box */}
            <div className="bg-tint p-4 rounded-2xl space-y-4">
              <span className="text-sm font-bold text-t-primary flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-app-surface text-accent flex items-center justify-center shrink-0">
                  <Calendar className="w-5 h-5" />
                </span>
                Option 1: Delete by Date Range
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-t-secondary mb-1.5">
                    From Date:
                  </label>
                  <input
                    type="date"
                    value={fromDate}
                    onChange={e => setFromDate(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl text-sm font-semibold text-t-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-t-secondary mb-1.5">
                    To Date:
                  </label>
                  <input
                    type="date"
                    value={toDate}
                    onChange={e => setToDate(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl text-sm font-semibold text-t-primary focus:outline-none"
                  />
                </div>
              </div>

              {/* Live matching summary */}
              {(fromDate || toDate) && (
                <div className="text-xs">
                  <span className="text-t-secondary font-semibold block mb-2">
                    Matching records in selected range:
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div className="bg-app-surface p-2.5 rounded-xl text-center">
                      <span className="text-t10 text-t-muted block">Work Orders</span>
                      <span className="font-bold text-t-primary text-sm">{matchedCounts.work}</span>
                    </div>
                    <div className="bg-app-surface p-2.5 rounded-xl text-center">
                      <span className="text-t10 text-t-muted block">Labour</span>
                      <span className="font-bold text-t-primary text-sm">{matchedCounts.labour}</span>
                    </div>
                    <div className="bg-app-surface p-2.5 rounded-xl text-center">
                      <span className="text-t10 text-t-muted block">Expenses</span>
                      <span className="font-bold text-t-primary text-sm">{matchedCounts.expense}</span>
                    </div>
                    <div className="bg-app-surface p-2.5 rounded-xl text-center">
                      <span className="text-t10 text-t-muted block">Payments</span>
                      <span className="font-bold text-t-primary text-sm">{matchedCounts.payment}</span>
                    </div>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleStartRangeDelete}
                disabled={!fromDate && !toDate}
                className="w-full py-3 rounded-full text-sm font-semibold bg-pop text-white disabled:opacity-50 active:scale-95 transition-all flex items-center justify-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete Selected Range ({matchedCounts.total})</span>
              </button>
            </div>

            {/* Option 2: Complete Delete */}
            <div className="bg-rose-50 p-4 rounded-2xl space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-app-surface text-rose-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 min-h-[40px]">
                    <span className="text-sm font-bold text-t-primary leading-tight">
                      Option 2: Complete Wipeout
                    </span>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-app-surface text-rose-600 shrink-0 whitespace-nowrap">
                      {totalAllRecords} Total
                    </span>
                  </div>
                  <span className="text-xs text-rose-600 leading-snug block">
                    Permanently delete all work orders, labour, expenses, and payments.
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleStartAllDelete}
                className="w-full py-3 rounded-full text-sm font-bold bg-app-surface text-rose-600 active:scale-95 transition-all flex items-center justify-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete All Records</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
