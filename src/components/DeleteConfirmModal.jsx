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
  if (!item) return <Trash2 className="w-5 h-5 text-rose-600" />;
  if (item.isIdleSession) return <Clock className="w-5 h-5 text-rose-600" />;
  if (item.isBonus) return <Gift className="w-5 h-5 text-rose-600" />;
  if (item.isHoliday) return <Palmtree className="w-5 h-5 text-rose-600" />;
  if (item.isAbsent) return <Ban className="w-5 h-5 text-rose-600" />;
  return <IndianRupee className="w-5 h-5 text-rose-600" />;
}

export default function DeleteConfirmModal({ isOpen, onClose, onConfirm, item }) {
  if (!isOpen || !item) return null;

  return (
    <div
      className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center sm:p-4 bg-black/40"
      onClick={onClose}
    >
      <div
        className="bg-app-surface rounded-t-3xl sm:rounded-3xl shadow-lg w-full sm:max-w-sm animate-slide-up"
        onClick={e => e.stopPropagation()}
      >
        {/* Drag handle (mobile bottom sheet) */}
        <div className="sm:hidden flex justify-center pt-3">
          <span className="w-10 h-1 rounded-full bg-field" />
        </div>

        <div className="px-5 pt-5 pb-4 space-y-4">
          {/* Title row */}
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 bg-rose-50 rounded-xl shrink-0 flex items-center justify-center">
              <ItemIcon item={item} />
            </div>
            <div className="min-w-0 flex-1 pt-0.5">
              <h3 className="text-base font-bold text-t-primary leading-tight">{itemTitle(item)}</h3>
              <p className="text-xs text-t-secondary mt-1.5 leading-relaxed">{itemDescription(item)}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="w-10 h-10 rounded-full bg-field text-t-secondary flex items-center justify-center shrink-0 active:scale-95 transition-transform cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Settled-period warning */}
          {item.settled && (
            <div className="flex items-start gap-2.5 p-3.5 bg-tint rounded-2xl">
              <AlertTriangle className="w-4 h-4 text-pop-dark shrink-0 mt-0.5" />
              <p className="text-xs text-t-secondary font-medium leading-snug">
                This record is part of a settled period. Deleting it may affect the outstanding balance but will not reverse any payment already made.
              </p>
            </div>
          )}
        </div>

        {/* Buttons */}
        <div className="px-5 pt-1 pb-safe-bottom flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-full bg-field text-t-primary text-sm font-semibold active:scale-95 transition-all cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-3 rounded-full bg-rose-50 text-rose-600 text-sm font-bold active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
