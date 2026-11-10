import React from 'react';

export const STATUS_OPTIONS = [
  'In Progress',
  'Pending',
  'Complete',
  'Submitted',
  'Not Started',
  'Cutting'
];

// Flat pastel pill chips: soft tint + darker text of the same hue, no border, static dot.
const CHIP_STYLES = {
  'In Progress': { chip: 'bg-amber-200 text-amber-900', dot: 'bg-amber-600' },
  Complete: { chip: 'bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500' },
  Pending: { chip: 'bg-rose-50 text-rose-700', dot: 'bg-rose-400' },
  Submitted: { chip: 'bg-blue-100 text-blue-800', dot: 'bg-blue-500' },
  Cutting: { chip: 'bg-violet-200 text-violet-900', dot: 'bg-violet-600' },
  'Not Started': { chip: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400' },
};

export default function StatusBadge({ status, size = 'normal', showText = true }) {
  const normStatus = status || 'Not Started';
  const known = CHIP_STYLES[normStatus];
  const style = known || CHIP_STYLES['Not Started'];
  const label = known ? normStatus : 'Not Started';
  const weight = label === 'Not Started' ? 'font-medium' : 'font-semibold';
  const pad = size === 'sm' ? 'px-2 py-0.5' : 'px-2.5 py-0.5';

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full text-xs ${weight} ${pad} ${style.chip}`}>
      <span className={`h-2 w-2 shrink-0 rounded-full ${style.dot}`}></span>
      {showText && <span>{label}</span>}
    </span>
  );
}
