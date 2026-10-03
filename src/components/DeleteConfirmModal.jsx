import React from 'react';
import { X, Trash2, AlertTriangle, Palmtree, Gift, Ban, IndianRupee, Clock } from 'lucide-react';

function itemDescription(item) {
  if (!item) return '';
  if (item.isIdleSession) {
    const durSecs = item.idleEnd
      ? Math.max(0, Math.floor((new Date(item.idleEnd) - new Date(item.idleStart)) / 1000))
      : 0;
    const h = Math.floor(durSecs / 3600);
    const m = Math.floor((durSecs % 3600) / 60);
    const durLabel = durSecs > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : 'incomplete';
    return `Remove the ${durLabel} idle session for ${item.labourName} on ${item.businessDate}?`;
  }
  if (item.isBonus) {
    return `Remove the +₹${(item.bonusAmount || 0).toLocaleString('en-IN')} bonus entry for ${item.labourName} on ${item.date}? The labour payable will be recalculated.`;
  }
  if (item.isHoliday) {
    return `Remove the holiday entry for ${item.labourName} on ${item.date}?`;
  }
  if (item.isAbsent) {
    return `Remove the ${item.isHalfDay ? 'half day' : 'full day'} absent record for ${item.labourName} on ${item.date}? Salary deduction will be recalculated.`;
  }
  return `Remove ₹${(item.kharcha || 0).toLocaleString('en-IN')} kharcha for ${item.labourName} on ${item.date}? This may change the pending balance.`;
}

function itemTitle(item) {
  if (!item) return 'Delete?';
  if (item.isIdleSession) return 'Delete Idle Session?';
  if (item.isBonus) return 'Delete Bonus / Incentive?';
  if (item.isHoliday) return 'Delete Holiday Record?';
  if (item.isAbsent) return 'Delete Attendance Record?';
  return 'Delete Kharcha?';
}

function ItemIcon({ item }) {
  if (!item) return <Trash2 className="w-4 h-4 text-rose-600" />;
  if (item.isIdleSession) return <Clock className="w-4 h-4 text-rose-600" />;
  if (item.isBonus) return <Gift className="w-4 h-4 text-rose-600" />;
  if (item.isHoliday) return <Palmtree className="w-4 h-4 text-rose-600" />;
  if (item.isAbsent) return <Ban className="w-4 h-4 text-rose-600" />;
  return <IndianRupee className="w-4 h-4 text-rose-600" />;
}

export default function DeleteConfirmModal({ isOpen, onClose, onConfirm, item }) {
  if (!isOpen || !item) return null;

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-xs border border-slate-100 animate-in fade-in zoom-in-95 duration-200"
        onClick={e => e.stopPropagation()}
      >
        <div className="px-5 pt-5 pb-4 space-y-3">
          {/* Title row */}
          <div className="flex items-start gap-3">
            <div className="p-2 bg-rose-100 rounded-xl shrink-0 mt-0.5">
              <ItemIcon item={item} />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-sm leading-tight">{itemTitle(item)}</h3>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{itemDescription(item)}</p>
            </div>
          </div>

          {/* Settled-period warning */}
          {item.settled && (
            <div className="flex items-start gap-2 px-3 py-2.5 bg-amber-50 border border-amber-200 rounded-xl">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-[11px] text-amber-800 font-medium leading-snug">
                This record is part of a settled period. Deleting it may affect the outstanding balance but will not reverse any payment already made.
              </p>
            </div>
          )}
        </div>

        {/* Buttons */}
        <div className="px-5 pb-5 flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white bg-rose-600 hover:bg-rose-700 active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
