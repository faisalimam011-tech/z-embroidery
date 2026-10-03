import React, { useState, useMemo } from 'react';
import { ChevronLeft, TrendingUp, IndianRupee, Users, ShoppingBag, BarChart3, Star, Award } from 'lucide-react';
import { billedAmount } from '../utils/dataIntegrity';

const MONTH_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function formatCurrency(val) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(val || 0);
}

function getYYYYMM(dateStr) {
  if (!dateStr) return null;
  return dateStr.slice(0, 7); // 'YYYY-MM'
}

function labelFromYYYYMM(yyyymm) {
  if (!yyyymm) return '';
  const [y, m] = yyyymm.split('-');
  return `${MONTH_SHORT[Number(m) - 1]} ${y.slice(2)}`;
}

// Simple horizontal bar using CSS
function Bar({ value, max, color = 'bg-accent', label, sublabel }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="flex items-center gap-3 py-1.5">
      <div className="w-16 text-[11px] text-t-muted font-medium text-right shrink-0">{label}</div>
      <div className="flex-1 h-5 bg-app-bg rounded-lg overflow-hidden border border-app-border relative">
        <div
          className={`h-full ${color} rounded-lg transition-all duration-500`}
          style={{ width: `${Math.max(pct, 2)}%` }}
        />
        <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-t-muted">
          {formatCurrency(value)}
        </span>
      </div>
      {sublabel && <div className="w-10 text-[10px] text-t-muted text-right shrink-0">{sublabel}</div>}
    </div>
  );
}

const MONTH_FULL = ['January','February','March','April','May','June','July','August','September','October','November','December'];

function periodLabel(dateRange) {
  if (!dateRange?.startDate && !dateRange?.endDate) return 'All Time';
  if (dateRange.startDate && dateRange.endDate) {
    const s = dateRange.startDate.slice(0, 7);
    const e = dateRange.endDate.slice(0, 7);
    if (s === e) {
      const [y, m] = s.split('-');
      return `${MONTH_FULL[Number(m) - 1]} ${y}`;
    }
    return `${dateRange.startDate} – ${dateRange.endDate}`;
  }
  return dateRange.startDate || dateRange.endDate || 'All Time';
}

export default function InsightsPage({
  workData = [],
  paymentData = [],
  labourData = [],
  expenseData = [],
  clientList = [],
  // Period-filtered data — for period-specific metric cards
  selectedWorkData,
  selectedPaymentData,
  selectedLabourData,
  selectedExpenseData,
  dateRange,
  onBack,
}) {
  const [monthCount, setMonthCount] = useState(6);

  // Fall back to unfiltered data if no selected data provided (backward compat)
  const periodWork = selectedWorkData ?? workData;
  const periodPayment = selectedPaymentData ?? paymentData;
  const periodExpense = selectedExpenseData ?? expenseData;
  const periodLabel_ = periodLabel(dateRange);

  // ── overall totals ────────────────────────────────────────────────────────
  const totalRevenue = useMemo(() =>
    workData.reduce((s, w) => s + billedAmount(w), 0),
  [workData]);

  const totalPaid = useMemo(() =>
    paymentData.reduce((s, p) => s + (Number(p.amount) || 0), 0),
  [paymentData]);

  const totalLabour = useMemo(() =>
    labourData.filter(l => !l.isAbsent).reduce((s, l) => s + (Number(l.kharcha) || 0), 0),
  [labourData]);

  const totalExpenses = useMemo(() =>
    expenseData.reduce((s, e) => s + (Number(e.total) || Number(e.price) || 0), 0),
  [expenseData]);

  const netProfit = totalRevenue - totalLabour - totalExpenses;
  const margin = totalRevenue > 0 ? Math.round((netProfit / totalRevenue) * 100) : 0;

  // ── monthly revenue (last N months) ──────────────────────────────────────
  const monthlyRevenue = useMemo(() => {
    const map = {};
    workData.forEach(w => {
      const ym = getYYYYMM(w.date);
      if (!ym) return;
      map[ym] = (map[ym] || 0) + billedAmount(w);
    });
    const keys = Object.keys(map).sort().slice(-monthCount);
    return keys.map(k => ({ ym: k, label: labelFromYYYYMM(k), revenue: map[k] }));
  }, [workData, monthCount]);

  const maxMonthRevenue = Math.max(...monthlyRevenue.map(m => m.revenue), 1);

  // ── monthly expenses ──────────────────────────────────────────────────────
  const monthlyExpenses = useMemo(() => {
    const map = {};
    expenseData.forEach(e => {
      const ym = getYYYYMM(e.date);
      if (!ym) return;
      map[ym] = (map[ym] || 0) + (Number(e.total) || Number(e.price) || 0);
    });
    return map;
  }, [expenseData]);

  const monthlyLabour = useMemo(() => {
    const map = {};
    labourData.filter(l => !l.isAbsent).forEach(l => {
      const ym = getYYYYMM(l.date);
      if (!ym) return;
      map[ym] = (map[ym] || 0) + (Number(l.kharcha) || 0);
    });
    return map;
  }, [labourData]);

  // monthly profit per month in view
  const monthlyProfit = useMemo(() =>
    monthlyRevenue.map(m => ({
      ...m,
      expenses: monthlyExpenses[m.ym] || 0,
      labour: monthlyLabour[m.ym] || 0,
      profit: m.revenue - (monthlyExpenses[m.ym] || 0) - (monthlyLabour[m.ym] || 0),
    })),
  [monthlyRevenue, monthlyExpenses, monthlyLabour]);

  // ── top clients ───────────────────────────────────────────────────────────
  const topClients = useMemo(() => {
    const map = {};
    workData.forEach(w => {
      if (!w.clientName) return;
      if (!map[w.clientName]) map[w.clientName] = { revenue: 0, orders: 0 };
      map[w.clientName].revenue += billedAmount(w);
      map[w.clientName].orders += 1;
    });
    return Object.entries(map)
      .map(([name, d]) => ({ name, ...d }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
  }, [workData]);

  const maxClientRevenue = Math.max(...topClients.map(c => c.revenue), 1);

  // ── top months by revenue ─────────────────────────────────────────────────
  const bestMonth = useMemo(() => {
    if (!monthlyRevenue.length) return null;
    return [...monthlyRevenue].sort((a, b) => b.revenue - a.revenue)[0];
  }, [monthlyRevenue]);

  // ── order size distribution ───────────────────────────────────────────────
  const avgOrderValue = workData.length > 0 ? totalRevenue / workData.length : 0;
  const totalPieces = workData.reduce((s, w) => s + (Number(w.pieces) || 0), 0);
  const avgPieceRate = totalPieces > 0 ? totalRevenue / totalPieces : 0;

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
              <h2 className="text-[15px] font-bold text-t-primary">Dashboard Insights</h2>
              <p className="text-[11px] text-t-muted">{periodLabel_} · Revenue · Profit · Trends</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-4 space-y-4">

        {/* Selected Period Summary */}
        {periodLabel_ !== 'All Time' && (
          <div className="bg-accent/5 border border-accent/20 rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-accent/15 bg-accent/5">
              <p className="text-[12px] font-semibold text-accent uppercase tracking-wider">Period: {periodLabel_}</p>
            </div>
            <div className="grid grid-cols-3 gap-0 divide-x divide-accent/10">
              <div className="px-4 py-3">
                <p className="text-[10px] text-t-muted font-medium uppercase tracking-wide">Revenue</p>
                <p className="text-[16px] font-bold text-t-primary mt-0.5">{formatCurrency(periodWork.reduce((s, w) => s + billedAmount(w), 0))}</p>
                <p className="text-[10px] text-t-muted mt-0.5">{periodWork.length} orders</p>
              </div>
              <div className="px-4 py-3">
                <p className="text-[10px] text-t-muted font-medium uppercase tracking-wide">Collected</p>
                <p className="text-[16px] font-bold text-emerald-600 mt-0.5">{formatCurrency(periodPayment.reduce((s, p) => s + (Number(p.amount) || 0), 0))}</p>
                <p className="text-[10px] text-t-muted mt-0.5">{periodPayment.length} payments</p>
              </div>
              <div className="px-4 py-3">
                <p className="text-[10px] text-t-muted font-medium uppercase tracking-wide">Expenses</p>
                <p className="text-[16px] font-bold text-rose-600 mt-0.5">{formatCurrency(periodExpense.reduce((s, e) => s + (Number(e.total) || Number(e.price) || 0), 0))}</p>
                <p className="text-[10px] text-t-muted mt-0.5">{periodExpense.length} items</p>
              </div>
            </div>
          </div>
        )}

        {/* Top Clients for Selected Period */}
        {periodLabel_ !== 'All Time' && (() => {
          const periodClientMap = {};
          periodWork.forEach(w => {
            if (!w.clientName) return;
            if (!periodClientMap[w.clientName]) periodClientMap[w.clientName] = { revenue: 0, orders: 0 };
            periodClientMap[w.clientName].revenue += billedAmount(w);
            periodClientMap[w.clientName].orders += 1;
          });
          const topPeriodClients = Object.entries(periodClientMap)
            .map(([name, d]) => ({ name, ...d }))
            .sort((a, b) => b.revenue - a.revenue)
            .slice(0, 3);
          if (topPeriodClients.length === 0) return null;
          const maxRev = Math.max(...topPeriodClients.map(c => c.revenue), 1);
          return (
            <div className="bg-app-surface border border-app-border rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-app-border bg-app-bg">
                <p className="text-[12px] font-semibold text-t-muted uppercase tracking-wider">Top Clients — {periodLabel_}</p>
              </div>
              <div className="px-4 py-3 space-y-1">
                {topPeriodClients.map((c, i) => (
                  <div key={c.name} className="flex items-center gap-3 py-1">
                    <span className={`text-[11px] font-bold w-5 shrink-0 ${i === 0 ? 'text-amber-500' : 'text-t-muted'}`}>#{i + 1}</span>
                    <div className="w-28 shrink-0">
                      <p className="text-[12px] font-semibold text-t-primary truncate">{c.name}</p>
                      <p className="text-[10px] text-t-muted">{c.orders} orders</p>
                    </div>
                    <div className="flex-1 h-5 bg-app-bg rounded-lg overflow-hidden border border-app-border relative">
                      <div className="h-full bg-accent/70 rounded-lg" style={{ width: `${Math.max((c.revenue / maxRev) * 100, 2)}%` }} />
                      <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-t-muted">{formatCurrency(c.revenue)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        {/* Profit Summary Card */}
        <div className="bg-app-surface border border-app-border rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-app-border bg-app-bg">
            <p className="text-[12px] font-semibold text-t-muted uppercase tracking-wider">All-Time Profit Overview</p>
          </div>
          <div className="grid grid-cols-2 gap-0 divide-x divide-app-border">
            <div className="px-4 py-3">
              <p className="text-[10px] text-t-muted font-medium uppercase tracking-wide">Revenue</p>
              <p className="text-[18px] font-bold text-t-primary mt-0.5">{formatCurrency(totalRevenue)}</p>
              <p className="text-[10px] text-t-muted mt-0.5">{workData.length} orders</p>
            </div>
            <div className="px-4 py-3">
              <p className="text-[10px] text-t-muted font-medium uppercase tracking-wide">Net Profit</p>
              <p className={`text-[18px] font-bold mt-0.5 ${netProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                {formatCurrency(netProfit)}
              </p>
              <p className="text-[10px] text-t-muted mt-0.5">{margin}% margin</p>
            </div>
          </div>
          {/* Cost breakdown bar */}
          <div className="px-4 pb-4 pt-2 space-y-2">
            {[
              { label: 'Labour', val: totalLabour, color: 'bg-amber-400' },
              { label: 'Expenses', val: totalExpenses, color: 'bg-rose-400' },
              { label: 'Profit', val: Math.max(netProfit, 0), color: 'bg-emerald-500' },
            ].map(({ label, val, color }) => (
              <div key={label} className="flex items-center gap-3">
                <span className="text-[11px] text-t-muted w-14 text-right font-medium">{label}</span>
                <div className="flex-1 h-4 bg-app-bg rounded-full overflow-hidden border border-app-border">
                  <div
                    className={`h-full ${color} rounded-full transition-all duration-500`}
                    style={{ width: `${totalRevenue > 0 ? Math.max((val / totalRevenue) * 100, 2) : 2}%` }}
                  />
                </div>
                <span className="text-[11px] font-semibold text-t-secondary w-20 text-right shrink-0">{formatCurrency(val)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Key Metrics Row */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-app-surface border border-app-border rounded-2xl px-3 py-2.5 text-center">
            <p className="text-[10px] text-t-muted uppercase tracking-wide">Avg Order</p>
            <p className="text-[16px] font-bold text-t-primary mt-0.5">₹{Math.round(avgOrderValue).toLocaleString('en-IN')}</p>
            <p className="text-[10px] text-t-muted">per order</p>
          </div>
          <div className="bg-app-surface border border-app-border rounded-2xl px-3 py-2.5 text-center">
            <p className="text-[10px] text-t-muted uppercase tracking-wide">Avg/Piece</p>
            <p className="text-[16px] font-bold text-accent mt-0.5">₹{Math.round(avgPieceRate).toLocaleString('en-IN')}</p>
            <p className="text-[10px] text-t-muted">{totalPieces.toLocaleString('en-IN')} pcs total</p>
          </div>
          <div className="bg-app-surface border border-app-border rounded-2xl px-3 py-2.5 text-center">
            <p className="text-[10px] text-t-muted uppercase tracking-wide">Collected</p>
            <p className="text-[16px] font-bold text-emerald-600 mt-0.5">{formatCurrency(totalPaid)}</p>
            <p className="text-[10px] text-t-muted">of {formatCurrency(totalRevenue)}</p>
          </div>
        </div>

        {/* Best month callout */}
        {bestMonth && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 flex items-center gap-3">
            <Award className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <p className="text-[12px] font-bold text-amber-900">Best Month: {bestMonth.label}</p>
              <p className="text-[11px] text-amber-700">{formatCurrency(bestMonth.revenue)} in revenue</p>
            </div>
          </div>
        )}

        {/* Monthly Revenue Bars */}
        <div className="bg-app-surface border border-app-border rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-app-border bg-app-bg flex items-center justify-between">
            <p className="text-[12px] font-semibold text-t-muted uppercase tracking-wider">Monthly Revenue</p>
            <div className="flex gap-1">
              {[3, 6, 12].map(n => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setMonthCount(n)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold cursor-pointer transition-colors ${
                    monthCount === n ? 'bg-accent text-white' : 'text-t-muted hover:bg-app-border'
                  }`}
                >
                  {n}M
                </button>
              ))}
            </div>
          </div>
          <div className="px-4 py-3">
            {monthlyProfit.length === 0 ? (
              <p className="text-[12px] text-t-muted text-center py-4">No data yet.</p>
            ) : (
              <div className="space-y-1">
                {monthlyProfit.map(m => (
                  <div key={m.ym} className="space-y-0.5">
                    <Bar
                      label={m.label}
                      value={m.revenue}
                      max={maxMonthRevenue}
                      color="bg-accent"
                      sublabel={m.profit >= 0 ? `+${Math.round((m.profit / Math.max(m.revenue, 1)) * 100)}%` : `${Math.round((m.profit / Math.max(m.revenue, 1)) * 100)}%`}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Monthly Profit Table */}
        {monthlyProfit.length > 0 && (
          <div className="bg-app-surface border border-app-border rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-app-border bg-app-bg">
              <p className="text-[12px] font-semibold text-t-muted uppercase tracking-wider">Month-by-Month P&L</p>
            </div>
            <div className="divide-y divide-app-border">
              {[...monthlyProfit].reverse().map(m => (
                <div key={m.ym} className="flex items-center gap-3 px-4 py-2.5">
                  <p className="text-[12px] font-semibold text-t-primary w-14 shrink-0">{m.label}</p>
                  <div className="flex-1 min-w-0">
                    <div className="flex gap-3 text-[11px] text-t-muted flex-wrap">
                      <span>Rev: <span className="text-t-primary font-medium">{formatCurrency(m.revenue)}</span></span>
                      <span>Exp: <span className="text-rose-600 font-medium">{formatCurrency(m.expenses + m.labour)}</span></span>
                    </div>
                  </div>
                  <span className={`text-[12px] font-bold shrink-0 ${m.profit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {m.profit >= 0 ? '+' : ''}{formatCurrency(m.profit)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Top Clients */}
        <div className="bg-app-surface border border-app-border rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-app-border bg-app-bg">
            <p className="text-[12px] font-semibold text-t-muted uppercase tracking-wider">Top Clients by Revenue</p>
          </div>
          <div className="px-4 py-3">
            {topClients.length === 0 ? (
              <p className="text-[12px] text-t-muted text-center py-4">No client data yet.</p>
            ) : (
              <div className="space-y-1">
                {topClients.map((c, i) => (
                  <div key={c.name} className="flex items-center gap-3 py-1">
                    <span className={`text-[11px] font-bold w-5 shrink-0 ${i === 0 ? 'text-amber-500' : 'text-t-muted'}`}>
                      #{i + 1}
                    </span>
                    <div className="w-28 shrink-0">
                      <p className="text-[12px] font-semibold text-t-primary truncate">{c.name}</p>
                      <p className="text-[10px] text-t-muted">{c.orders} orders</p>
                    </div>
                    <div className="flex-1 h-5 bg-app-bg rounded-lg overflow-hidden border border-app-border relative">
                      <div
                        className="h-full bg-accent/70 rounded-lg transition-all duration-500"
                        style={{ width: `${Math.max((c.revenue / maxClientRevenue) * 100, 2)}%` }}
                      />
                      <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-t-muted">
                        {formatCurrency(c.revenue)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
