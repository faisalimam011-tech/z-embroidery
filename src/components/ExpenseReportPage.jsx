import React, { useState, useMemo } from 'react';
import { ChevronLeft, Tag, TrendingDown } from 'lucide-react';

const MONTH_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

const CATEGORY_COLORS = {
  'Thread / Material': 'bg-violet-400',
  'Electricity':       'bg-amber-400',
  'Rent':              'bg-sky-400',
  'Labour':            'bg-orange-400',
  'Machine Repair':    'bg-rose-400',
  'Transport':         'bg-emerald-400',
  'Other':             'bg-slate-400',
};

const CATEGORY_BG = {
  'Thread / Material': 'bg-violet-50 text-violet-700 border-violet-200',
  'Electricity':       'bg-amber-50 text-amber-700 border-amber-200',
  'Rent':              'bg-sky-50 text-sky-700 border-sky-200',
  'Labour':            'bg-orange-50 text-orange-700 border-orange-200',
  'Machine Repair':    'bg-rose-50 text-rose-700 border-rose-200',
  'Transport':         'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Other':             'bg-slate-50 text-slate-600 border-slate-200',
};

function formatCurrency(val) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(val || 0);
}

function getYYYYMM(dateStr) {
  return dateStr?.slice(0, 7) || null;
}

function labelFromYYYYMM(yyyymm) {
  const [y, m] = (yyyymm || '').split('-');
  return `${MONTH_SHORT[Number(m) - 1]} ${y?.slice(2)}`;
}

function expenseAmount(e) {
  return Number(e.total) || Number(e.price) || 0;
}

export default function ExpenseReportPage({ expenseData = [], onBack }) {
  const [viewMode, setViewMode] = useState('category'); // 'category' | 'monthly'

  // ── total ─────────────────────────────────────────────────────────────────
  const grandTotal = useMemo(() =>
    expenseData.reduce((s, e) => s + expenseAmount(e), 0),
  [expenseData]);

  // ── by category ───────────────────────────────────────────────────────────
  const byCategory = useMemo(() => {
    const map = {};
    expenseData.forEach(e => {
      const cat = e.category || 'Other';
      if (!map[cat]) map[cat] = { total: 0, count: 0 };
      map[cat].total += expenseAmount(e);
      map[cat].count += 1;
    });
    return Object.entries(map)
      .map(([cat, d]) => ({ cat, ...d }))
      .sort((a, b) => b.total - a.total);
  }, [expenseData]);

  const maxCatTotal = Math.max(...byCategory.map(c => c.total), 1);

  // ── by month ──────────────────────────────────────────────────────────────
  const byMonth = useMemo(() => {
    const map = {};
    expenseData.forEach(e => {
      const ym = getYYYYMM(e.date);
      if (!ym) return;
      if (!map[ym]) map[ym] = { total: 0, count: 0, cats: {} };
      const cat = e.category || 'Other';
      map[ym].total += expenseAmount(e);
      map[ym].count += 1;
      map[ym].cats[cat] = (map[ym].cats[cat] || 0) + expenseAmount(e);
    });
    return Object.entries(map)
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([ym, d]) => ({ ym, label: labelFromYYYYMM(ym), ...d }));
  }, [expenseData]);

  const maxMonthTotal = Math.max(...byMonth.map(m => m.total), 1);

  return (
    <div className="min-h-screen bg-app-bg pb-28">
      {/* Header */}
      <div className="bg-app-surface border-b border-app-border sticky top-0 z-20 px-4 py-3">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center gap-3">
            <button type="button" onClick={onBack} className="p-2 rounded-xl hover:bg-app-bg transition-colors cursor-pointer">
              <ChevronLeft className="w-5 h-5 text-t-secondary" />
            </button>
            <div className="flex-1 min-w-0">
              <h2 className="text-[15px] font-bold text-t-primary">Expense Report</h2>
              <p className="text-[11px] text-t-muted">Category breakdown · Monthly totals</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-4 space-y-4">
        {/* Grand total */}
        <div className="bg-app-surface border border-app-border rounded-2xl px-4 py-3 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center shrink-0">
            <TrendingDown className="w-5 h-5 text-rose-600" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] text-t-muted font-medium">Total Expenses</p>
            <p className="text-[22px] font-bold text-rose-700 leading-tight">{formatCurrency(grandTotal)}</p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-[11px] text-t-muted">{expenseData.length} entries</p>
            <p className="text-[11px] text-t-muted">{byCategory.length} categories</p>
          </div>
        </div>

        {/* View toggle */}
        <div className="flex gap-2 p-1 bg-app-surface border border-app-border rounded-xl">
          {[
            { id: 'category', label: 'By Category' },
            { id: 'monthly',  label: 'Monthly'     },
          ].map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setViewMode(id)}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === id ? 'bg-accent text-white' : 'text-t-secondary hover:text-t-primary'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Category View */}
        {viewMode === 'category' && (
          <div className="bg-app-surface border border-app-border rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-app-border bg-app-bg">
              <p className="text-[12px] font-semibold text-t-muted uppercase tracking-wider">Breakdown by Category</p>
            </div>

            {byCategory.length === 0 ? (
              <div className="py-10 text-center text-[12px] text-t-muted">
                <Tag className="w-6 h-6 mx-auto mb-2 opacity-40" />
                No categorised expenses yet. Add categories when recording expenses.
              </div>
            ) : (
              <>
                {/* Stacked total bar */}
                <div className="px-4 pt-3 pb-2">
                  <div className="h-4 w-full rounded-full overflow-hidden flex">
                    {byCategory.map(({ cat, total }) => (
                      <div
                        key={cat}
                        title={`${cat}: ${formatCurrency(total)}`}
                        className={`h-full ${CATEGORY_COLORS[cat] || 'bg-slate-400'} transition-all`}
                        style={{ width: `${(total / grandTotal) * 100}%` }}
                      />
                    ))}
                  </div>
                  {/* Legend */}
                  <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2">
                    {byCategory.map(({ cat, total }) => (
                      <div key={cat} className="flex items-center gap-1">
                        <span className={`w-2 h-2 rounded-full ${CATEGORY_COLORS[cat] || 'bg-slate-400'}`} />
                        <span className="text-[10px] text-t-muted">{cat}: {Math.round((total / grandTotal) * 100)}%</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="divide-y divide-app-border">
                  {byCategory.map(({ cat, total, count }) => (
                    <div key={cat} className="px-4 py-3">
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-lg border ${CATEGORY_BG[cat] || 'bg-slate-50 text-slate-600 border-slate-200'}`}>
                            {cat}
                          </span>
                          <span className="text-[10px] text-t-muted">{count} entries</span>
                        </div>
                        <span className="text-[13px] font-bold text-t-primary">{formatCurrency(total)}</span>
                      </div>
                      <div className="h-2 bg-app-bg rounded-full overflow-hidden border border-app-border">
                        <div
                          className={`h-full ${CATEGORY_COLORS[cat] || 'bg-slate-400'} rounded-full`}
                          style={{ width: `${Math.max((total / maxCatTotal) * 100, 2)}%` }}
                        />
                      </div>
                      <p className="text-[10px] text-t-muted mt-1 text-right">
                        {Math.round((total / grandTotal) * 100)}% of total
                      </p>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* Monthly View */}
        {viewMode === 'monthly' && (
          <div className="bg-app-surface border border-app-border rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-app-border bg-app-bg">
              <p className="text-[12px] font-semibold text-t-muted uppercase tracking-wider">Monthly Expense Totals</p>
            </div>

            {byMonth.length === 0 ? (
              <div className="py-10 text-center text-[12px] text-t-muted">No expense data yet.</div>
            ) : (
              <div className="divide-y divide-app-border">
                {byMonth.map(m => (
                  <div key={m.ym} className="px-4 py-3">
                    <div className="flex items-center justify-between mb-1.5">
                      <p className="text-[13px] font-semibold text-t-primary">{m.label}</p>
                      <div className="text-right">
                        <p className="text-[13px] font-bold text-rose-700">{formatCurrency(m.total)}</p>
                        <p className="text-[10px] text-t-muted">{m.count} entries</p>
                      </div>
                    </div>
                    {/* bar */}
                    <div className="h-2.5 bg-app-bg rounded-full overflow-hidden border border-app-border mb-2">
                      <div
                        className="h-full bg-rose-400 rounded-full"
                        style={{ width: `${Math.max((m.total / maxMonthTotal) * 100, 2)}%` }}
                      />
                    </div>
                    {/* category mini-tags for this month */}
                    {Object.keys(m.cats).length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {Object.entries(m.cats)
                          .sort(([, a], [, b]) => b - a)
                          .map(([cat, val]) => (
                            <span key={cat} className={`text-[9px] font-semibold px-1.5 py-0.5 rounded border ${CATEGORY_BG[cat] || 'bg-slate-50 text-slate-600 border-slate-200'}`}>
                              {cat}: ₹{Math.round(val).toLocaleString('en-IN')}
                            </span>
                          ))
                        }
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
