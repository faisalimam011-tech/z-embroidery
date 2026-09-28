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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div 
        className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4.5 bg-gradient-to-r from-rose-600 to-rose-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-white/20 rounded-xl">
              <Database className="w-5 h-5 text-rose-100" />
            </div>
            <div>
              <h3 className="font-bold text-lg leading-tight">Data Cleanup & Delete</h3>
              <p className="text-xs text-rose-100/90">
                Remove records by date range or wipe all data (Auto-Backup included)
              </p>
            </div>
          </div>
          <button 
            onClick={() => { setConfirmStep(null); onClose(); }}
            className="p-1.5 rounded-full hover:bg-white/20 text-white/80 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Confirmation Step Dialog */}
        {confirmStep ? (
          <div className="p-6 space-y-4 animate-in fade-in duration-150">
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-black text-sm text-amber-950">
                  {confirmStep === 'all' 
                    ? '⚠️ Permanently Delete All Data?' 
                    : `⚠️ Delete Date Range (${fromDate || 'Start'} to ${toDate || 'End'})?`}
                </h4>
                <p className="text-xs text-amber-800 mt-1 leading-relaxed">
                  {confirmStep === 'all'
                    ? `This will permanently remove all ${totalAllRecords} records (Work orders, Labour kharcha, Expenses, Payments).`
                    : `This will remove ${matchedCounts.total} matching records.`}
                </p>
                <div className="mt-2.5 p-2 bg-white/80 rounded-xl text-[11px] font-semibold text-emerald-800 flex items-center gap-1.5 border border-emerald-200">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Safety Guarantee: A full snapshot is automatically saved before deletion.</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 justify-end pt-2">
              <button
                type="button"
                onClick={() => setConfirmStep(null)}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteDelete}
                className="px-5 py-2.5 rounded-xl text-xs font-black bg-rose-600 hover:bg-rose-700 active:scale-95 text-white shadow-md shadow-rose-200 flex items-center gap-1.5 transition-all"
              >
                <Trash2 className="w-4 h-4" />
                <span>Permanently Remove</span>
              </button>
            </div>
          </div>
        ) : (
          /* Main Range & Options Form */
          <div className="p-6 space-y-5">
            {/* Auto Backup Notice Banner */}
            <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-200 flex items-center gap-2.5 text-xs text-emerald-900">
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>
                <strong>100% Safe:</strong> Full safety backup is automatically captured before any deletion.
              </span>
            </div>

            {/* Date Range Selection Box */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-indigo-600" />
                Option 1: Delete by Date Range
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    From Date:
                  </label>
                  <input
                    type="date"
                    value={fromDate}
                    onChange={e => setFromDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    To Date:
                  </label>
                  <input
                    type="date"
                    value={toDate}
                    onChange={e => setToDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Live matching summary */}
              {(fromDate || toDate) && (
                <div className="pt-2 border-t border-slate-200/80 text-xs">
                  <span className="text-slate-600 font-bold block mb-1.5">
                    Matching records in selected range:
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div className="bg-white p-2 rounded-xl border border-slate-200 text-center">
                      <span className="text-[10px] text-slate-400 block">Work Orders</span>
                      <span className="font-bold text-slate-800">{matchedCounts.work}</span>
                    </div>
                    <div className="bg-white p-2 rounded-xl border border-slate-200 text-center">
                      <span className="text-[10px] text-slate-400 block">Labour</span>
                      <span className="font-bold text-slate-800">{matchedCounts.labour}</span>
                    </div>
                    <div className="bg-white p-2 rounded-xl border border-slate-200 text-center">
                      <span className="text-[10px] text-slate-400 block">Expenses</span>
                      <span className="font-bold text-slate-800">{matchedCounts.expense}</span>
                    </div>
                    <div className="bg-white p-2 rounded-xl border border-slate-200 text-center">
                      <span className="text-[10px] text-slate-400 block">Payments</span>
                      <span className="font-bold text-slate-800">{matchedCounts.payment}</span>
                    </div>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleStartRangeDelete}
                disabled={!fromDate && !toDate}
                className="w-full py-2.5 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 disabled:opacity-50 active:scale-98 text-white transition-all flex items-center justify-center gap-1.5 shadow-sm"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Selected Range ({matchedCounts.total})</span>
              </button>
            </div>

            {/* Option 2: Complete Delete */}
            <div className="bg-rose-50/60 p-4 rounded-2xl border border-rose-200 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-black text-rose-900 block">
                    Option 2: Complete Wipeout
                  </span>
                  <span className="text-[11px] text-rose-700">
                    Permanently delete all work orders, labour, expenses, and payments.
                  </span>
                </div>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-rose-200 text-rose-900">
                  {totalAllRecords} Total
                </span>
              </div>

              <button
                type="button"
                onClick={handleStartAllDelete}
                className="w-full py-2.5 rounded-xl text-xs font-black bg-rose-600 hover:bg-rose-700 active:scale-98 text-white transition-all flex items-center justify-center gap-1.5 shadow-sm shadow-rose-200"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete All Records</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
