import React, { useState, useMemo } from 'react';
import { ChevronLeft, Tag, TrendingDown, PieChart, CalendarDays } from 'lucide-react';

const MONTH_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

// Navy + amber first, with soft accents for the rest (flat fills, no gradients)
const CATEGORY_COLORS = {
  'Thread / Material': 'bg-blue-600',
  'Electricity':       'bg-amber-400',
  'Rent':              'bg-blue-300',
  'Labour':            'bg-amber-600',
  'Machine Repair':    'bg-rose-400',
  'Transport':         'bg-emerald-400',
  'Other':             'bg-slate-400',
};

// Chips sit on tinted rows, so they are white pills with a darker text of the same hue
const CATEGORY_BG = {
  'Thread / Material': 'bg-app-surface text-blue-700',
  'Electricity':       'bg-app-surface text-amber-800',
  'Rent':              'bg-app-surface text-blue-500',
  'Labour':            'bg-app-surface text-amber-800',
  'Machine Repair':    'bg-app-surface text-rose-600',
  'Transport':         'bg-app-surface text-emerald-700',
  'Other':             'bg-app-surface text-slate-600',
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
      <div className="bg-app-bg sticky top-0 z-20 px-4 pt-3 pb-3">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center gap-3">
            <button type="button" onClick={onBack} className="w-10 h-10 rounded-full bg-app-surface text-accent flex items-center justify-center active:scale-95 transition-all cursor-pointer">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="flex-1 min-w-0">
              <h2 className="text-lg font-bold text-t-primary leading-tight">Expense Report</h2>
              <p className="text-xs text-t-muted">Category breakdown · Monthly totals</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-1 space-y-5">
        {/* Grand total */}
        <div className="bg-hero text-hero-text rounded-3xl p-5 flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-white/10 text-pop flex items-center justify-center shrink-0">
            <TrendingDown className="w-6 h-6" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs text-white/70 font-medium">Total Expenses</p>
            <p className="text-2xl font-bold leading-tight">{formatCurrency(grandTotal)}</p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-xs text-white/70">{expenseData.length} entries</p>
            <p className="text-xs text-white/70">{byCategory.length} categories</p>
          </div>
        </div>

        {/* View toggle */}
        <div className="flex gap-1 p-1 bg-field rounded-full">
          {[
            { id: 'category', label: 'By Category' },
            { id: 'monthly',  label: 'Monthly'     },
          ].map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setViewMode(id)}
              className={`flex-1 py-2.5 rounded-full text-sm font-semibold transition-all active:scale-95 cursor-pointer ${
                viewMode === id ? 'bg-accent text-accent-text' : 'text-t-secondary'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Category View */}
        {viewMode === 'category' && (
          <div className="bg-app-surface rounded-3xl p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
                <PieChart className="w-5 h-5" />
              </div>
              <p className="text-base font-bold text-t-primary">Breakdown by Category</p>
            </div>

            {byCategory.length === 0 ? (
              <div className="py-8 text-center text-xs text-t-muted">
                <div className="w-14 h-14 rounded-2xl bg-tint text-accent flex items-center justify-center mx-auto mb-3">
                  <Tag className="w-6 h-6" />
                </div>
                No categorised expenses yet. Add categories when recording expenses.
              </div>
            ) : (
              <>
                {/* Stacked total bar */}
                <div className="pt-4 pb-3">
                  <div className="h-3 w-full rounded-full overflow-hidden flex bg-field">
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
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-3">
                    {byCategory.map(({ cat, total }) => (
                      <div key={cat} className="flex items-center gap-1.5">
                        <span className={`w-2.5 h-2.5 rounded-full ${CATEGORY_COLORS[cat] || 'bg-slate-400'}`} />
                        <span className="text-xs text-t-secondary">{cat}: {Math.round((total / grandTotal) * 100)}%</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  {byCategory.map(({ cat, total, count }) => (
                    <div key={cat} className="bg-tint rounded-2xl p-3.5">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2 min-w-0 flex-wrap">
                          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${CATEGORY_BG[cat] || 'bg-app-surface text-slate-600'}`}>
                            {cat}
                          </span>
                          <span className="text-xs text-t-muted">{count} entries</span>
                        </div>
                        <span className="text-sm font-bold text-t-primary shrink-0">{formatCurrency(total)}</span>
                      </div>
                      <div className="h-2 bg-app-surface rounded-full overflow-hidden">
                        <div
                          className={`h-full ${CATEGORY_COLORS[cat] || 'bg-slate-400'} rounded-full`}
                          style={{ width: `${Math.max((total / maxCatTotal) * 100, 2)}%` }}
                        />
                      </div>
                      <p className="text-t11 text-t-muted mt-1.5 text-right">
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
          <div className="bg-app-surface rounded-3xl p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
                <CalendarDays className="w-5 h-5" />
              </div>
              <p className="text-base font-bold text-t-primary">Monthly Expense Totals</p>
            </div>

            {byMonth.length === 0 ? (
              <div className="py-8 text-center text-xs text-t-muted">
                <div className="w-14 h-14 rounded-2xl bg-tint text-accent flex items-center justify-center mx-auto mb-3">
                  <CalendarDays className="w-6 h-6" />
                </div>
                No expense data yet.
              </div>
            ) : (
              <div className="space-y-2 mt-4">
                {byMonth.map(m => (
                  <div key={m.ym} className="bg-tint rounded-2xl p-3.5">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-bold text-t-primary">{m.label}</p>
                      <div className="text-right">
                        <p className="text-sm font-bold text-t-primary">{formatCurrency(m.total)}</p>
                        <p className="text-t11 text-t-muted">{m.count} entries</p>
                      </div>
                    </div>
                    {/* bar */}
                    <div className="h-2.5 bg-app-surface rounded-full overflow-hidden mb-2.5">
                      <div
                        className="h-full bg-pop rounded-full"
                        style={{ width: `${Math.max((m.total / maxMonthTotal) * 100, 2)}%` }}
                      />
                    </div>
                    {/* category mini-tags for this month */}
                    {Object.keys(m.cats).length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {Object.entries(m.cats)
                          .sort(([, a], [, b]) => b - a)
                          .map(([cat, val]) => (
                            <span key={cat} className={`text-t11 font-semibold px-2.5 py-0.5 rounded-full ${CATEGORY_BG[cat] || 'bg-app-surface text-slate-600'}`}>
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
