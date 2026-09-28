import React from 'react';

export const STATUS_OPTIONS = [
  'In Progress',
  'Pending',
  'Complete',
  'Submitted',
  'Not Started'
];

export default function StatusBadge({ status, size = 'normal', showText = true }) {
  const normStatus = status || 'Not Started';

  switch (normStatus) {
    case 'In Progress':
      return (
        <span className={`inline-flex items-center gap-2 font-semibold rounded-full bg-amber-50 text-amber-900 border border-amber-300 shadow-sm ${size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-xs'}`}>
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500 shadow-[0_0_8px_#f59e0b]"></span>
          </span>
          {showText && <span>In Progress</span>}
        </span>
      );

    case 'Complete':
      return (
        <span className={`inline-flex items-center gap-1.5 font-semibold rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 ${size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-xs'}`}>
          <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
          {showText && <span>Complete</span>}
        </span>
      );

    case 'Pending':
      return (
        <span className={`inline-flex items-center gap-1.5 font-semibold rounded-full bg-orange-50 text-orange-800 border border-orange-200 ${size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-xs'}`}>
          <span className="h-2 w-2 rounded-full bg-orange-500"></span>
          {showText && <span>Pending</span>}
        </span>
      );

    case 'Submitted':
      return (
        <span className={`inline-flex items-center gap-1.5 font-semibold rounded-full bg-blue-50 text-blue-800 border border-blue-200 ${size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-xs'}`}>
          <span className="h-2 w-2 rounded-full bg-blue-500"></span>
          {showText && <span>Submitted</span>}
        </span>
      );

    case 'Not Started':
    default:
      return (
        <span className={`inline-flex items-center gap-1.5 font-medium rounded-full bg-slate-100 text-slate-700 border border-slate-200 ${size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-xs'}`}>
          <span className="h-2 w-2 rounded-full bg-slate-400"></span>
          {showText && <span>Not Started</span>}
        </span>
      );
  }
}
