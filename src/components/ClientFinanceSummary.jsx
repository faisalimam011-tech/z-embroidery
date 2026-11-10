import React, { useState } from 'react';
import { ChevronDown, CalendarDays } from 'lucide-react';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
export function monthYearLabel(ym) {
  if (!ym) return 'Undated';
  const [y, m] = ym.split('-');
  return `${MONTHS[Number(m) - 1] || m} ${y}`;
}

function balanceText(value, kind) {
  if (value > 0) return { label: `${kind} Due`, text: inr(value), tone: 'text-rose-600' };
  if (value < 0) return { label: `${kind} Advance`, text: inr(Math.abs(value)), tone: 'text-emerald-600' };
  return { label: `${kind} Due`, text: '₹0', tone: 'text-t-secondary' };
}

function Cell({ label, value, tone = 'text-t-primary', box = '' }) {
  return (
    <div className={`rounded-2xl px-2 py-3 flex flex-col items-center gap-1 ${box || 'bg-app-surface'}`}>
      <span className="text-t10 font-medium text-t-muted leading-none text-center">{label}</span>
      <span className={`text-sm sm:text-base font-bold leading-tight tabular-nums ${tone}`}>{value}</span>
    </div>
  );
}

/**
 * Compact client money summary driven entirely by computeClientFinance().
 * Top block follows the global calendar; the "Overall" block never does.
 */
export default function ClientFinanceSummary({ finance, periodLabel, showMonthly = true, monthlyOnly = false }) {
  const [open, setOpen] = useState(false);
  const f = finance;

  return (
    <div className="space-y-3">
      {!monthlyOnly && (
        <>
          <p className="text-t10 font-semibold text-t-muted uppercase tracking-widest px-0.5">{periodLabel}</p>

          <div className="grid grid-cols-3 gap-2">
            <Cell label="Work" value={inr(f.period.work)} />
            <Cell label="Settled" value={inr(f.period.settled)} tone="text-accent" box="bg-tint" />
            <Cell label="Received" value={inr(f.period.received)} tone="text-emerald-700" box="bg-emerald-50" />
          </div>

          <p className="text-t10 font-semibold text-t-muted uppercase tracking-widest px-0.5 pt-0.5">Overall · all months</p>

          <div className="grid grid-cols-3 gap-2">
            <Cell
              label="Total Due"
              value={inr(f.due)}
              tone={f.due > 0 ? 'text-rose-700' : 'text-emerald-700'}
              box={f.due > 0 ? 'bg-rose-50' : 'bg-emerald-50'}
            />
            <Cell label="Unsettled Work" value={inr(f.unsettledWork)} />
            <Cell
              label="Available Advance"
              value={inr(f.advance)}
              tone={f.advance > 0 ? 'text-emerald-700' : 'text-t-secondary'}
              box={f.advance > 0 ? 'bg-emerald-50' : 'bg-tint'}
            />
          </div>
        </>
      )}

      {showMonthly && f.monthly?.length > 0 && (
        <div>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-2xl bg-tint text-xs font-semibold text-t-primary active:scale-[0.99] transition-all cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-app-surface text-accent flex items-center justify-center shrink-0">
                <CalendarDays className="w-4 h-4" />
              </span>
              <span>Monthly Balance Details</span>
            </span>
            <ChevronDown className={`w-4 h-4 text-t-muted transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>

          {open && (
            <div className="mt-2 space-y-2">
              {f.monthly.map((m, i) => {
                const opening = balanceText(m.opening, 'Opening');
                const closing = balanceText(m.closing, 'Closing');
                return (
                  <div key={m.ym} className={`rounded-2xl px-4 py-3 ${i % 2 === 0 ? 'bg-app-surface' : 'bg-tint'}`}>
                    <p className="text-xs font-bold text-t-primary mb-1.5">{monthYearLabel(m.ym)}</p>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-t11">
                      <span className="text-t-muted">{opening.label}</span>
                      <span className={`text-right font-medium tabular-nums ${opening.tone}`}>{opening.text}</span>
                      <span className="text-t-muted">Settled Work</span>
                      <span className="text-right font-medium tabular-nums text-accent">{inr(m.settled)}</span>
                      <span className="text-t-muted">Received</span>
                      <span className="text-right font-medium tabular-nums text-emerald-700">{inr(m.received)}</span>
                      <span className="text-t-muted">{closing.label}</span>
                      <span className={`text-right font-semibold tabular-nums ${closing.tone}`}>{closing.text}</span>
                    </div>
                  </div>
                );
              })}
              {f.undatedPayments > 0 && (
                <p className="rounded-2xl px-4 py-2.5 text-t10 text-amber-700 bg-amber-50">
                  {f.undatedPayments} payment(s) have no date and are counted only in the overall totals.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
